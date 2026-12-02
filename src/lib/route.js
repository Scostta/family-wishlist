import { useEffect, useState } from 'react';

// Rutas con hash (#/lista, #/familia/<id>) para que funcione en cualquier hosting estático
// y el botón "atrás" del móvil haga lo esperado.
export function useRoute() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent);
}

export function go(path, { replace = false } = {}) {
  const target = `#/${path}`;
  if (replace) window.location.replace(target);
  else window.location.hash = target;
}
