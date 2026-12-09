import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { CloseIcon, MenuIcon, MoonIcon, SunIcon } from './icons.jsx';

const LINKS = [
  ['#up', 'nav.up', 'nav-ul__Logo'],
  ['#about-me', 'nav.about', 'nav-ul__li'],
  ['#Briefcase', 'nav.briefcase', 'nav-ul__li'],
  ['#minigame', 'nav.minigame', 'nav-ul__li'],
  ['#Contact', 'nav.contact', 'nav-ul__li'],
];

function LangSelect({ onChange }) {
  const { t, i18n } = useTranslation();
  return (
    <select
      className="select_langaje"
      aria-label={t('nav.language')}
      value={i18n.resolvedLanguage}
      onChange={(e) => { i18n.changeLanguage(e.target.value); onChange?.(); }}
    >
      <option value="en">english</option>
      <option value="es">español</option>
    </select>
  );
}

// Muestra el tema al que se va a cambiar; el icono rota y se funde al alternar.
function ThemeToggle({ dark, onToggle }) {
  const { t } = useTranslation();
  const label = t(dark ? 'nav.themeLight' : 'nav.themeDark');
  const Icon = dark ? SunIcon : MoonIcon;
  return (
    <button className="theme-toggle" onClick={onToggle} aria-label={label} title={label}>
      <AnimatePresence initial={false}>
        <motion.span
          key={dark ? 'sun' : 'moon'}
          style={{ display: 'grid' }}
          aria-hidden="true"
          initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
          transition={{ duration: 0.25, ease: [0.25, 0.8, 0.25, 1] }}
        >
          <Icon />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export default function Header({ dark, onToggleTheme }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // Salto a sección calculado a mano: las secciones aún no reveladas llevan translateY(40px)
  // (reveal.js) y el salto nativo apuntaba a esa posición falsa; al revelarse subían 40px y
  // quedaban bajo el header. offsetTop ignora transforms. El overflow se libera antes de
  // desplazar para que el cierre del menú no corte el scroll suave.
  const go = (e, href) => {
    e.preventDefault();
    document.documentElement.style.overflow = '';
    setOpen(false);
    history.pushState(null, '', href);
    let y = 0;
    for (let el = document.querySelector(href); el; el = el.offsetParent) y += el.offsetTop;
    const header = document.querySelector('.header').offsetHeight;
    window.scrollTo({ top: href === '#up' ? 0 : y - header, behavior: 'smooth' });
  };

  // Con el menú abierto la página de fondo no debe desplazarse.
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }, [open]);

  return (
    <>
      <header className="header">
        <nav className="nav">
          <ul className="nav-ul">
            {LINKS.map(([href, key, cls]) => (
              <li key={href} className={cls}><a className="nav-ul__a" href={href} onClick={(e) => go(e, href)}>{t(key)}</a></li>
            ))}
            <li className="nav-ul__select"><LangSelect /></li>
            <li className="nav-ul__color"><ThemeToggle dark={dark} onToggle={onToggleTheme} /></li>
            <li className="nav-ul__button">
              <button className="button-menu" onClick={() => setOpen(!open)} aria-label={t('nav.menu')} aria-expanded={open}>
                {open ? <CloseIcon /> : <MenuIcon />}
              </button>
            </li>
          </ul>
        </nav>
      </header>
      {/* Panel a pantalla completa con los enlaces; idioma y tema quedan siempre visibles en la cabecera. */}
      <div className={`menu-movil ${open ? 'is-open' : ''}`} inert={!open}>
        <ul className="nav-ul-movil">
          {LINKS.slice(1).map(([href, key], i) => (
            <li key={href} style={{ '--i': i }}>
              <a className="nav-movil__a" href={href} onClick={(e) => go(e, href)}>{t(key)}</a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
