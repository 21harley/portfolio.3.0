import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { reveal } from './reveal.js';
import { useModalLock } from './useModalLock.js';

const CV_FILES = { es: 'CV_John_Llanes_spanish.pdf', en: 'CV_John_Llanes_english.pdf' };
// Pantalla de carga mínima al abrir, para que el PDF no aparezca de golpe.
const CV_MIN_LOADING_MS = 2000;

function CvModal({ initialLang, onClose }) {
  const { t } = useTranslation();
  const [lang, setLang] = useState(initialLang);
  const [loaded, setLoaded] = useState({});
  const [minDone, setMinDone] = useState(false);
  const file = `/cv/${CV_FILES[lang]}`;
  useModalLock(onClose);

  useEffect(() => {
    const id = setTimeout(() => setMinDone(true), CV_MIN_LOADING_MS);
    return () => clearTimeout(id);
  }, []);
  // Solo se ve la carga al abrir, o si se cambia a un CV que aún no terminó de cargar.
  const loading = !minDone || !loaded[lang];

  return createPortal(
    <div className="game-modal-overlay active" role="dialog" aria-modal="true" aria-label="CV"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="game-modal-content project-modal">
        <div className="game-modal-header">
          <span className="game-modal-title"><i className="fa-solid fa-file-lines" /> CV</span>
          <div className="game-modal-header-actions">
            <div className="project-modal__tabs" role="tablist">
              {Object.keys(CV_FILES).map((l) => (
                <button key={l} role="tab" aria-selected={lang === l}
                  className={`minigame-btn frame-action-btn ${lang === l ? 'active-minigame-btn' : ''}`}
                  onClick={() => setLang(l)}>
                  {t(`about.cvLang.${l}`)}
                </button>
              ))}
            </div>
            <a href={file} target="_blank" rel="noopener noreferrer" className="minigame-btn frame-action-btn"
              aria-label={t('briefcase.newTab')} title={t('briefcase.newTab')}>
              <i className="fa-solid fa-arrow-up-right-from-square" />
            </a>
            <a href={file} download={CV_FILES[lang]} className="minigame-btn frame-action-btn"
              aria-label={t('about.cv')} title={t('about.cv')}>
              <i className="fa-solid fa-download" />
            </a>
            <button className="minigame-btn close-frame-btn" onClick={onClose} aria-label={t('briefcase.close')}>
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        </div>
        <div className="game-modal-body project-modal__body cv-frame">
          {/* Los dos CV quedan montados: al cambiar, el elegido entra deslizándose desde la derecha. */}
          {Object.entries(CV_FILES).map(([l, name]) => (
            <iframe key={l} src={`/cv/${name}`} title={`CV ${t(`about.cvLang.${l}`)}`}
              className={`mr-do-inline-iframe cv-slide ${l === lang ? 'is-active' : ''}`}
              aria-hidden={l !== lang} tabIndex={l === lang ? 0 : -1}
              onLoad={() => setLoaded((s) => ({ ...s, [l]: true }))} />
          ))}
          <div className={`cv-loader ${loading ? 'is-visible' : ''}`} role="status" aria-hidden={!loading}>
            <span className="cv-loader__spinner" aria-hidden="true" />
            <p>{t('about.cvLoading')}</p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function About() {
  const { t, i18n } = useTranslation();
  const [viewing, setViewing] = useState(false);
  const close = useCallback(() => setViewing(false), []);
  const lang = i18n.language.startsWith('es') ? 'es' : 'en';
  const cv = CV_FILES[lang];

  return (
    <motion.section id="about-me" className="container container-about-me" {...reveal}>
      <h2>{t('nav.about')}</h2>
      <div className="container-img-about-me">
        {/* Se muestra a 230 px en PC y 150 px en móvil: el navegador elige el WebP justo para
            su pantalla y densidad (p. ej. 320 px en un móvil 2x). JPG solo si no hay WebP. */}
        <picture>
          <source type="image/webp" sizes="(max-width: 660px) 150px, 230px"
            srcSet="/img/harley-160.webp 160w, /img/harley-240.webp 240w, /img/harley-320.webp 320w, /img/harley-480.webp 480w" />
          <img src="/img/harley-avatar.jpg" alt={t('about.photoAlt')} className="img-about-me"
            width="230" height="230" loading="lazy" decoding="async" />
        </picture>
      </div>
      <p className="container-about-me__p">{t('about.text')}</p>
      <div className="cv-actions">
        <button type="button" className="link-cv-download" onClick={() => setViewing(true)}>
          <i className="fa-solid fa-eye" aria-hidden="true" /> {t('about.cvView')}
        </button>
        <a href={`/cv/${cv}`} download={cv} className="link-cv-download">
          <i className="fa-solid fa-download" aria-hidden="true" /> {t('about.cv')}
        </a>
      </div>
      {viewing && <CvModal initialLang={lang} onClose={close} />}
    </motion.section>
  );
}
