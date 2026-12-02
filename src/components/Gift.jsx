import { paletteFor } from '../lib/palette.js';

/** Regalo cerrado dibujado con CSS, proporcional a w × h. */
export function Gift({ w, h, color = 0, cross = false, rotate = 0, style }) {
  const p = paletteFor(color);
  const lid = Math.round(Math.min(w * 0.27, h * 0.26));
  const bodyTop = Math.round(lid * 0.75);
  const over = Math.max(3, Math.round(w * 0.06));
  const rib = Math.max(6, Math.round(w * 0.16));
  const bow = Math.round(w * 0.34);
  const bowBorder = Math.max(3, Math.round(w * 0.06));
  const r = Math.max(3, Math.round(w * 0.04));
  const rb = Math.max(8, Math.round(w * 0.11));

  return (
    <span
      aria-hidden="true"
      className="gift"
      style={{ width: w, height: h, transform: rotate ? `rotate(${rotate}deg)` : undefined, ...style }}
    >
      <span
        style={{
          left: 0,
          right: 0,
          top: bodyTop,
          bottom: 0,
          borderRadius: `${r}px ${r}px ${rb}px ${rb}px`,
          background: `linear-gradient(160deg, ${p.light}, ${p.base})`,
        }}
      />
      <span style={{ left: -over, right: -over, top: 0, height: lid, borderRadius: Math.round(lid * 0.32), background: p.lid }} />
      {cross && (
        <span style={{ left: 0, right: 0, top: bodyTop + (h - bodyTop) * 0.42, height: Math.round(rib * 0.9), background: p.ribbon }} />
      )}
      <span style={{ left: (w - rib) / 2, width: rib, top: 0, bottom: 0, background: p.ribbon }} />
      <span
        className="gift__bow"
        style={{
          left: w / 2 - bow + w * 0.04,
          top: -bow * 0.7,
          width: bow,
          height: bow,
          borderWidth: bowBorder,
          borderColor: p.ribbon,
          borderRadius: '50% 50% 0 50%',
          transform: 'rotate(-12deg)',
        }}
      />
      <span
        className="gift__bow"
        style={{
          left: w / 2 + w * 0.02,
          top: -bow * 0.7,
          width: bow,
          height: bow,
          borderWidth: bowBorder,
          borderColor: p.ribbon,
          borderRadius: '50% 50% 50% 0',
          transform: 'rotate(12deg)',
        }}
      />
    </span>
  );
}

/** Regalo "por envolver": para quien todavía no ha escrito su lista. */
export function EmptyGift({ w, h }) {
  const lid = Math.round(Math.min(w * 0.27, h * 0.26));
  const bodyTop = Math.round(lid * 0.75);
  const over = Math.max(3, Math.round(w * 0.06));
  return (
    <span aria-hidden="true" className="gift" style={{ width: w, height: h }}>
      <span className="gift__dashed" style={{ left: 0, right: 0, top: bodyTop, bottom: 0, borderRadius: '3px 3px 8px 8px' }} />
      <span
        className="gift__dashed"
        style={{ left: -over, right: -over, top: 0, height: lid, borderRadius: 4, background: 'var(--cream)' }}
      />
    </span>
  );
}

// Chispas que salen disparadas al abrir el regalo.
const BURST = Array.from({ length: 10 }, (_, i) => ({
  a: -170 + i * 18 + (i % 2) * 6,
  d: 46 + (i % 3) * 16,
  size: 4 + (i % 3),
  color: i % 2 ? '#FFE3A8' : '#FFFFFF',
}));

/** El regalo de la ficha de un familiar (150 × 150): tiembla, salta la tapa y salen chispas. */
export function OpenGift({ color = 0, label }) {
  const p = paletteFor(color);
  return (
    <div role="img" aria-label={label} className="open-gift">
      <span className="open-gift__layer">
        <span style={{ left: 22, top: 56, width: 106, height: 90, borderRadius: '4px 4px 14px 14px', background: `linear-gradient(160deg, ${p.light}, ${p.base})` }} />
        <span style={{ left: 22, top: 56, width: 106, height: 16, borderRadius: '4px 4px 0 0', background: p.inner }} />
        <span style={{ left: 67, top: 56, width: 16, height: 90, background: p.ribbon }} />
      </span>
      <span className="open-gift__layer">
        {BURST.map((s, i) => (
          <span
            key={i}
            className="open-gift__burst"
            style={{ width: s.size, height: s.size, background: s.color, '--a': `${s.a}deg`, '--d': `${s.d}px` }}
          />
        ))}
        <span className="open-gift__spark open-gift__twinkle" style={{ left: 50, top: 34, width: 6, height: 6, background: '#FFE3A8' }} />
        <span className="open-gift__spark open-gift__twinkle" style={{ left: 96, top: 40, width: 5, height: 5, background: '#FFFFFF' }} />
        <span className="open-gift__spark open-gift__twinkle" style={{ left: 74, top: 30, width: 4, height: 4, background: '#FFE3A8' }} />
      </span>
      <span className="open-gift__layer open-gift__lid">
        <span style={{ left: 8, top: 6, width: 120, height: 26, borderRadius: 8, background: p.lid, transform: 'rotate(-16deg)' }} />
        <span style={{ left: 56, top: -4, width: 16, height: 26, background: p.ribbon, transform: 'rotate(-16deg)' }} />
        <span className="gift__bow" style={{ left: 36, top: -24, width: 34, height: 34, borderWidth: 6, borderColor: p.ribbon, borderRadius: '50% 50% 0 50%', transform: 'rotate(-28deg)' }} />
        <span className="gift__bow" style={{ left: 66, top: -32, width: 34, height: 34, borderWidth: 6, borderColor: p.ribbon, borderRadius: '50% 50% 50% 0', transform: 'rotate(-4deg)' }} />
      </span>
    </div>
  );
}

const PILE = [
  { w: 108, h: 92, left: 6, top: 126 },
  { w: 96, h: 116, left: 124, top: 102, cross: true },
  { w: 66, h: 68, left: 230, top: 150 },
  { w: 82, h: 74, left: 30, top: 50 },
  { w: 70, h: 62, left: 140, top: 22, rotate: 6 },
  { w: 58, h: 56, left: 228, top: 80, rotate: -8 },
];

// Orden de caída: primero los de abajo.
const FALL_ORDER = [0, 1, 2, 3, 5, 4];

/** Hace saltar un regalo al tocarlo (reinicia la animación aunque ya estuviera saltando). */
function hop(e) {
  const el = e.currentTarget;
  el.classList.remove('is-hop');
  void el.offsetWidth;
  el.classList.add('is-hop');
}

/** La pila de regalos de la portada: caen al cargar y saltan al tocarlos. */
export function GiftPile() {
  return (
    <div role="img" aria-label="Una pila de regalos, uno por familiar" className="pile">
      {PILE.map((g, i) => (
        <span key={i} className="pile__item" style={{ left: g.left, top: g.top, '--i': FALL_ORDER.indexOf(i) }}>
          <span className="pile__hop" onPointerDown={hop} onAnimationEnd={(e) => e.currentTarget.classList.remove('is-hop')}>
            <Gift w={g.w} h={g.h} color={i} cross={g.cross} rotate={g.rotate} />
          </span>
        </span>
      ))}
      <span className="pile__shadow" />
    </div>
  );
}
