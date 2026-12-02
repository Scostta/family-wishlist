/** Quita tildes, espacios sobrantes y mayúsculas para comparar nombres. */
export function fold(s) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function cleanName(s) {
  return s.trim().replace(/\s+/g, ' ');
}

export function initials(name) {
  const w = cleanName(name).split(' ');
  const pair = w.length > 1 ? w[0][0] + w[w.length - 1][0] : w[0].slice(0, 1);
  return pair.toUpperCase();
}

export function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Devuelve una URL http(s) válida, '' si está vacía o null si no es válida. */
export function normalizeUrl(raw) {
  const t = (raw ?? '').trim();
  if (!t) return '';
  const withProto = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(withProto);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function hostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** En enero seguimos hablando de las Navidades del año anterior. */
export function christmasYear(d = new Date()) {
  return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
}

/**
 * Nombre de la familia de este despliegue (variable VITE_FAMILY_NAME en Vercel), p. ej. "Familia Sans".
 * Sirve para no confundir los enlaces cuando hay una copia de la app por familia. Vacío = no se muestra.
 */
export const FAMILY_NAME = (import.meta.env.VITE_FAMILY_NAME ?? '').trim();

/** "Familia Sans · Navidad 2026", o solo "Navidad 2026" si no hay nombre. */
export function seasonLabel() {
  return FAMILY_NAME ? `${FAMILY_NAME} · Navidad ${christmasYear()}` : `Navidad ${christmasYear()}`;
}
