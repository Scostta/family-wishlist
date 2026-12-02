import { sql } from './_lib/db.js';
import { memberOut, route } from './_lib/http.js';

// GET /api/family: toda la familia y sus deseos. Es público (cualquiera con el enlace ve las listas),
// pero nunca devuelve el PIN cifrado ni nada de las sesiones.
export default route({
  async GET() {
    const [members, wishes] = await sql.transaction(
      [
        sql`select id, name, created_at, pin_hash is not null as has_pin from members order by created_at`,
        sql`select id, member_id, title, note, url, created_at from wishes order by created_at`,
      ],
      { readOnly: true },
    );
    return { members: members.map(memberOut), wishes };
  },
});
