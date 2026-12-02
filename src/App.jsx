import { useEffect } from 'react';
import { useFamily } from './FamilyContext.jsx';
import { go, useRoute } from './lib/route.js';
import { isShared } from './lib/store.js';
import { Entrada } from './screens/Entrada.jsx';
import { Lista } from './screens/Lista.jsx';
import { Familiar } from './screens/Familiar.jsx';

export function App() {
  const { status, me, meId, logout, error, clearError, members, loadDemo, clearAll } = useFamily();
  const [page, param] = useRoute();

  // Si ya entraste antes, vas directo a tu lista; si no, a la portada.
  const target = !me ? 'entrada' : page === 'familia' && param && param !== me.id ? 'familia' : 'lista';

  useEffect(() => {
    if (status !== 'ready') return;
    // Recordábamos a alguien que ya no existe (p. ej. se borró la base de datos).
    if (meId && !me) logout();
    const wanted = target === 'entrada' ? '' : target === 'lista' ? 'lista' : `familia/${param}`;
    const current = [page, param].filter(Boolean).join('/');
    if (current !== wanted) go(wanted, { replace: true });
  }, [status, meId, me, logout, target, page, param]);

  // Cada pantalla empieza arriba del todo.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [target, param]);

  if (status === 'loading') {
    return (
      <main className="screen center-screen" aria-busy="true">
        <p className="loading">Abriendo regalos…</p>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="screen center-screen">
        <div className="error-box">
          <h1 className="serif">No hay conexión con la lista</h1>
          <p>Comprueba tu conexión a internet y vuelve a intentarlo.</p>
          <button type="button" className="btn btn--gold" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      {!isShared && (
        <div className="local-banner">
          <span>Modo de prueba: los datos solo se guardan en este navegador.</span>
          <span className="local-banner__actions">
            <button type="button" onClick={loadDemo}>
              {members.length ? 'Recargar familia de prueba' : 'Cargar familia de prueba'}
            </button>
            {members.length > 0 && (
              <button type="button" onClick={clearAll}>
                Vaciar
              </button>
            )}
          </span>
        </div>
      )}
      {error && (
        <div className="toast" role="alert">
          <span>{error}</span>
          <button type="button" onClick={clearError}>
            Vale
          </button>
        </div>
      )}
      {target === 'entrada' && <Entrada />}
      {target === 'lista' && <Lista />}
      {target === 'familia' && <Familiar memberId={param} />}
    </>
  );
}
