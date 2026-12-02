import { useEffect, useRef, useState } from 'react';
import { Trash } from './icons.jsx';

/**
 * Modal de confirmación para acciones que no se pueden deshacer.
 * El foco empieza en "Cancelar" para que un Intro despistado no borre nada.
 */
export function ConfirmDialog({ title, message, confirmLabel = 'Borrar', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef(null);
  const opener = useRef(document.activeElement);

  useEffect(() => {
    cancelRef.current?.focus();
    const back = opener.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      // Si lo que abrió el modal ya no existe (el deseo se ha borrado), el foco va al campo de añadir.
      if (back?.isConnected) back.focus();
      else document.getElementById('deseo')?.focus({ preventScroll: true });
    };
  }, []);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } catch {
      setBusy(false);
    }
  };

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-message"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !busy) onCancel();
          // Mantiene el Tab dentro del modal (solo hay dos botones).
          if (e.key === 'Tab') {
            const buttons = [...e.currentTarget.querySelectorAll('button:not(:disabled)')];
            const i = buttons.indexOf(document.activeElement);
            const next = e.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length;
            e.preventDefault();
            buttons[next]?.focus();
          }
        }}
      >
        <span className="dialog__icon" aria-hidden="true">
          <Trash size={24} />
        </span>
        <h2 id="dialog-title" className="serif dialog__title">
          {title}
        </h2>
        <p id="dialog-message" className="dialog__message">
          {message}
        </p>
        <div className="dialog__actions">
          <button ref={cancelRef} type="button" className="btn btn--ghost" onClick={onCancel} disabled={busy}>
            Cancelar
          </button>
          <button type="button" className="btn btn--red" onClick={confirm} disabled={busy}>
            {busy ? 'Borrando…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
