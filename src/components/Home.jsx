import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useInView } from 'motion/react';
import { SocialLinks } from './icons.jsx';
import MandalaTerminal from './MandalaTerminal.jsx';
import { useIsDesktop } from './useIsDesktop.js';

function Roles() {
  const { t } = useTranslation();
  const roles = t('home.roles', { returnObjects: true });
  const [current, setCurrent] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref); // fuera de pantalla no rota (ni re-renderiza)

  useEffect(() => {
    if (!inView) return;
    const id = setInterval(() => setCurrent((c) => (c + 1) % roles.length), 2500);
    return () => clearInterval(id);
  }, [roles.length, inView]);

  return (
    <h3 ref={ref} id="title" className="roles">
      {roles.map((role, i) => {
        const on = i === current;
        return (
          <motion.div
            key={role}
            className="role-option"
            animate={{ opacity: on ? 1 : 0.5, scale: on ? 1.05 : 1, x: on ? 5 : 0 }}
            transition={{ duration: 0.3 }}
          >
            <span className={`cursor ${on ? 'blink-cursor' : ''}`} style={{ opacity: on ? 1 : 0 }}>&gt;</span>
            {role}
          </motion.div>
        );
      })}
    </h3>
  );
}

export default function Home({ patterns, onPatternsChange, orientation, onOrientationChange, ring, onRingChange }) {
  const { t } = useTranslation();
  const desktop = useIsDesktop();

  return (
    <section className="container container-home">
      <div className="home-grid">
        <div className="container-social-media"><SocialLinks /></div>
        <div className="container-intro">
          <h1>John Harley <br /> Llanes Escobar</h1>
          <Roles />
          <hr />
          <p>{t('home.intro')}</p>
        </div>
        <div className="scroll-home">{t('home.scroll')}</div>
      </div>
      {/* Sin teclado ni pantalla grande no tiene sentido: solo en PC */}
      {desktop && <MandalaTerminal patterns={patterns} onChange={onPatternsChange}
        orientation={orientation} onOrientationChange={onOrientationChange}
        ring={ring} onRingChange={onRingChange} />}
    </section>
  );
}
