import { useEffect, useRef, useState } from 'react';
import { normalizeUrl } from '../lib/text.js';
import { Close } from './icons.jsx';
import { HoldButton } from './motion.jsx';

/** Hoja inferior para completar o borrar un deseo. */
export function WishSheet({ wish, onSave, onDelete, onClose }) {
  const [title, setTitle] = useState(wish.title);
  const [note, setNote] = useState(wish.note);
  const [url, setUrl] = useState(wish.url);
  const [urlError, setUrlError] = useState(false);
  const [busy, setBusy] = useState(false);
  const firstField = useRef(null);
  const opener = useRef(document.activeElement);

  useEffect(() => {
    firstField.current?.focus();
    const back = opener.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      back?.focus?.();
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const cleanUrl = normalizeUrl(url);
    if (cleanUrl === null) {
      setUrlError(true);
      return;
    }
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onSave({ title: title.trim(), note: note.trim(), url: cleanUrl });
      onClose();
    } catch {
      setBusy(false);
    }
  };

  // Solo se llega aquí tras mantener pulsado el botón: esa es la confirmación.
  const remove = async () => {
    setBusy(true);
    try {
      await onDelete();
      onClose();
    } catch {
      setBusy(false);
    }
  };

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        onSubmit={submit}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div className="sheet__head">
          <h2 id="sheet-title" className="serif sheet__title">
            Tu deseo
          </h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <Close />
          </button>
        </div>

        <label className="field">
          <span className="field__label">Qué te gustaría</span>
          <input ref={firstField} className="field__input" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
        </label>

        <label className="field">
          <span className="field__label">Detalles</span>
          <input
            className="field__input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Talla, color, modelo…"
            maxLength={200}
          />
        </label>

        <label className="field">
          <span className="field__label">Enlace</span>
          <input
            className="field__input"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setUrlError(false);
            }}
            placeholder="Pega aquí el enlace de la tienda"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            aria-invalid={urlError}
            aria-describedby={urlError ? 'url-error' : undefined}
          />
          {urlError && (
            <span id="url-error" className="field__error">
              Ese enlace no parece válido.
            </span>
          )}
        </label>

        <div className="sheet__actions">
          <HoldButton onConfirm={remove} disabled={busy} label="Borrar deseo: mantén pulsado">
            Mantén para borrar
          </HoldButton>
          <button type="submit" className="btn btn--dark" disabled={busy || !title.trim()}>
            {busy ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
