import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { FILTERS, PROJECTS, TECH_NAMES, repoPath } from '../data/projects.js';
import { reveal } from './reveal.js';
import { useModalLock } from './useModalLock.js';
import { useIsDesktop } from './useIsDesktop.js';

// GitHub no se deja incrustar en iframe: pedimos el README ya renderizado a la API.
// ponytail: API sin token = 60 peticiones/hora por IP; solo se pide al abrir el modal.
async function fetchReadme(repo) {
  const path = repoPath(repo);
  const res = await fetch(`https://api.github.com/repos/${path}/readme`, {
    headers: { Accept: 'application/vnd.github.html' },
  });
  if (!res.ok) throw new Error(res.status);
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  doc.querySelectorAll('script, style, iframe').forEach((el) => el.remove());
  // Las rutas relativas del README apuntan al repo, no a esta página.
  doc.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src');
    if (!/^(https?:|data:)/.test(src)) img.src = `https://raw.githubusercontent.com/${path}/HEAD/${src.replace(/^\.?\//, '')}`;
  });
  doc.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href.startsWith('#')) return;
    if (!/^(https?:|mailto:)/.test(href)) a.href = `https://github.com/${path}/blob/HEAD/${href.replace(/^\.?\//, '')}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
  return doc.body.innerHTML;
}

function Readme({ repo }) {
  const { t } = useTranslation();
  const [state, setState] = useState({ html: null, error: false });

  useEffect(() => {
    let alive = true;
    fetchReadme(repo)
      .then((html) => alive && setState({ html, error: false }))
      .catch(() => alive && setState({ html: null, error: true }));
    return () => { alive = false; };
  }, [repo]);

  if (state.error) {
    return (
      <div className="project-readme project-readme--empty">
        <p>{t('briefcase.readmeError')}</p>
        <a className="minigame-btn" href={repo} target="_blank" rel="noopener noreferrer">
          <i className="fa-brands fa-github" /> {t('briefcase.repository')}
        </a>
      </div>
    );
  }
  if (!state.html) return <div className="project-readme project-readme--empty"><p>{t('briefcase.loading')}</p></div>;
  return <article className="project-readme" dangerouslySetInnerHTML={{ __html: state.html }} />;
}

function ProjectModal({ project, onClose }) {
  const { t } = useTranslation();
  const [view, setView] = useState(project.page ? 'app' : 'readme');
  const title = t(`projects.${project.key}.title`);

  useModalLock(onClose);

  return createPortal(
    <div className="game-modal-overlay active" role="dialog" aria-modal="true" aria-label={title}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="game-modal-content project-modal">
        <div className="game-modal-header">
          <span className="game-modal-title">{title}</span>
          <div className="game-modal-header-actions">
            {project.page && project.readme !== false && (
              <div className="project-modal__tabs" role="tablist">
                <button role="tab" aria-selected={view === 'app'} className={`minigame-btn frame-action-btn ${view === 'app' ? 'active-minigame-btn' : ''}`} onClick={() => setView('app')}>
                  <i className="fa-solid fa-play" /> {t('briefcase.app')}
                </button>
                <button role="tab" aria-selected={view === 'readme'} className={`minigame-btn frame-action-btn ${view === 'readme' ? 'active-minigame-btn' : ''}`} onClick={() => setView('readme')}>
                  <i className="fa-brands fa-readme" /> README
                </button>
              </div>
            )}
            <a href={project.page || project.repo} target="_blank" rel="noopener noreferrer" className="minigame-btn frame-action-btn" aria-label={t('briefcase.newTab')} title={t('briefcase.newTab')}>
              <i className="fa-solid fa-arrow-up-right-from-square" />
            </a>
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className="minigame-btn frame-action-btn">
              <i className="fa-brands fa-github" /> Repo
            </a>
            <button className="minigame-btn close-frame-btn" onClick={onClose} aria-label={t('briefcase.close')}>
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        </div>
        <div className="game-modal-body project-modal__body">
          {view === 'app'
            ? <iframe src={project.page} className="mr-do-inline-iframe" title={title} />
            : <Readme repo={project.repo} />}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Preview({ project, title }) {
  const [imgFailed, setImgFailed] = useState(false);
  // En teléfono/tablet no se cargan las apps en vivo (una web completa por card es muy pesado):
  // se muestra la imagen del repo y la app se abre desde el modal.
  const live = useIsDesktop() && project.page;
  return (
    <div className="card-proyect__preview" aria-hidden="true">
      {live ? (
        <iframe src={project.page} title={title} loading="lazy" tabIndex={-1} />
      ) : imgFailed ? (
        <div className="card-proyect__placeholder">
          <i className={project.icons[0]} />
          <span>{repoPath(project.repo)}</span>
        </div>
      ) : (
        <img src={`https://opengraph.githubassets.com/1/${repoPath(project.repo)}`} alt="" loading="lazy" onError={() => setImgFailed(true)} />
      )}
      {project.page && <span className="card-proyect__live"><i className="fa-solid fa-circle" /> Live</span>}
    </div>
  );
}

// Tecnologías como una baraja abierta en abanico: al pasar el ratón se separan
// y la carta señalada sube y muestra su nombre.
function TechDeck({ icons }) {
  return (
    <ul className="tech-deck" style={{ '--n': icons.length }}>
      {icons.map((icon, i) => (
        // El li es la zona fija del ratón; solo la cara sube, así el hover no parpadea.
        <li key={icon} className="tech-card" style={{ '--i': i }}>
          <span className="tech-card__face"><i className={icon} aria-hidden="true" /></span>
          <span className="tech-card__name">{TECH_NAMES[icon]}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Briefcase() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('All-items');
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);
  const visible = filter === 'All-items' ? PROJECTS : PROJECTS.filter((p) => p.filter === filter);

  return (
    <motion.section id="Briefcase" className="container container-briefcase" {...reveal}>
      <h2>{t('nav.briefcase')}</h2>
      <div className="container-filter-proyects">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`button-filter ${f === filter ? 'active-button-filter' : ''}`}
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
          >
            {t(`briefcase.filters.${f}`)}
          </button>
        ))}
      </div>
      <motion.div layout className="container-proyects">
        <AnimatePresence mode="popLayout">
          {visible.map((p) => {
            const title = t(`projects.${p.key}.title`);
            // Sin app ni README no hay nada que mostrar en el modal: la card va directo al repo.
            const viewable = p.page || p.readme !== false;
            const Card = viewable ? motion.button : motion.a;
            const cardProps = viewable
              ? { type: 'button', onClick: () => setOpen(p) }
              : { href: p.repo, target: '_blank', rel: 'noopener noreferrer' };
            return (
              <Card
                key={p.key}
                {...cardProps}
                layout
                className="card-proyect"
                aria-label={`${t(viewable ? 'briefcase.open' : 'briefcase.repository')}: ${title}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.25 }}
              >
                <Preview project={p} title={title} />
                <div className="card-proyect__body">
                  {p.filter && <span className="card-proyect__tag">{t(`briefcase.filters.${p.filter}`)}</span>}
                  <h3>{title}</h3>
                  <p>{t(`projects.${p.key}.desc`)}</p>
                </div>
                <div className="card-proyect__footer">
                  <TechDeck icons={p.icons} />
                  <span className="card-proyect__cta">
                    {viewable
                      ? <><span className="card-proyect__cta-text">{t('briefcase.open')} </span><i className="fa-solid fa-expand" aria-hidden="true" /></>
                      : <><i className="fa-brands fa-github" aria-hidden="true" /><span className="card-proyect__cta-text"> {t('briefcase.repository')}</span></>}
                  </span>
                </div>
              </Card>
            );
          })}
        </AnimatePresence>
      </motion.div>
      {open && <ProjectModal project={open} onClose={close} />}
    </motion.section>
  );
}
