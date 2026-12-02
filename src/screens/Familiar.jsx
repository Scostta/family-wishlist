import { useFamily } from '../FamilyContext.jsx';
import { EmptyGift, OpenGift } from '../components/Gift.jsx';
import { ArrowLeft } from '../components/icons.jsx';
import { SplitText } from '../components/motion.jsx';
import { paletteFor } from '../lib/palette.js';
import { hostname } from '../lib/text.js';

export function Familiar({ memberId }) {
  const { members } = useFamily();
  const member = members.find((m) => m.id === memberId);

  const back = (
    <div className="familiar__bar">
      <a className="pill pill--back" href="#/lista">
        <ArrowLeft />
        La familia
      </a>
    </div>
  );

  if (!member) {
    return (
      <main className="screen familiar">
        <div className="nieve nieve--hero" aria-hidden="true" />
        {back}
        <div className="familiar__hero">
          <h1 className="serif familiar__name">No encontramos a esta persona</h1>
          <p className="familiar__sub">Puede que el enlace esté mal copiado.</p>
        </div>
      </main>
    );
  }

  const n = member.wishes.length;
  const p = paletteFor(member.colorIndex);

  return (
    <main className="screen familiar">
      <div className="nieve nieve--hero" aria-hidden="true" />
      <div className="familiar__glow" aria-hidden="true" style={{ '--glow': `${p.light}59` }} />
      {back}

      <div className="familiar__hero">
        <div className="familiar__gift">
          {n > 0 ? (
            <OpenGift color={member.colorIndex} label={`El regalo de ${member.name}, abierto`} />
          ) : (
            <span className="familiar__empty">
              <EmptyGift w={106} h={96} />
            </span>
          )}
        </div>
        <SplitText as="h1" className="serif familiar__name" text={member.name} delay={650} step={40} />
        <p className="familiar__sub">
          {n === 0 ? 'Todavía no ha pedido nada' : n === 1 ? 'Ha pedido 1 cosa' : `Ha pedido ${n} cosas`}
        </p>
      </div>

      <div className="paper paper--familiar">
        {n === 0 && (
          <div className="card empty-card" style={{ animationDelay: '700ms' }}>
            <span className="wish__title">Su lista está vacía</span>
            <span className="wish__note">Vuelve más tarde, o dale un toque para que la escriba.</span>
          </div>
        )}
        {member.wishes.map((w, i) => (
          <article key={w.id} className="card wish-view" style={{ animationDelay: `${800 + i * 90}ms` }}>
            <span className="wish-view__title">{w.title}</span>
            {w.note && <span className="wish-view__note">{w.note}</span>}
            {w.url && (
              <a className="btn-link" href={w.url} target="_blank" rel="noopener noreferrer">
                Ver en {hostname(w.url)}
                <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17L17 7M8 7h9v9" />
                </svg>
              </a>
            )}
          </article>
        ))}
        <p className="secret-note">
          Si te ha tocado {member.name}, tu secreto está a salvo: nadie ve quién mira cada lista.
        </p>
      </div>
    </main>
  );
}
