-- Ejecuta todo este archivo en Supabase > SQL Editor. Se puede volver a ejecutar sin perder datos.
--
-- Seguridad:
--  * Cualquiera con el enlace puede VER las listas (es la gracia del amigo invisible).
--  * Nadie puede escribir directamente en las tablas. Todo cambio pasa por funciones que
--    comprueban la sesión, y la sesión solo se consigue con el PIN de 4 cifras de cada persona.
--  * 5 PIN incorrectos seguidos bloquean ese nombre 10 minutos.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tablas ----------

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.members add column if not exists pin_hash text;
alter table public.members add column if not exists failed_attempts int not null default 0;
alter table public.members add column if not exists locked_until timestamptz;
alter table public.members add column if not exists has_pin boolean generated always as (pin_hash is not null) stored;

create unique index if not exists members_name_lower_idx on public.members (lower(name));

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  title text not null,
  note text,
  url text,
  created_at timestamptz not null default now()
);

create index if not exists wishes_member_id_idx on public.wishes (member_id);

create table if not exists public.sessions (
  token_hash text primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists sessions_member_id_idx on public.sessions (member_id);

-- ---------- Permisos: solo lectura, y sin ver el PIN ----------

alter table public.members enable row level security;
alter table public.wishes enable row level security;
alter table public.sessions enable row level security;

drop policy if exists "members_select" on public.members;
drop policy if exists "members_insert" on public.members;
drop policy if exists "wishes_select" on public.wishes;
drop policy if exists "wishes_insert" on public.wishes;
drop policy if exists "wishes_update" on public.wishes;
drop policy if exists "wishes_delete" on public.wishes;

create policy "members_select" on public.members for select to anon, authenticated using (true);
create policy "wishes_select" on public.wishes for select to anon, authenticated using (true);
-- sessions: sin políticas, nadie la lee desde fuera.

revoke all on public.members from anon, authenticated;
grant select (id, name, created_at, has_pin) on public.members to anon, authenticated;

revoke all on public.wishes from anon, authenticated;
grant select on public.wishes to anon, authenticated;

revoke all on public.sessions from anon, authenticated;

-- ---------- Funciones ----------

-- Devuelve el familiar dueño de una sesión, o null. Uso interno.
create or replace function public.session_member(p_token text)
returns uuid
language sql
stable
security definer
set search_path = public, extensions
as $$
  select member_id
  from public.sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

revoke execute on function public.session_member(text) from public, anon, authenticated;

-- Entrar (o darse de alta) con nombre + PIN. Devuelve { member, token } o { error }.
create or replace function public.enter_family(p_name text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_member public.members;
  v_token text;
  v_locks boolean;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 40 then
    return jsonb_build_object('error', 'name');
  end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then
    return jsonb_build_object('error', 'pin_format');
  end if;

  select * into v_member from public.members where lower(name) = lower(v_name) for update;

  if not found then
    insert into public.members (name, pin_hash)
    values (v_name, crypt(p_pin, gen_salt('bf')))
    returning * into v_member;
  elsif v_member.pin_hash is null then
    -- Familiar dado de alta sin PIN (o con el PIN reiniciado): lo elige ahora.
    update public.members
    set pin_hash = crypt(p_pin, gen_salt('bf')), failed_attempts = 0, locked_until = null
    where id = v_member.id
    returning * into v_member;
  else
    if v_member.locked_until is not null and v_member.locked_until > now() then
      return jsonb_build_object('error', 'locked');
    end if;
    if crypt(p_pin, v_member.pin_hash) <> v_member.pin_hash then
      v_locks := v_member.failed_attempts + 1 >= 5;
      update public.members
      set failed_attempts = case when v_locks then 0 else failed_attempts + 1 end,
          locked_until = case when v_locks then now() + interval '10 minutes' else null end
      where id = v_member.id;
      return jsonb_build_object('error', case when v_locks then 'locked' else 'pin' end);
    end if;
    update public.members set failed_attempts = 0, locked_until = null where id = v_member.id;
  end if;

  v_token := encode(gen_random_bytes(24), 'hex');
  insert into public.sessions (token_hash, member_id)
  values (encode(digest(v_token, 'sha256'), 'hex'), v_member.id);

  return jsonb_build_object(
    'token', v_token,
    'member', jsonb_build_object('id', v_member.id, 'name', v_member.name, 'created_at', v_member.created_at, 'has_pin', true)
  );
end;
$$;

create or replace function public.add_wish(p_token text, p_title text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_member uuid := public.session_member(p_token);
  v_title text := trim(coalesce(p_title, ''));
  v_wish public.wishes;
begin
  if v_member is null then
    return jsonb_build_object('error', 'session');
  end if;
  if char_length(v_title) < 1 or char_length(v_title) > 120 then
    return jsonb_build_object('error', 'invalid');
  end if;
  insert into public.wishes (member_id, title) values (v_member, v_title) returning * into v_wish;
  return jsonb_build_object('wish', to_jsonb(v_wish));
end;
$$;

create or replace function public.update_wish(p_token text, p_id uuid, p_title text, p_note text, p_url text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_member uuid := public.session_member(p_token);
  v_title text := trim(coalesce(p_title, ''));
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  v_url text := nullif(trim(coalesce(p_url, '')), '');
begin
  if v_member is null then
    return jsonb_build_object('error', 'session');
  end if;
  if char_length(v_title) < 1 or char_length(v_title) > 120
     or char_length(coalesce(v_note, '')) > 200
     or (v_url is not null and (v_url !~* '^https?://' or char_length(v_url) > 500)) then
    return jsonb_build_object('error', 'invalid');
  end if;
  update public.wishes
  set title = v_title, note = v_note, url = v_url
  where id = p_id and member_id = v_member;
  if not found then
    return jsonb_build_object('error', 'forbidden');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.delete_wish(p_token text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_member uuid := public.session_member(p_token);
begin
  if v_member is null then
    return jsonb_build_object('error', 'session');
  end if;
  delete from public.wishes where id = p_id and member_id = v_member;
  if not found then
    return jsonb_build_object('error', 'forbidden');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public.enter_family(text, text) from public;
revoke execute on function public.add_wish(text, text) from public;
revoke execute on function public.update_wish(text, uuid, text, text, text) from public;
revoke execute on function public.delete_wish(text, uuid) from public;

grant execute on function public.enter_family(text, text) to anon, authenticated;
grant execute on function public.add_wish(text, text) to anon, authenticated;
grant execute on function public.update_wish(text, uuid, text, text, text) to anon, authenticated;
grant execute on function public.delete_wish(text, uuid) to anon, authenticated;

-- ---------- Reiniciar el PIN de alguien que lo ha olvidado ----------
-- Cambia el nombre y ejecuta estas dos líneas. La próxima vez que entre elegirá un PIN nuevo,
-- y se cierran sus sesiones abiertas en otros móviles.
--
-- update public.members set pin_hash = null, failed_attempts = 0, locked_until = null where name = 'Tío Paco';
-- delete from public.sessions where member_id = (select id from public.members where name = 'Tío Paco');
