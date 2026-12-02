import { sql } from './_lib/db.js';
import { ApiError, isUuid, route, sessionMember } from './_lib/http.js';

// /api/wishes: añadir, editar y borrar deseos. Siempre con sesión, y solo los tuyos.

function cleanTitle(v) {
  const t = String(v ?? '').trim();
  if (t.length < 1 || t.length > 120) throw new ApiError(400, 'invalid');
  return t;
}

function cleanNote(v) {
  const t = String(v ?? '').trim();
  if (t.length > 200) throw new ApiError(400, 'invalid');
  return t || null;
}

function cleanUrl(v) {
  const t = String(v ?? '').trim();
  if (!t) return null;
  if (t.length > 500 || !/^https?:\/\//i.test(t)) throw new ApiError(400, 'invalid');
  return t;
}

function wishId(v) {
  if (!isUuid(v)) throw new ApiError(400, 'invalid');
  return v;
}

export default route({
  // POST { title } → el deseo creado
  async POST(req) {
    const memberId = await sessionMember(req);
    const title = cleanTitle(req.body?.title);
    const [wish] = await sql`
      insert into wishes (member_id, title) values (${memberId}, ${title})
      returning id, member_id, title, note, url, created_at`;
    return { wish };
  },

  // PATCH { id, title, note, url }
  async PATCH(req) {
    const memberId = await sessionMember(req);
    const id = wishId(req.body?.id);
    const title = cleanTitle(req.body?.title);
    const note = cleanNote(req.body?.note);
    const url = cleanUrl(req.body?.url);
    const rows = await sql`
      update wishes set title = ${title}, note = ${note}, url = ${url}
      where id = ${id} and member_id = ${memberId}
      returning id`;
    if (!rows.length) throw new ApiError(403, 'forbidden');
  },

  // DELETE ?id=...
  async DELETE(req) {
    const memberId = await sessionMember(req);
    const id = wishId(req.query?.id);
    const rows = await sql`delete from wishes where id = ${id} and member_id = ${memberId} returning id`;
    if (!rows.length) throw new ApiError(403, 'forbidden');
  },
});
