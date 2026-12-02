import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PALETTES } from '../lib/palette.js';

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

/** true si el sistema pide reducir el movimiento: entonces nos saltamos las animaciones. */
export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(() => window.matchMedia(REDUCE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(REDUCE_QUERY);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduce;
}

/** Texto que aparece letra a letra (desenfocado → nítido). Los lectores de pantalla leen el texto entero. */
export function SplitText({ text, as: Tag = 'span', className, delay = 0, step = 35 }) {
  let i = 0;
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, w) => (
        <span key={w}>
          <span className="split__word" aria-hidden="true">
            {[...word].map((ch, c) => (
              <span key={c} className="split__char" style={{ animationDelay: `${delay + i++ * step}ms` }}>
                {ch}
              </span>
            ))}
          </span>
          {w < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}

/** Número que sube hasta su valor (y se mueve suavemente cuando cambia). */
export function useCountUp(value, { duration = 800, delay = 0 } = {}) {
  const reduce = usePrefersReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const current = useRef(reduce ? value : 0);
  const first = useRef(true);

  useEffect(() => {
    if (reduce) {
      current.current = value;
      setShown(value);
      return undefined;
    }
    const from = current.current;
    const wait = first.current ? delay : 0;
    first.current = false;
    let raf;
    let start;
    const tick = (t) => {
      start ??= t + wait;
      const k = Math.min(1, Math.max(0, (t - start) / duration));
      const eased = 1 - (1 - k) ** 3;
      current.current = Math.round(from + (value - from) * eased);
      setShown(current.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, delay, reduce]);

  return shown;
}

const CONFETTI_COLORS = PALETTES.map((p) => p.light).concat('#FFC24B', '#FFFFFF');

function Burst() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        angle: (i / 18) * 360 + Math.random() * 18,
        dist: 38 + Math.random() * 46,
        spin: Math.round(Math.random() * 540 - 270),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 5 + Math.round(Math.random() * 4),
        h: 7 + Math.round(Math.random() * 6),
        round: i % 3 === 0,
      })),
    [],
  );
  return (
    <span className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti__piece"
          style={{
            '--a': `${p.angle}deg`,
            '--d': `${p.dist}px`,
            '--r': `${p.spin}deg`,
            width: p.w,
            height: p.round ? p.w : p.h,
            borderRadius: p.round ? '50%' : 2,
            background: p.color,
          }}
        />
      ))}
    </span>
  );
}

/** Devuelve [nodo, disparar]: pon el nodo dentro de un elemento con position: relative. */
export function useConfetti() {
  const reduce = usePrefersReducedMotion();
  const [bursts, setBursts] = useState([]);
  const fire = useCallback(() => {
    if (reduce) return;
    const id = `${Date.now()}-${Math.random()}`;
    setBursts((b) => [...b, id]);
    setTimeout(() => setBursts((b) => b.filter((x) => x !== id)), 1100);
  }, [reduce]);
  return [bursts.map((id) => <Burst key={id} />), fire];
}

/**
 * Botón de "mantén pulsado para confirmar": se rellena de tinta mientras lo mantienes
 * y vuelve atrás si sueltas antes. Funciona con ratón, dedo y teclado (Espacio / Intro).
 */
export function HoldButton({ onConfirm, disabled, label, children }) {
  const [holding, setHolding] = useState(false);
  const start = () => {
    if (!disabled) setHolding(true);
  };
  const stop = () => setHolding(false);
  const isKey = (e) => e.key === ' ' || e.key === 'Enter';

  return (
    <button
      type="button"
      className={`hold${holding ? ' is-holding' : ''}`}
      disabled={disabled}
      aria-label={label}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (isKey(e)) {
          e.preventDefault();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={(e) => isKey(e) && stop()}
    >
      <span className="hold__label">{children}</span>
      <span
        className="hold__fill"
        aria-hidden="true"
        onTransitionEnd={(e) => {
          if (holding && e.propertyName === 'clip-path') {
            setHolding(false);
            onConfirm();
          }
        }}
      >
        {children}
      </span>
    </button>
  );
}
