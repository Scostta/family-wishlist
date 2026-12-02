import { useEffect, useRef } from 'react';

/** Cuatro casillas para el PIN. Por debajo es un único <input> numérico (teclado de números en el móvil). */
export function PinInput({ id, value, onChange, disabled, invalid, describedBy }) {
  const ref = useRef(null);

  // Foco al aparecer y de nuevo tras un intento fallido (mientras comprueba está desactivado).
  useEffect(() => {
    if (!disabled) ref.current?.focus();
  }, [disabled]);

  return (
    <div className={`pin${invalid ? ' pin--invalid' : ''}`}>
      <input
        ref={ref}
        id={id}
        className="pin__input"
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        maxLength={4}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      />
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`pin__box${i < value.length ? ' is-filled' : ''}${i === value.length ? ' is-current' : ''}`}
        />
      ))}
    </div>
  );
}
