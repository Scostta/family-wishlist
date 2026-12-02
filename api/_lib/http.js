import { createHash } from 'node:crypto';
import { ensureSchema, sql } from './db.js';

/** Error "esperado" que se devuelve al navegador como { error: code }. */
export class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export const sha256 = (text) => createHash('sha256').update(text).digest('hex');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v) => typeof v === 'string' && UUID.test(v);

/** Familiar dueño de la sesión que llega en "Authorization: Bearer <token>". */
export async function sessionMember(req) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new ApiError(401, 'session');
  const [s] = await sql`select member_id from sessions where token_hash = ${sha256(token)}`;
  if (!s) throw new ApiError(401, 'session');
  return s.member_id;
}

/** Envuelve una función de /api: un manejador por método HTTP, errores uniformes y sin caché. */
export function route(handlers) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    const fn = handlers[req.method];
    if (!fn) {
      res.setHeader('Allow', Object.keys(handlers).join(', '));
      return res.status(405).json({ error: 'method' });
    }
    try {
      await ensureSchema();
      const body = await fn(req);
      return res.status(200).json(body ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return res.status(e.status).json({ error: e.code });
      console.error(e);
      return res.status(500).json({ error: 'server' });
    }
  };
}

export const memberOut = (m) => ({ id: m.id, name: m.name, created_at: m.created_at, has_pin: Boolean(m.has_pin ?? m.pin_hash) });
