# Amigo invisible · Wishlist familiar

Mini app en React (Vite) para que cada familiar apunte qué le gustaría de regalo y vea las listas de los demás.
Diseño: «Noche de regalos». Se publica en **Vercel**, con una base de datos **Neon** (Postgres), ambas gratis.

## Pantallas

- **Entrada**: tocas tu nombre (o lo escribes si eres nuevo) y pones tu PIN. Si ya entraste en ese móvil, te pregunta «¿Eres …?».
- **Tu lista**: añades deseos y con el lápiz pones detalles (talla, color…) y un enlace. «Mantén para borrar» para quitarlos.
- **Lista de un familiar**: se abre su regalo y ves lo que ha pedido, con botón a la tienda.

## PIN

Cada persona elige un **PIN de 4 cifras** la primera vez que entra. La app recuerda la sesión en ese móvil.

- Todo el mundo puede **ver** todas las listas, pero solo puedes **cambiar la tuya**. Lo comprueba el servidor (`api/`), no solo la app.
- El PIN se guarda cifrado (bcrypt). Tras 5 PIN incorrectos seguidos, ese nombre queda bloqueado 10 minutos.
- **Si alguien olvida su PIN:** en Vercel › Storage › tu base de datos › *Open in Neon* › SQL Editor, ejecuta (cambiando el nombre):

  ```sql
  update members set pin_hash = null, failed_attempts = 0, locked_until = null where name = 'Tío Paco';
  delete from sessions where member_id = (select id from members where name = 'Tío Paco');
  ```

  La próxima vez que entre elegirá uno nuevo. Su lista no se borra.

> Un familiar que todavía no ha entrado no tiene PIN, así que el primero que entre con su nombre lo elige. Si alguien se adelanta de broma, reinícialo como arriba.

## Probar en local

```bash
npm install
npm run dev
```

Funciona en **modo de prueba**: los datos solo se guardan en tu navegador. El aviso amarillo de arriba permite cargar una familia de prueba o vaciarlo todo.

Para probar en local contra la base de datos real, mira `.env.example` (usa `vercel dev`).

## Publicarla (Vercel + Neon)

1. En Vercel, **Add New › Project** e importa este repositorio (detecta Vite solo).
2. En el proyecto, **Storage › Create Database › Neon** y conéctala al proyecto. Eso crea la variable `DATABASE_URL`.
3. Vuelve a desplegar (*Deployments › Redeploy*). Las tablas se crean solas la primera vez que alguien entra.
4. Comparte la URL `…vercel.app` por el grupo de la familia.

Cada `git push` a `main` vuelve a publicar la app automáticamente.

### Una app por familia

Cada familia tiene su propio proyecto de Vercel y su propia base de datos, todos desde este mismo repo.
(Los enlaces de cada familia no se apuntan aquí a propósito: las listas se pueden ver sin PIN.)

Para añadir otra: **Add New › Project**, importa este repo con otro nombre, añade la variable
`VITE_FAMILY_NAME` (p. ej. `Familia Pérez`, sale en la portada), añade **Neon** (Frankfurt, plan Free,
sin Managed Better Auth, prefijo `DATABASE`) y despliega. Un `git push` actualiza todas a la vez.

## Estructura

- `src/`: la app (pantallas, componentes, animaciones en `motion.css`).
- `api/`: funciones de servidor de Vercel (`family`, `enter`, `wishes`) que hablan con la base de datos.
- `src/lib/store.js`: elige entre la API (web publicada) y el modo de prueba (localStorage).
