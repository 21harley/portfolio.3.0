import { lazy, Suspense, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import Header from './components/Header.jsx';
import Home from './components/Home.jsx';
import About from './components/About.jsx';
import Briefcase from './components/Briefcase.jsx';
import Minigame from './components/Minigame.jsx';
import Contact from './components/Contact.jsx';
import { DEFAULT_PATTERNS, INITIAL_ORIENTATION, isAllowed, parseOrientation } from './data/mandala.js';

// three.js va en un chunk aparte: no bloquea la primera carga.
const Mandala3D = lazy(() => import('./components/Mandala3D.jsx'));
const SolarArt = lazy(() => import('./components/SolarArt.jsx'));

// Patrones guardados desde la terminal; si no son válidos se usan los de por defecto.
function savedPatterns() {
  try {
    const p = JSON.parse(localStorage.getItem('mandala'));
    if (Array.isArray(p) && p.length === 3 && p.every((s) => typeof s === 'string' && s.trim() && isAllowed(s))) return p;
  } catch { /* valor corrupto */ }
  return DEFAULT_PATTERNS;
}

function savedOrientation() {
  const raw = localStorage.getItem('mandala-orientation');
  if (raw === null) return INITIAL_ORIENTATION; // primera visita
  try {
    return parseOrientation(JSON.parse(raw));
  } catch {
    return parseOrientation(null); // valor corrupto
  }
}

const VARS = ['cero', 'one', 'two', 'three', 'four', 'five'];
const THEMES = {
  dark: ['#0f1014', '#1b1d25', '#444856', '#dfe3ff', '#929ab1', '#2c303a'],
  light: ['#ffffff', '#f6f8fa', '#f6f8fa', '#000000', '#586069', '#d0d7de'],
};

export default function App() {
  const reduced = useReducedMotion();
  // Sin elección guardada se sigue el tema del sistema (y sus cambios en vivo).
  const [saved, setSaved] = useState(() => localStorage.getItem('theme'));
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const dark = saved ? saved === 'dark' : systemDark;
  const [patterns, setPatterns] = useState(savedPatterns);
  const changePatterns = (next) => {
    localStorage.setItem('mandala', JSON.stringify(next));
    setPatterns(next);
  };
  // Anillo elegido en la terminal: 'all' o 0..2. El elegido se pinta de verde Matrix.
  const [ring, setRing] = useState('all');
  const [orientation, setOrientation] = useState(savedOrientation);
  // Con el sistema solar del pie a la vista, la mandala grande se desvanece (CSS) y se pausa.
  const [solarInView, setSolarInView] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle('solar-in-view', solarInView);
  }, [solarInView]);
  const changeOrientation = (next) => {
    localStorage.setItem('mandala-orientation', JSON.stringify(next));
    setOrientation(next);
  };

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const colors = THEMES[dark ? 'dark' : 'light'];
    VARS.forEach((v, i) => root.style.setProperty(`--color-background-${v}`, colors[i]));
    root.style.colorScheme = dark ? 'dark' : 'light'; // scrollbar, select y controles nativos
  }, [dark]);

  const toggleTheme = () => {
    const next = dark ? 'light' : 'dark';
    localStorage.setItem('theme', next);
    setSaved(next);
  };

  return (
    <>
      <Suspense fallback={null}>
        <Mandala3D color={dark ? '#dfe3ff' : '#000000'} peak={dark ? '#ffffff' : '#000000'} vivid={!dark} still={reduced} patterns={patterns} orientation={orientation} paused={solarInView}
          focus={ring} focusColor={dark ? '#00ff41' : '#008f11'} />
      </Suspense>
      <Header dark={dark} onToggleTheme={toggleTheme} />
      <main>
        <article>
          <Home patterns={patterns} onPatternsChange={changePatterns}
            orientation={orientation} onOrientationChange={changeOrientation}
            ring={ring} onRingChange={setRing} />
          <About />
          <Briefcase />
          <Minigame />
        </article>
      </main>
      <Contact>
        {/* Arte del pie: sistema solar de caracteres; la terminal no lo controla. */}
        <Suspense fallback={<div className="solar-art" />}>
          <SolarArt color={dark ? '#dfe3ff' : '#000000'} peak={dark ? '#ffffff' : '#000000'} vivid={!dark} still={reduced} onView={setSolarInView} />
        </Suspense>
      </Contact>
    </>
  );
}
