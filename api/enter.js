import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { sql } from './_lib/db.js';
import { ApiError, memberOut, route, sha256 } from './_lib/http.js';

const MAX_ATTEMPTS = 5;
const MAX_MEMBERS = 80;

// POST /api/enter { name, pin }: entra con tu PIN (o te da de alta y lo elige). Devuelve { member, token }.
export default route({
  async POST(req) {
    const name = String(req.body?.name ?? '').trim().replace(/\s+/g, ' ');
    const pin = String(req.body?.pin ?? '');
    if (name.length < 2 || name.length > 40) throw new ApiError(400, 'name');
    if (!/^\d{4}$/.test(pin)) throw new ApiError(400, 'pin_format');

    let [member] = await sql`select * from members where lower(name) = lower(${name})`;

    if (!member) {
      // Alta nueva.
      const [{ n }] = await sql`select count(*)::int as n from members`;
      if (n >= MAX_MEMBERS) throw new ApiError(400, 'full');
      const hash = await bcrypt.hash(pin, 10);
      try {
        [member] = await sql`insert into members (name, pin_hash) values (${name}, ${hash}) returning *`;
      } catch (e) {
        // Otra persona acaba de darse de alta con ese nombre: que entre con su PIN.
        if (e.code === '23505') throw new ApiError(401, 'pin');
        throw e;
      }
    } else if (!member.pin_hash) {
      // Familiar sin PIN (o con el PIN reiniciado): lo elige ahora. Solo gana el primero.
      const hash = await bcrypt.hash(pin, 10);
      [member] = await sql`
        update members set pin_hash = ${hash}, failed_attempts = 0, locked_until = null
        where id = ${member.id} and pin_hash is null
        returning *`;
      if (!member) throw new ApiError(401, 'pin');
    } else {
      // Reservamos el intento ANTES de comprobar el PIN: así ni lanzando miles de peticiones
      // a la vez se pueden probar más de 5 PIN cada 10 minutos.
      const [slot] = await sql`
        update members
        set failed_attempts = case when failed_attempts >= ${MAX_ATTEMPTS} then 1 else failed_attempts + 1 end,
            locked_until = null
        where id = ${member.id}
          and (failed_attempts < ${MAX_ATTEMPTS} or locked_until <= now())
        returning failed_attempts`;
      if (!slot) throw new ApiError(423, 'locked');

      if (!(await bcrypt.compare(pin, member.pin_hash))) {
        if (slot.failed_attempts >= MAX_ATTEMPTS) {
          await sql`update members set locked_until = now() + interval '10 minutes' where id = ${member.id}`;
          throw new ApiError(423, 'locked');
        }
        throw new ApiError(401, 'pin');
      }
      await sql`update members set failed_attempts = 0 where id = ${member.id}`;
    }

    const token = randomBytes(24).toString('hex');
    await sql`insert into sessions (token_hash, member_id) values (${sha256(token)}, ${member.id})`;
    return { token, member: memberOut({ ...member, has_pin: true }) };
  },
});
