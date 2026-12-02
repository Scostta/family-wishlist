# Amigo invisible · Wishlist familiar

Mini app en React (Vite) para que cada familiar apunte qué le gustaría de regalo y vea las listas de los demás.
Diseño: «Noche de regalos».

## Pantallas

- **Entrada**: escribes tu nombre. Si ya existes te sugiere tu nombre; si no, te añade a la familia.
- **Tu lista**: añades deseos y con el lápiz pones detalles (talla, color…) y un enlace. Abajo ves a la familia y cuántos tienen lista.
- **Lista de un familiar**: lo que ha pedido esa persona, con botón a la tienda.

## PIN

Cada persona elige un **PIN de 4 cifras** la primera vez que entra. Después la app recuerda la sesión en ese móvil, y desde otro móvil hay que volver a poner el PIN.

- Todo el mundo puede **ver** todas las listas, pero solo puedes **cambiar la tuya**. Lo comprueba Supabase, no solo la app.
- Tras 5 PIN incorrectos seguidos, ese nombre queda bloqueado 10 minutos.
- **Si alguien olvida su PIN:** en Supabase › SQL Editor ejecuta (cambiando el nombre):

  ```sql
  update public.members set pin_hash = null, failed_attempts = 0, locked_until = null where name = 'Tío Paco';
  delete from public.sessions where member_id = (select id from public.members where name = 'Tío Paco');
  ```

  La próxima vez que entre elegirá uno nuevo. Su lista no se borra.

> Un familiar que todavía no ha entrado no tiene PIN, así que el primero que entre con su nombre lo elige. Si alguien se adelanta de broma, reinícialo como arriba.

## Probar en local

```bash
npm install
npm run dev
```

Sin configurar nada funciona en **modo de prueba**: los datos solo se guardan en tu navegador.

## Compartirla con la familia (Supabase, gratis)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta `supabase/schema.sql`.
3. En **Project Settings → API**, copia la *Project URL* y la *anon public key*.
4. Copia `.env.example` como `.env.local` y pega ahí esos dos valores.
5. `npm run dev`: el aviso amarillo de «Modo de prueba» desaparece.

## Publicarla

Sube el repo a GitHub e impórtalo en [Vercel](https://vercel.com) o Netlify (build: `npm run build`, carpeta `dist`).
Añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables de entorno y comparte el enlace por el grupo de la familia.

> Cualquiera con el enlace puede **ver** las listas (no editarlas). No lo publiques en abierto.
>
> Si ya habías ejecutado una versión anterior de `supabase/schema.sql`, vuelve a ejecutarlo: actualiza las tablas sin borrar datos.
