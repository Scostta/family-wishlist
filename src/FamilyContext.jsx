import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { store } from './lib/store.js';
import { cleanName, fold } from './lib/text.js';

const FamilyContext = createContext(null);
const SESSION_KEY = 'wishlist-session';
// Quién entró la última vez en este móvil, para preguntarle "¿Eres Lucía?" en vez de pedirle el nombre.
const LAST_KEY = 'wishlist-last';

function readSession() {
  localStorage.removeItem('wishlist-me'); // versión antigua, sin PIN
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (s && s.meId && s.token) return s;
  } catch {
    // Sesión corrupta: hay que volver a entrar.
  }
  return null;
}

export function FamilyProvider({ children }) {
  const [data, setData] = useState({ members: [], wishes: [] });
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);
  const [session, setSession] = useState(readSession);
  const [lastId, setLastId] = useState(() => localStorage.getItem(LAST_KEY));

  const refresh = useCallback(async () => {
    try {
      const d = await store.fetchAll();
      setData(d);
      setStatus('ready');
    } catch (e) {
      console.error(e);
      setStatus((s) => (s === 'loading' ? 'error' : s));
    }
  }, []);

  // Al volver a la pestaña recargamos, así ves lo que han añadido los demás.
  useEffect(() => {
    refresh();
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const login = useCallback((meId, token) => {
    const s = { meId, token };
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    localStorage.setItem(LAST_KEY, meId);
    setSession(s);
    setLastId(meId);
  }, []);

  // Cierra la sesión pero sigue recordando quién eras.
  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  const forgetLast = useCallback(() => {
    localStorage.removeItem(LAST_KEY);
    setLastId(null);
  }, []);

  const mutate = useCallback(
    async (fn) => {
      setError(null);
      try {
        return await fn();
      } catch (e) {
        console.error(e);
        if (e.code === 'session') {
          logout();
          setError('Tu sesión ha caducado. Vuelve a entrar con tu PIN.');
        } else {
          setError('No hemos podido guardar el cambio. Revisa la conexión e inténtalo otra vez.');
        }
        throw e;
      } finally {
        await refresh();
      }
    },
    [refresh, logout],
  );

  const value = useMemo(() => {
    const members = data.members.map((m, index) => ({
      ...m,
      colorIndex: index,
      wishes: data.wishes.filter((w) => w.memberId === m.id),
    }));
    const meId = session?.meId ?? null;
    const token = session?.token ?? null;
    const me = members.find((m) => m.id === meId) ?? null;

    return {
      status,
      error,
      clearError: () => setError(null),
      members,
      wishCount: data.wishes.length,
      me,
      meId,
      logout,
      lastMember: members.find((m) => m.id === lastId) ?? null,
      forgetLast,
      /**
       * Entra con nombre + PIN (o da de alta a alguien nuevo).
       * Lanza errores con `code` ('pin', 'locked'…) para que la pantalla los muestre.
       */
      enter: async (rawName, pin) => {
        const name = cleanName(rawName);
        const existing = data.members.find((m) => fold(m.name) === fold(name));
        const result = await store.enter(existing ? existing.name : name, pin);
        await refresh();
        login(result.member.id, result.token);
        return result.member;
      },
      addWish: (title) => mutate(() => store.addWish(token, title.trim())),
      updateWish: (id, patch) => mutate(() => store.updateWish(token, id, patch)),
      deleteWish: (id) => mutate(() => store.deleteWish(token, id)),
      // Solo existen en modo local (store.replaceAll no está en Supabase).
      loadDemo: store.replaceAll
        ? async () => {
            const { demoData } = await import('./lib/demo.js');
            logout();
            forgetLast();
            await mutate(() => store.replaceAll(demoData()));
          }
        : null,
      clearAll: store.replaceAll
        ? async () => {
            logout();
            forgetLast();
            await mutate(() => store.replaceAll({}));
          }
        : null,
    };
  }, [data, status, error, session, lastId, login, logout, forgetLast, refresh, mutate]);

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily() {
  return useContext(FamilyContext);
}
