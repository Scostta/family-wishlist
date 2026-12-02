import { useRef, useState } from 'react';
import { useFamily } from '../FamilyContext.jsx';
import { EmptyGift, Gift } from '../components/Gift.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { External, Pencil, Plus, Share, Trash } from '../components/icons.jsx';
import { SplitText, useConfetti, useCountUp } from '../components/motion.jsx';
import { WishSheet } from '../components/WishSheet.jsx';
import { hostname, plural, seasonLabel } from '../lib/text.js';
import { go } from '../lib/route.js';

export function Lista() {
  const { me, members, wishCount, logout, addWish, updateWish, deleteWish } = useFamily();
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null); // deseo pendiente de confirmar
  const [leaving, setLeaving] = useState(() => new Set()); // deseos que se están borrando (animación de salida)
  const [copied, setCopied] = useState(false);
  const [confetti, fireConfetti] = useConfetti();

  // Los deseos que ya estaban al abrir la pantalla entran escalonados; los nuevos, con un "pop".
  const initialIds = useRef(null);
  initialIds.current ??= new Set(me.wishes.map((w) => w.id));

  const others = members.filter((m) => m.id !== me.id);
  const withList = members.filter((m) => m.wishes.length > 0).length;
  const progress = members.length ? Math.round((withList / members.length) * 100) : 0;
  const withListShown = useCountUp(withList, { delay: 700 });
  const wishCountShown = useCountUp(wishCount, { delay: 700 });

  const add = async (e) => {
    e.preventDefault();
    if (!draft.trim() || adding) return;
    setAdding(true);
    try {
      await addWish(draft);
      setDraft('');
      fireConfetti();
    } finally {
      setAdding(false);
    }
  };

  // Cerramos el modal en el acto y el deseo se desvanece mientras se borra.
  // Si el servidor falla, vuelve a aparecer (y sale el aviso de error).
  const confirmDelete = async () => {
    const wish = deleting;
    setDeleting(null);
    setLeaving((s) => new Set(s).add(wish.id));
    try {
      await deleteWish(wish.id);
      document.getElementById('deseo')?.focus({ preventScroll: true });
    } catch {
      setLeaving((s) => {
        const next = new Set(s);
        next.delete(wish.id);
        return next;
      });
    }
  };

  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Amigo invisible', text: 'Apunta qué te gustaría de regalo', url });
      } catch {
        // El usuario ha cerrado el diálogo de compartir.
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <main className="screen lista">
      <div className="nieve nieve--top" aria-hidden="true" />

      <header className="lista__head">
        <Gift w={58} h={56} color={me.colorIndex} style={{ marginTop: 14 }} />
        <div className="lista__hello">
          <span className="lista__kicker">{seasonLabel()}</span>
          <SplitText as="h1" className="serif lista__title" text={`Hola, ${me.name}`} delay={200} step={30} />
        </div>
        <button
          type="button"
          className="pill pill--button"
          onClick={() => {
            logout();
            go('', { replace: true });
          }}
        >
          Salir
        </button>
      </header>

      <div className="paper">
        <div className="section-head">
          <h2 className="serif section-title">Tu lista</h2>
          <span className="muted-strong">{plural(me.wishes.length, 'deseo', 'deseos')}</span>
        </div>

        <ul className="wishes" role="list">
          {me.wishes.map((w, i) => (
            <li
              key={w.id}
              className={`card wish${initialIds.current.has(w.id) ? '' : ' is-new'}${leaving.has(w.id) ? ' is-leaving' : ''}`}
              style={initialIds.current.has(w.id) ? { animationDelay: `${300 + i * 70}ms` } : undefined}
            >
              <div className="wish__text">
                <span className="wish__title">{w.title}</span>
                {w.note && <span className="wish__note">{w.note}</span>}
                {w.url && (
                  <a className="link-chip" href={w.url} target="_blank" rel="noopener noreferrer">
                    {hostname(w.url)}
                    <External />
                  </a>
                )}
              </div>
              <div className="wish__actions">
                <button type="button" className="icon-btn" aria-label={`Editar ${w.title}`} onClick={() => setEditing(w)}>
                  <Pencil />
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  aria-label={`Borrar ${w.title}`}
                  onClick={() => setDeleting(w)}
                >
                  <Trash />
                </button>
              </div>
            </li>
          ))}
          <li style={{ animationDelay: `${300 + initialIds.current.size * 70}ms` }}>
            <form className="add-row" onSubmit={add}>
              <label htmlFor="deseo" className="sr-only">
                Añade algo que te gustaría
              </label>
              <input
                id="deseo"
                className="add-row__input"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                autoComplete="off"
                placeholder="Añade algo que te gustaría"
                maxLength={120}
              />
              <button type="submit" className="add-row__btn" aria-label="Añadir deseo" disabled={!draft.trim() || adding}>
                <Plus />
              </button>
              <span className="add-row__burst">{confetti}</span>
            </form>
          </li>
        </ul>
        {me.wishes.length > 0 && me.wishes.every((w) => !w.note && !w.url) && (
          <p className="tip">Toca el lápiz para añadir talla, color o un enlace.</p>
        )}

        <div className="section-head section-head--family">
          <h2 className="serif section-title">La familia</h2>
          {others.length > 0 && <span className="muted-strong">Toca un regalo</span>}
        </div>

        {others.length > 0 ? (
          <ul className="family" role="list">
            {others.map((m, i) => (
              <li key={m.id} style={{ animationDelay: `${450 + i * 45}ms` }}>
                <a className="family__item" href={`#/familia/${encodeURIComponent(m.id)}`}>
                  <span className="family__gift">
                    {m.wishes.length > 0 ? <Gift w={46} h={42} color={m.colorIndex} /> : <EmptyGift w={46} h={42} />}
                  </span>
                  <span className="family__name">{m.name}</span>
                  <span className="family__count">
                    {m.wishes.length > 0 ? plural(m.wishes.length, 'deseo', 'deseos') : 'Sin lista'}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-family">
            <p>Todavía no ha entrado nadie más. Pásale el enlace a la familia.</p>
            <button type="button" className="btn btn--dark btn--small" onClick={share}>
              <Share />
              {copied ? 'Enlace copiado' : 'Compartir enlace'}
            </button>
          </div>
        )}

        <div className="progress">
          <div className="progress__row">
            <span>
              {withListShown} de {members.length} ya tienen lista
            </span>
            <span>
              {wishCountShown} {wishCount === 1 ? 'deseo' : 'deseos'}
            </span>
          </div>
          <div className="progress__track" aria-hidden="true">
            <div className="progress__bar" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {deleting && (
        <ConfirmDialog
          title="¿Borrar este deseo?"
          message={`«${deleting.title}» desaparecerá de tu lista. No se puede deshacer.`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}

      {editing && (
        <WishSheet
          wish={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => updateWish(editing.id, patch)}
          onDelete={() => deleteWish(editing.id)}
        />
      )}
    </main>
  );
}
