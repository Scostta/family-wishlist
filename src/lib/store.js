/*
 * Dos almacenes con la misma interfaz y las mismas reglas:
 *  - API (/api en Vercel + base de datos Neon): datos compartidos por toda la familia.
 *    Las reglas (PIN, sesiones, solo tocar tu lista) las impone el servidor: carpeta api/.
 *  - Local: datos en localStorage, para probar la app sin configurar nada.
 *
 * En la web publicada se usa la API; con `npm run dev`, el modo local
 * (salvo que pongas VITE_USE_API=true y arranques con `vercel dev`).
 *
 * Los errores llevan un `code`: 'pin' | 'locked' | 'pin_format' | 'name' | 'full' | 'session' | 'forbidden' | 'invalid'.
 */

const useApiFlag = import.meta.env.VITE_USE_API;
export const isShared = useApiFlag ? useApiFlag === 'true' : import.meta.env.PROD;

export const store = isShared ? createApiStore() : createLocalStore();

function failure(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

function createApiStore() {
  const fromWish = (r) => ({
    id: r.id,
    memberId: r.member_id,
    title: r.title,
    note: r.note ?? '',
    url: r.url ?? '',
    createdAt: r.created_at,
  });
  const fromMember = (r) => ({ id: r.id, name: r.name, createdAt: r.created_at, hasPin: Boolean(r.has_pin) });

  const call = async (path, { method = 'GET', token, body } = {}) => {
    let res;
    try {
      res = await fetch(`/api/${path}`, {
        method,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw failure('network');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw failure(data?.error ?? 'server');
    return data;
  };

  return {
    async fetchAll() {
      const data = await call('family');
      return { members: data.members.map(fromMember), wishes: data.wishes.map(fromWish) };
    },
    async enter(name, pin) {
      const data = await call('enter', { method: 'POST', body: { name, pin } });
      return { member: fromMember(data.member), token: data.token };
    },
    async addWish(token, title) {
      const data = await call('wishes', { method: 'POST', token, body: { title } });
      return fromWish(data.wish);
    },
    async updateWish(token, id, { title, note, url }) {
      await call('wishes', { method: 'PATCH', token, body: { id, title, note, url } });
    },
    async deleteWish(token, id) {
      await call(`wishes?id=${encodeURIComponent(id)}`, { method: 'DELETE', token });
    },
  };
}

function createLocalStore() {
  const KEY = 'wishlist-local-data-v1';
  const MAX_ATTEMPTS = 5;
  const LOCK_MS = 10 * 60 * 1000;

  const load = () => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.members) && Array.isArray(d.wishes)) return { sessions: [], ...d };
    } catch {
      // Datos corruptos: empezamos de cero.
    }
    return { members: [], wishes: [], sessions: [] };
  };
  const save = (d) => localStorage.setItem(KEY, JSON.stringify(d));
  const now = () => new Date().toISOString();
  const publicMember = (m) => ({ id: m.id, name: m.name, createdAt: m.createdAt, hasPin: Boolean(m.pinHash) });

  const hashPin = async (memberId, pin) => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${memberId}:${pin}`));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  const ownerOf = (d, token) => {
    const s = d.sessions.find((x) => x.token === token);
    if (!s || !d.members.some((m) => m.id === s.memberId)) throw failure('session');
    return s.memberId;
  };

  return {
    async fetchAll() {
      const d = load();
      return { members: d.members.map(publicMember), wishes: d.wishes };
    },
    async enter(name, pin) {
      if (!/^\d{4}$/.test(pin)) throw failure('pin_format');
      const d = load();
      let m = d.members.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!m) {
        m = { id: crypto.randomUUID(), name, createdAt: now() };
        m.pinHash = await hashPin(m.id, pin);
        d.members.push(m);
      } else if (!m.pinHash) {
        m.pinHash = await hashPin(m.id, pin);
      } else {
        if (m.lockedUntil && Date.parse(m.lockedUntil) > Date.now()) throw failure('locked');
        if ((await hashPin(m.id, pin)) !== m.pinHash) {
          const locks = (m.failedAttempts ?? 0) + 1 >= MAX_ATTEMPTS;
          m.failedAttempts = locks ? 0 : (m.failedAttempts ?? 0) + 1;
          m.lockedUntil = locks ? new Date(Date.now() + LOCK_MS).toISOString() : null;
          save(d);
          throw failure(locks ? 'locked' : 'pin');
        }
      }
      m.failedAttempts = 0;
      m.lockedUntil = null;
      const token = crypto.randomUUID();
      d.sessions.push({ token, memberId: m.id });
      save(d);
      return { member: publicMember(m), token };
    },
    async addWish(token, title) {
      const d = load();
      const memberId = ownerOf(d, token);
      const w = { id: crypto.randomUUID(), memberId, title, note: '', url: '', createdAt: now() };
      d.wishes.push(w);
      save(d);
      return w;
    },
    async updateWish(token, id, patch) {
      const d = load();
      const memberId = ownerOf(d, token);
      const w = d.wishes.find((x) => x.id === id);
      if (!w || w.memberId !== memberId) throw failure('forbidden');
      Object.assign(w, patch);
      save(d);
    },
    async deleteWish(token, id) {
      const d = load();
      const memberId = ownerOf(d, token);
      const w = d.wishes.find((x) => x.id === id);
      if (!w || w.memberId !== memberId) throw failure('forbidden');
      d.wishes = d.wishes.filter((x) => x.id !== id);
      save(d);
    },
    /** Solo en modo local: sustituye todos los datos (familia de prueba o vaciar). */
    async replaceAll(d) {
      save({ members: [], wishes: [], sessions: [], ...d });
    },
  };
}
