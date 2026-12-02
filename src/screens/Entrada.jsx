import { useState } from 'react';
import { useFamily } from '../FamilyContext.jsx';
import { GiftPile } from '../components/Gift.jsx';
import { ArrowLeft, ArrowRight } from '../components/icons.jsx';
import { PinInput } from '../components/PinInput.jsx';
import { SplitText } from '../components/motion.jsx';
import { paletteFor } from '../lib/palette.js';
import { christmasYear, cleanName, fold, initials } from '../lib/text.js';
import { go } from '../lib/route.js';

const ERRORS = {
  pin: 'PIN incorrecto. Prueba otra vez.',
  locked: 'Demasiados intentos. Espera 10 minutos y vuelve a probar.',
  pin_format: 'El PIN son 4 números.',
  name: 'El nombre tiene que tener entre 2 y 40 letras.',
  full: 'La familia ya está completa. Habla con quien organiza.',
};

export function Entrada() {
  const { members, lastMember, forgetLast } = useFamily();
  // Paso 1: nombre. Paso 2: PIN (elegirlo y repetirlo si es nuevo, o escribirlo si ya lo tiene).
  // Si este móvil recuerda a alguien, empezamos directamente en "¿Eres Lucía?".
  const [who, setWho] = useState(() =>
    lastMember ? { name: lastMember.name, hasPin: lastMember.hasPin, remembered: true } : null,
  ); // { name, hasPin, remembered? }
  // La tarjeta entra desde abajo la primera vez; al cambiar de paso, desliza de lado.
  const [stepped, setStepped] = useState(false);
  const goTo = (next) => {
    setStepped(true);
    setWho(next);
  };

  return (
    <main className="screen entrada">
      <div className="nieve" aria-hidden="true" />
      <div className="entrada__glow" aria-hidden="true" />

      <header className="entrada__head">
        <span className="pill">Navidad {christmasYear()}</span>
        <SplitText as="h1" className="serif entrada__title" text="Amigo invisible" delay={150} step={45} />
        <p className="entrada__lead">Cada familiar es un regalo. Ábrelo y descubre qué le hace ilusión.</p>
      </header>

      <GiftPile />

      {who ? (
        <PinStep
          key={who.name}
          who={who}
          stepped={stepped}
          onBack={() => {
            if (who.remembered) forgetLast();
            goTo(null);
          }}
          onClaimed={() => setWho({ ...who, hasPin: true })}
        />
      ) : (
        <NameStep members={members} onNext={goTo} stepped={stepped} />
      )}
    </main>
  );
}

function NameStep({ members, onNext, stepped }) {
  const [typed, setTyped] = useState('');

  const q = fold(typed);
  const exact = members.find((m) => fold(m.name) === q);
  // Sin escribir nada se ve toda la familia; al escribir, se filtra.
  const shown = exact
    ? []
    : members
        .filter((m) => !q || fold(m.name).includes(q))
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const isNew = Boolean(q) && !exact && shown.length === 0;

  const pick = (m) => onNext({ name: m.name, hasPin: m.hasPin });

  const submit = (e) => {
    e.preventDefault();
    if (q.length < 2) return;
    onNext(exact ? { name: exact.name, hasPin: exact.hasPin } : { name: cleanName(typed), hasPin: false });
  };

  return (
    <form className={`entrada__card${stepped ? ' is-step' : ''}`} onSubmit={submit}>
      <label htmlFor="nombre" className="serif entrada__label">
        ¿Quién eres?
      </label>
      <input
        id="nombre"
        className="entrada__input"
        type="text"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        autoComplete="off"
        autoCapitalize="words"
        placeholder={members.length ? 'Busca o escribe tu nombre' : 'Escribe tu nombre'}
        maxLength={40}
        aria-describedby="nombre-ayuda"
      />
      <div id="nombre-ayuda" className="entrada__hint" aria-live="polite">
        {shown.length > 0 && (
          <div className="chips">
            {shown.map((m, i) => {
              const p = paletteFor(m.colorIndex);
              return (
                <button
                  key={m.id}
                  type="button"
                  className="chip"
                  style={{ animationDelay: `${(stepped ? 0 : 900) + i * 30}ms` }}
                  onClick={() => pick(m)}
                >
                  <span aria-hidden="true" className="chip__avatar" style={{ background: p.light, color: p.ink }}>
                    {initials(m.name)}
                  </span>
                  {m.name}
                </button>
              );
            })}
          </div>
        )}
        {exact && <p className="hint hint--gold">Hola, {exact.name}. Tu regalo te espera.</p>}
        {isNew && <p className="hint">No te encontramos. Al entrar te añadimos a la familia.</p>}
      </div>
      <button type="submit" className="btn btn--gold" disabled={q.length < 2}>
        Siguiente
        <ArrowRight />
      </button>
    </form>
  );
}

function PinStep({ who, onBack, onClaimed, stepped }) {
  const { enter } = useFamily();
  const [stage, setStage] = useState(who.hasPin ? 'login' : 'choose'); // login | choose | confirm
  const [attempt, setAttempt] = useState(0); // cambia en cada error para repetir la sacudida
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const copy = {
    login: {
      label: who.remembered ? `¿Eres ${who.name}?` : 'Tu PIN',
      lead: who.remembered ? 'Pon tu PIN para entrar.' : `Hola, ${who.name}. Escribe tus 4 números.`,
      help: '¿No te acuerdas? Pide a quien organiza que te lo reinicie.',
      button: 'Entrar',
    },
    choose: {
      label: 'Elige tu PIN',
      lead: 'Cuatro números que solo sepas tú. Así nadie más podrá tocar tu lista.',
      help: 'Te lo pediremos si entras desde otro móvil.',
      button: 'Siguiente',
    },
    confirm: {
      label: 'Repite tu PIN',
      lead: 'Para asegurarnos de que lo has escrito bien.',
      help: 'Te lo pediremos si entras desde otro móvil.',
      button: 'Entrar',
    },
  }[stage];

  const submit = async (value) => {
    if (busy || value.length !== 4) return;

    if (stage === 'choose') {
      setFirstPin(value);
      setPin('');
      setStage('confirm');
      return;
    }
    if (stage === 'confirm' && value !== firstPin) {
      setAttempt((a) => a + 1);
      setError('No coinciden. Elige tu PIN otra vez.');
      setFirstPin('');
      setPin('');
      setStage('choose');
      return;
    }

    setBusy(true);
    try {
      await enter(who.name, value);
      go('lista', { replace: true });
    } catch (e) {
      setBusy(false);
      setPin('');
      setAttempt((a) => a + 1);
      if (e.code === 'pin' && stage !== 'login') {
        // Otra persona ha elegido PIN para este nombre mientras tanto.
        onClaimed();
        setStage('login');
        setError(`${who.name} ya tiene PIN. Escribe ese PIN para entrar.`);
        return;
      }
      setError(ERRORS[e.code] ?? 'No hemos podido entrar. Revisa la conexión e inténtalo otra vez.');
    }
  };

  const onChange = (value) => {
    setPin(value);
    setError('');
    if (value.length === 4) submit(value);
  };

  return (
    <form
      className={`entrada__card${stepped ? ' is-step' : ''}`}
      onSubmit={(e) => {
        e.preventDefault();
        submit(pin);
      }}
    >
      <button type="button" className="step-back" onClick={onBack}>
        <ArrowLeft size={16} />
        {who.remembered ? `No soy ${who.name}` : 'Cambiar nombre'}
      </button>
      <label htmlFor="pin" className="serif entrada__label">
        {copy.label}
      </label>
      <p className="hint entrada__pin-lead">{copy.lead}</p>
      <PinInput
        key={`${stage}-${attempt}`}
        id="pin"
        value={pin}
        onChange={onChange}
        disabled={busy}
        invalid={Boolean(error)}
        describedBy="pin-ayuda"
      />
      <div id="pin-ayuda" className="entrada__hint" aria-live="polite">
        {error ? <p className="hint hint--error">{error}</p> : <p className="hint">{copy.help}</p>}
      </div>
      <button type="submit" className="btn btn--gold" disabled={pin.length < 4 || busy}>
        {busy ? 'Entrando…' : copy.button}
        <ArrowRight />
      </button>
    </form>
  );
}
