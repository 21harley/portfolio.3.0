import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_ORIENTATION, DEFAULT_PATTERNS, MAX_INPUT, fillPattern, stripDisallowed } from '../data/mandala.js';
import MandalaGizmo from './MandalaGizmo.jsx';

const RINGS = ['all', 0, 1, 2];

// El selector de anillo es compartido: decide a qué anillo van los símbolos y qué orienta la guía.
export default function MandalaTerminal({ patterns, onChange, orientation, onOrientationChange }) {
  const { t } = useTranslation();
  const [ring, setRing] = useState('all');
  const [input, setInput] = useState('');
  const [log, setLog] = useState([]);
  const help = useRef(null);

  const angle = ring === 'all' ? orientation.all : orientation.rings[ring];
  const orient = (v) => onOrientationChange(ring === 'all'
    ? { ...orientation, all: v }
    : { ...orientation, rings: orientation.rings.map((r, i) => (i === ring ? v : r)) });

  // El mismo mensaje seguido no se repite (p. ej. varias teclas no válidas).
  const print = (kind, text) => setLog((l) => (l.at(-1)?.text === text ? l
    : [...l.slice(-2), { kind, text, id: Date.now() + Math.random() }]));

  const type = (e) => {
    const clean = stripDisallowed(e.target.value).slice(0, MAX_INPUT);
    if (clean !== e.target.value.slice(0, MAX_INPUT)) print('err', t('terminal.invalid'));
    setInput(clean);
  };

  const apply = (e) => {
    e.preventDefault();
    if (!input.trim()) return print('err', t('terminal.empty'));
    const targets = ring === 'all' ? [0, 1, 2] : [ring];
    onChange(patterns.map((p, i) => (targets.includes(i) ? fillPattern(input, DEFAULT_PATTERNS[i].length) : p)));
    print('ok', `${ring === 'all' ? t('terminal.all') : `${t('terminal.ring')} ${ring + 1}`} ← ${input}`);
    setInput('');
  };

  const reset = () => {
    onChange(DEFAULT_PATTERNS);
    onOrientationChange(DEFAULT_ORIENTATION);
    print('ok', t('terminal.resetDone'));
  };

  return (
    <div className="mandala-terminal">
      <div className="mandala-terminal__bar">
        <span className="mandala-terminal__dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="mandala-terminal__title">~/mandala</span>
        <button type="button" onClick={reset} aria-label={t('terminal.reset')} title={t('terminal.reset')}>
          <i className="fa-solid fa-rotate-left" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => help.current.showModal()} aria-label={t('terminal.help')} title={t('terminal.help')}>?</button>
      </div>

      <div className="mandala-terminal__screen">
        <MandalaGizmo orientation={angle} onChange={orient} />
        <div className="mandala-terminal__rings" role="radiogroup" aria-label={t('terminal.ring')}>
          <span aria-hidden="true">$ {t('terminal.ring')}:</span>
          {RINGS.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={ring === r}
              className={ring === r ? 'is-active' : ''} onClick={() => setRing(r)}>
              {r === 'all' ? '*' : r + 1}
            </button>
          ))}
        </div>
        <div className="mandala-terminal__log" aria-live="polite">
          {log.map((l) => <p key={l.id} className={`is-${l.kind}`}>{l.kind === 'ok' ? '✓' : '✗'} {l.text}</p>)}
        </div>
        <form onSubmit={apply} className="mandala-terminal__prompt">
          <label htmlFor="mandala-input">&gt;</label>
          <input id="mandala-input" value={input} onChange={type} maxLength={MAX_INPUT}
            placeholder="<> {} /\ *+" autoComplete="off" spellCheck={false} aria-label={t('terminal.placeholder')} />
        </form>
      </div>

      <dialog ref={help} className="mandala-help" onClick={(e) => e.target === e.currentTarget && help.current.close()}>
        <div className="mandala-terminal__bar">
          <span className="mandala-terminal__dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="mandala-terminal__title">{t('terminal.helpTitle')}</span>
          <button type="button" onClick={() => help.current.close()} aria-label={t('terminal.close')}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        <div className="mandala-help__body">
          <ol>
            {t('terminal.helpSteps', { returnObjects: true }).map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className="mandala-help__example">&gt; &lt;&gt;  &nbsp;·&nbsp; &gt; {'{ }'} &nbsp;·&nbsp; &gt; /\ &nbsp;·&nbsp; &gt; *-+</p>
          <button type="button" className="minigame-btn" onClick={() => help.current.close()}>{t('terminal.close')}</button>
        </div>
      </dialog>
    </div>
  );
}
