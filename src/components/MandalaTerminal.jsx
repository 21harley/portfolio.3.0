import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DEFAULT_ORIENTATION, DEFAULT_PATTERNS, MAX_INPUT, fillPattern, stripDisallowed } from '../data/mandala.js';
import MandalaGizmo from './MandalaGizmo.jsx';

const RINGS = ['all', 0, 1, 2];
// Partes que explica la guía (botón ?), en orden de lectura.
const PARTS = ['reset', 'gizmo', 'rings', 'log', 'prompt'];
const FRAME_GAP = 4; // px entre la parte y su marco

// El selector de anillo es compartido: decide a qué anillo van los símbolos y qué orienta la guía.
export default function MandalaTerminal({ patterns, onChange, orientation, onOrientationChange, ring, onRingChange }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [input, setInput] = useState('');
  const [log, setLog] = useState([]);
  const term = useRef(null);
  const helpBtn = useRef(null);
  const [tour, setTour] = useState(false);
  const [spots, setSpots] = useState([]);
  const [tip, setTip] = useState(null);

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

  // Guía: cada parte recibe un marco (capa propia, así los marcos se superponen sin cortarse)
  // y un círculo ? en su esquina. dx/dy = distancia hasta el botón ?, de donde salen los
  // círculos al encender la guía y adonde vuelven al apagarla.
  const measure = () => {
    const box = term.current.getBoundingClientRect();
    const b = helpBtn.current.getBoundingClientRect();
    const bx = b.left + b.width / 2 - box.left;
    const by = b.top + b.height / 2 - box.top;
    setSpots(PARTS.map((id) => {
      const r = term.current.querySelector(`[data-tour="${id}"]`).getBoundingClientRect();
      const left = r.left - box.left - FRAME_GAP;
      const top = r.top - box.top - FRAME_GAP;
      const w = r.width + FRAME_GAP * 2;
      const h = r.height + FRAME_GAP * 2;
      const x = left + w - 2;
      const y = top + 2;
      // Partes de la mitad inferior: la explicación se alinea por abajo y crece hacia arriba,
      // así nunca pasa del borde inferior de la terminal (la sección siguiente la taparía).
      const below = top + h / 2 > box.height / 2;
      const tipPos = below ? { bottom: box.height - (top + h) } : { top: top - 6 };
      return { id, left, top, w, h, x, y, dx: bx - x, dy: by - y, tipPos };
    }));
  };

  useLayoutEffect(() => {
    if (!tour) return;
    measure();
    const ro = new ResizeObserver(measure); // el registro crece al escribir comandos
    ro.observe(term.current);
    return () => ro.disconnect();
  }, [tour]);

  // Con la guía encendida, <main> sube por encima de la cabecera para que la capa oscura
  // la cubra también y solo la terminal quede a la vista.
  useEffect(() => {
    document.documentElement.classList.toggle('mandala-tour-open', tour);
    return () => document.documentElement.classList.remove('mandala-tour-open');
  }, [tour]);

  useEffect(() => {
    if (!tour) return;
    const key = (e) => {
      if (e.key !== 'Escape') return;
      if (tip) setTip(null);
      else setTour(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [tour, tip]);

  const toggleTour = () => { setTour((v) => !v); setTip(null); };
  const part = (id) => ({ 'data-tour': id });
  const spot = spots.find((s) => s.id === tip);
  const fly = reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 30 };

  return (
    <>
    {/* Capa oscura: va fuera de la terminal (su backdrop-filter atraparía un fixed). Clic = salir. */}
    <AnimatePresence>
      {tour && (
        <motion.div className="mandala-tour__scrim" aria-hidden="true" onClick={toggleTour}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.25 }} />
      )}
    </AnimatePresence>
    <div ref={term} className={`mandala-terminal ${tour ? 'is-touring' : ''}`}>
      <div className="mandala-terminal__bar">
        <span className="mandala-terminal__dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="mandala-terminal__title">~/mandala</span>
        <button type="button" onClick={reset} aria-label={t('terminal.reset')} title={t('terminal.reset')} {...part('reset')}>
          <i className="fa-solid fa-rotate-left" aria-hidden="true" />
        </button>
        <button ref={helpBtn} type="button" onClick={toggleTour} aria-pressed={tour}
          aria-label={t('terminal.help')} title={t('terminal.help')} className={tour ? 'is-help-on' : ''}>?</button>
      </div>

      <div className="mandala-terminal__screen">
        <div className="mandala-terminal__gizmo" {...part('gizmo')}>
          <MandalaGizmo orientation={angle} onChange={orient} />
        </div>
        <div className="mandala-terminal__rings" role="radiogroup" aria-label={t('terminal.ring')} {...part('rings')}>
          <span aria-hidden="true">$ {t('terminal.ring')}:</span>
          {RINGS.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={ring === r}
              className={`${ring === r ? 'is-active' : ''} ${r === 'all' ? '' : 'is-ring'}`} onClick={() => onRingChange(r)}>
              {r === 'all' ? '*' : r + 1}
            </button>
          ))}
        </div>
        <div className="mandala-terminal__log" aria-live="polite" {...part('log')}>
          {log.map((l) => <p key={l.id} className={`is-${l.kind}`}>{l.kind === 'ok' ? '✓' : '✗'} {l.text}</p>)}
        </div>
        <form onSubmit={apply} className="mandala-terminal__prompt" {...part('prompt')}>
          <label htmlFor="mandala-input">&gt;</label>
          <input id="mandala-input" value={input} onChange={type} maxLength={MAX_INPUT}
            placeholder="<> {} /\ *+" autoComplete="off" spellCheck={false} aria-label={t('terminal.placeholder')} />
        </form>
      </div>

      {/* Marcos: el abierto lleva un punto de luz que recorre su borde. */}
      <AnimatePresence>
        {tour && spots.map((s) => (
          <motion.svg key={`frame-${s.id}`} className={`mandala-tour__frame ${tip === s.id ? 'is-on' : ''}`}
            style={{ left: s.left, top: s.top }} width={s.w} height={s.h} aria-hidden="true"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.25 }}>
            <rect className="mandala-tour__edge" x="0.5" y="0.5" width={s.w - 1} height={s.h - 1} rx="7" />
            {tip === s.id && (
              <rect className="mandala-tour__spark" x="0.5" y="0.5" width={s.w - 1} height={s.h - 1} rx="7" pathLength="100" />
            )}
          </motion.svg>
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {tour && spots.map((s, i) => {
          const away = { x: s.dx, y: s.dy, scale: 0.3, opacity: 0 };
          return (
            <motion.button key={s.id} type="button" className="mandala-tour__badge"
              style={{ left: s.x, top: s.y }} aria-expanded={tip === s.id}
              aria-label={`${t('terminal.help')}: ${t(`terminal.parts.${s.id}.title`)}`}
              initial={away} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }} exit={away}
              transition={{ ...fly, delay: reduced ? 0 : i * 0.04 }}
              onClick={() => setTip(tip === s.id ? null : s.id)}>?</motion.button>
          );
        })}
      </AnimatePresence>

      <AnimatePresence>
        {tour && spot && (
          <motion.div key={spot.id} className="mandala-tour__tip" role="tooltip" style={spot.tipPos}
            initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
            transition={{ duration: reduced ? 0 : 0.18 }}>
            <strong>{t(`terminal.parts.${spot.id}.title`)}</strong>
            <p>{t(`terminal.parts.${spot.id}.text`)}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </>
  );
}
