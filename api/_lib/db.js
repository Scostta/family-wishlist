import { neon } from '@neondatabase/serverless';

// Vercel rellena esta variable al conectar la base de datos Neon desde Storage.
const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

export const sql = url ? neon(url) : null;

let ready = null;

/**
 * Crea las tablas si no existen (una vez por arranque de la función).
 * El candado de la transacción evita choques si arrancan dos funciones a la vez.
 */
export function ensureSchema() {
  if (!sql) return Promise.reject(new Error('Falta DATABASE_URL: conecta la base de datos Neon en Vercel > Storage.'));
  ready ??= sql
    .transaction([
      sql`select pg_advisory_xact_lock(727274)`,
      sql`create table if not exists members (
        id uuid primary key default gen_random_uuid(),
        name text not null,
        pin_hash text,
        failed_attempts int not null default 0,
        locked_until timestamptz,
        created_at timestamptz not null default now()
      )`,
      sql`create unique index if not exists members_name_lower_idx on members (lower(name))`,
      sql`create table if not exists wishes (
        id uuid primary key default gen_random_uuid(),
        member_id uuid not null references members (id) on delete cascade,
        title text not null,
        note text,
        url text,
        created_at timestamptz not null default now()
      )`,
      sql`create index if not exists wishes_member_id_idx on wishes (member_id)`,
      sql`create table if not exists sessions (
        token_hash text primary key,
        member_id uuid not null references members (id) on delete cascade,
        created_at timestamptz not null default now()
      )`,
    ])
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}
