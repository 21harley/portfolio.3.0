import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, Color, SRGBColorSpace } from 'three';
import { BURST_S, Ring } from './Mandala3D.jsx';
import { combine, pickChar, remember } from '../data/solar.js';

// Arte del pie: un sistema solar hecho con mini mandalas de caracteres que giran. No reacciona
// al ratón (eso es solo de la mandala grande) ni a la terminal: patrones y orientación son fijos.
// Solo se deshace en partículas y 0/1 cuando un cometa o meteorito choca.
// Cámara ortográfica: 1 unidad = 1 px, así los radios se escriben directamente en px.
const TILT = 1.05;  // inclinación del plano orbital (rad): las órbitas se ven como elipses
const COS_TILT = Math.cos(TILT);
// gm: fuerza de gravedad sobre cometas y asteroides (px³/s²); hace que curven al pasar cerca.
// El sol manda; de los planetas, los gigantes gaseosos desvían de forma visible (Júpiter el que
// más) y los rocosos casi nada.
const SUN_GM = 1.2e6;
const ROCKY_GM = 6e4;
const SUN = [
  { r: 8, chars: '@@@', spin: 0.6, color: '#ffd23f' },
  { r: 22, chars: '*****', spin: -0.4, color: '#ffb02e' },
  { r: 36, chars: '+++++++', spin: 0.25, color: '#ff7a1a' },
];
// orbit: radio de la órbita (px); speed: rad/s; a: ángulo inicial; rings: la mini mandala con
// los colores de cada planeta. flat inclina un anillo (Saturno, Urano). rocky: planeta rocoso
// (los asteroides solo cambian a estos; los cometas cambian a todos).
// Cadenas de largo impar: Ring repite el patrón a 180° y así no se pisan los caracteres.
const PLANETS = [
  { orbit: 70, speed: 0.6, a: 0.4, rocky: true, rings: [{ r: 5, chars: '###', spin: 0.9, color: '#a8a29e' }] },
  { orbit: 105, speed: 0.45, a: 5.1, rocky: true, rings: [{ r: 7, chars: '***', spin: -0.7, color: '#e8cfa0' }] },
  { orbit: 145, speed: 0.34, a: 2.6, rocky: true, rings: [{ r: 7, chars: 'ooo', spin: 0.7, color: '#3b82f6' }, { r: 15, chars: ':::::', spin: -0.5, color: '#4ade80' }] },
  { orbit: 185, speed: 0.27, a: 4.4, rocky: true, rings: [{ r: 6, chars: '%%%', spin: -0.6, color: '#e2553a' }, { r: 12, chars: '.....', spin: 0.8, color: '#f0a07a' }] },
  { orbit: 245, speed: 0.18, a: 1.0, gm: 7e5, rings: [{ r: 12, chars: '###', spin: 0.4, color: '#d8a36b' }, { r: 22, chars: '=======', spin: -0.3, color: '#b07a4f' }] },
  { orbit: 310, speed: 0.13, a: 3.2, gm: 4.5e5, rings: [{ r: 10, chars: '@@@', spin: 0.5, color: '#e9c98b' }, { r: 24, chars: '-------', spin: 0.3, flat: 1.2, color: '#c8a96b' }] },
  { orbit: 370, speed: 0.1, a: 5.8, gm: 2.5e5, rings: [{ r: 8, chars: 'ooo', spin: 0.6, color: '#9ad8e0' }, { r: 16, chars: '|||||', spin: 0.2, flat: 0.3, color: '#7fc4cf' }] },
  { orbit: 430, speed: 0.08, a: 2.0, gm: 2.5e5, rings: [{ r: 8, chars: '***', spin: 1, color: '#4f6fe8' }] },
];
const OUTER = 430;   // órbita exterior: más allá, el objeto está fuera del sistema
const BOUND = 560;   // px desde el sol (en el plano): fuera de aquí el objeto reaparece
// Al chocar, el planeta se rehace combinando su carácter con el del objeto: un carácter por
// anillo y como mucho dos por planeta (ver combine en data/solar.js).
const REDESIGN_AT = BURST_S * 0.92; // casi al final: antes cortaría la explosión (Ring se reinicia)

// Cometa: mandala comprimida que deja estela. Asteroide (meteor): roca sin estela. Estos son sus
// diseños de partida; en cada viaje cada anillo toma otro carácter al azar.
const KINDS = {
  comet: { scale: 0.5, tail: true, speed: [80, 140], rings: [
    { r: 4, chars: '{{{', spin: 2 },
    { r: 8, chars: '+++++', spin: -1.6 },
    { r: 12, chars: '///////', spin: 1.2 },
  ] },
  meteor: { scale: 0.45, tail: false, speed: [120, 190], rings: [
    { r: 4, chars: '%%%', spin: 1.5, color: '#9c8f84' },
    { r: 8, chars: '#####', spin: -1, color: '#7d7168' },
  ] },
};
// El usuario elige cuántos astros entran (1..MAX_ROCKS); de cada 5, 3 son cometas y 2 asteroides.
const MAX_ROCKS = 24;
const DEFAULT_ROCKS = 5;
const ROCKS = Array.from({ length: MAX_ROCKS }, (_, i) => (i % 5 < 3 ? 'comet' : 'meteor'));
const respawn = () => 1 + Math.random() * 3; // s de espera antes de volver a entrar
const MAX_SPEED = 220; // px/s: la gravedad no lo acelera sin límite
const TAIL = 14;       // puntos de la estela
const TAIL_DT = 0.05;

// Cámara: fija (vista actual), sigue a un cometa o a un planeta. Valor = zoom.
const ZOOM = { fixed: 1, comets: 2.4, planet: 2.8 };
const STARS = 160;

const outer = (rings) => Math.max(...rings.map((r) => r.r));
const dots = (radius) => '.'.repeat(Math.round((radius * Math.PI) / 22) | 1);
const hitRefs = (rings) => rings.map(() => ({ current: false }));
const rand = ([a, b]) => a + Math.random() * (b - a);

// Una mini mandala: varios anillos concéntricos.
function Body({ rings, hits, ring }) {
  return rings.map((r, i) => (
    <group key={i} rotation={[r.flat || 0, 0, 0]}>
      <Ring {...ring} color={r.color || ring.color} chars={r.chars} radiusPx={r.r} cfg={{ tilt: [0, 0], spin: r.spin }} hit={hits?.[i]} fade={false} />
    </group>
  ));
}

// Destello de 4 puntas para los brillos de estrellas lejanas.
function sparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 10);
  g.addColorStop(0, '#fff');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(32, 0); ctx.lineTo(34, 30); ctx.lineTo(64, 32); ctx.lineTo(34, 34);
  ctx.lineTo(32, 64); ctx.lineTo(30, 34); ctx.lineTo(0, 32); ctx.lineTo(30, 30);
  ctx.fill();
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Fondo: puntos con alfa propio. alpha(t, faseA, faseB) decide cómo brilla cada uno.
function Sky({ count, size, color, map, alpha, time }) {
  const { size: view } = useThree();
  const ref = useRef();
  const data = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const rgba = new Float32Array(count * 4);
    const phase = Float32Array.from({ length: count * 2 }, () => Math.random() * 100);
    const rgb = new Color(color);
    for (let i = 0; i < count; i++) {
      pos.set([(Math.random() - 0.5) * view.width, (Math.random() - 0.5) * view.height, -900], i * 3);
      rgba.set([rgb.r, rgb.g, rgb.b, 0], i * 4);
    }
    return { pos, rgba, phase };
  }, [count, color, view.width, view.height]);

  useFrame(() => {
    const { rgba, phase } = data;
    for (let i = 0; i < count; i++) rgba[i * 4 + 3] = alpha(time.current, phase[i * 2], phase[i * 2 + 1]);
    ref.current.geometry.attributes.color.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry key={`${view.width}-${view.height}-${color}`}>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.rgba, 4]} />
      </bufferGeometry>
      <pointsMaterial vertexColors size={size} map={map} sizeAttenuation={false} transparent depthWrite={false} />
    </points>
  );
}

// Estrellas que respiran y, de vez en cuando, dan un destello corto.
const twinkle = (t, a, b) => 0.15 + 0.15 * Math.sin(t * 1.3 + a) + 0.85 * Math.max(0, Math.sin(t * 0.7 + b)) ** 40;
// Brillo de estrella lejana: un destello en cruz, raro y breve.
const glint = (t, a, b) => Math.max(0, Math.sin(t * (0.25 + (a % 1) * 0.3) + b)) ** 60;
// Nova: una estrella que se enciende despacio durante varios segundos y se apaga.
const nova = (t, a, b) => 0.9 * Math.max(0, Math.sin(t * (0.06 + (a % 1) * 0.05) + b)) ** 12;

// onStats: avisa (solo cuando cambia) cuántos cometas y asteroides han entrado y cuántos hay dentro.
// amount: cuántos astros entran (solo se crean y dibujan esos).
function System({ color, peak, vivid, still, pointer, camera, onStats, amount }) {
  const { size } = useThree();
  // Órbitas más cortas si no caben a lo ancho (teléfonos) o a lo alto (la exterior mide ~430 px de alto).
  const s = Math.min(1, Math.max(0.35, Math.min(size.width / 1000, size.height / 500)));
  const ring = { color, peak, vivid, still, pointer };
  const view = useRef();
  const planetRefs = useRef([]);
  const rockRefs = useRef([]);
  const tailRefs = useRef([]);
  const time = useRef(0);
  const follow = useRef(-1); // cometa que sigue la cámara
  const entered = useRef({ comet: 0, meteor: 0 });
  const spark = useMemo(sparkTexture, []);
  useEffect(() => () => spark.dispose(), [spark]);
  const planetHits = useMemo(() => PLANETS.map((p) => hitRefs(p.rings)), []);
  // Caracteres actuales de cada anillo de cada planeta (cambian al explotar).
  const [designs, setDesigns] = useState(() => PLANETS.map((p) => p.rings.map((r) => r.chars)));
  const redesign = useRef(PLANETS.map(() => 0)); // cuenta atrás hasta cambiar el diseño
  const recent = useRef(PLANETS.map((p) => [p.rings[0].chars[0]])); // 2 últimos al azar por planeta
  const impact = useRef(PLANETS.map(() => null)); // carácter del objeto que chocó con cada planeta
  const rocks = useMemo(() => ROCKS.map((kind, i) => ({
    kind, ...KINDS[kind], x: 0, y: 0, vx: 0, vy: 0, wait: 0.5 + (i % 5) * 1.5, boom: 0, tick: 0,
    hits: hitRefs(KINDS[kind].rings), trail: new Float32Array(TAIL * 3),
    recent: KINDS[kind].rings.map((r) => [r.chars[0]]),
  })), []);
  const [rockDesigns, setRockDesigns] = useState(() => ROCKS.map((kind) => KINDS[kind].rings.map((r) => r.chars)));

  // Sale del sistema o terminó de estallar: espera y vuelve con otro diseño (sin repetir sus 2 últimos).
  const retire = (c, i) => {
    c.wait = respawn();
    const next = rockDesigns[i].map((chars, j) => {
      const ch = pickChar(c.recent[j]);
      c.recent[j] = remember(c.recent[j], ch);
      return ch.repeat(chars.length);
    });
    setRockDesigns((d) => d.map((rings, j) => (j === i ? next : rings)));
  };

  useFrame((_, rawDt) => {
    const dt = still ? 0 : Math.min(rawDt, 0.05);
    time.current += dt;

    redesign.current.forEach((left, i) => {
      if (left <= 0) return;
      redesign.current[i] = left - dt;
      if (redesign.current[i] > 0) return;
      // Se elige fuera del setState (que puede llamarse dos veces) para no tocar el historial de más.
      const { chars, fresh } = combine(designs[i].length, designs[i][0][0], impact.current[i], recent.current[i]);
      recent.current[i] = remember(recent.current[i], fresh);
      const next = designs[i].map((ring, j) => chars[j].repeat(ring.length));
      setDesigns((d) => d.map((rings, j) => (j === i ? next : rings)));
    });

    // Posición de cada planeta en el plano (px).
    const bodies = PLANETS.map((p, i) => {
      const a = p.a + time.current * p.speed;
      const x = Math.cos(a) * p.orbit * s, y = Math.sin(a) * p.orbit * s;
      planetRefs.current[i].position.set(x, y, 0);
      return { x, y, r: outer(p.rings), gm: p.gm || ROCKY_GM, i };
    });
    bodies.push({ x: 0, y: 0, r: outer(SUN), gm: SUN_GM }); // el sol también los detiene

    rocks.forEach((c, i) => {
      // Fuera del cupo elegido: no existe; si vuelve al cupo entra de nuevo desde el borde.
      if (i >= amount) { c.wait = Math.max(c.wait, 0.5); c.boom = 0; return; }
      const g = rockRefs.current[i];
      const tail = tailRefs.current[i];
      if (still) { g.visible = false; if (tail) tail.visible = false; return; }
      if (c.wait > 0) {
        c.wait -= dt;
        g.visible = false;
        if (tail) tail.visible = false;
        if (c.wait > 0) return;
        // Entra desde el borde rumbo a un punto cercano al sol.
        const a = Math.random() * Math.PI * 2;
        const tx = (Math.random() - 0.5) * 300, ty = (Math.random() - 0.5) * 300;
        c.x = Math.cos(a) * BOUND * s;
        c.y = Math.sin(a) * BOUND * s;
        const len = Math.hypot(tx - c.x, ty - c.y);
        const speed = rand(c.speed) * s;
        c.counted = false; // cada viaje cuenta una sola entrada
        c.vx = ((tx - c.x) / len) * speed;
        c.vy = ((ty - c.y) / len) * speed;
        for (let j = 0; j < TAIL; j++) c.trail.set([c.x, c.y, 0], j * 3);
      }
      if (c.boom > 0) {
        // Chocó: se queda en su sitio mientras sus caracteres son partículas y 0/1.
        c.boom -= dt;
        if (tail) tail.visible = false;
        if (c.boom <= 0) retire(c, i);
        return;
      }
      // Gravedad: cada cuerpo lo atrae (a = GM/d², suavizada para que no se dispare al rozarlo).
      // GM escala con s³ para que la curva sea la misma en pantallas pequeñas.
      for (const b of bodies) {
        const dx = b.x - c.x, dy = b.y - c.y;
        const d2 = dx * dx + dy * dy + 400;
        const f = (b.gm * s ** 3 * dt) / (d2 * Math.sqrt(d2));
        c.vx += dx * f;
        c.vy += dy * f;
      }
      const v = Math.hypot(c.vx, c.vy), max = MAX_SPEED * s;
      if (v > max) { c.vx *= max / v; c.vy *= max / v; }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      g.visible = true;
      g.position.set(c.x, c.y, 0);
      if (tail) {
        tail.visible = true;
        c.tick += dt;
        if (c.tick >= TAIL_DT) {
          c.tick = 0;
          c.trail.copyWithin(3, 0, (TAIL - 1) * 3);
          c.trail.set([c.x, c.y, 0], 0);
          tail.geometry.attributes.position.needsUpdate = true;
        }
      }
      if (Math.hypot(c.x, c.y) > BOUND * s + 20) { retire(c, i); return; }
      const hit = bodies.find((b) => Math.hypot(b.x - c.x, b.y - c.y) < b.r + 12 * c.scale);
      if (!hit) return;
      c.boom = BURST_S;
      c.hits.forEach((h) => { h.current = true; });
      if (hit.i === undefined) return; // el sol no cambia
      if (c.kind === 'meteor' && !PLANETS[hit.i].rocky) return; // el gigante gaseoso lo absorbe sin cambiar
      planetHits[hit.i].forEach((h) => { h.current = true; });
      if (redesign.current[hit.i] <= 0) {
        redesign.current[hit.i] = REDESIGN_AT;
        impact.current[hit.i] = rockDesigns[i][0][0]; // carácter del anillo interior del objeto
      }
    });

    // Entra al sistema al cruzar la última órbita; sigue dentro mientras vuela por él o estalla.
    let changed = false;
    rocks.forEach((c, i) => {
      const now = i < amount && c.wait <= 0 && (c.boom > 0 || Math.hypot(c.x, c.y) < (OUTER + 40) * s);
      if (now && !c.counted) { c.counted = true; entered.current[c.kind] += 1; changed = true; }
      if (now !== !!c.inside) { c.inside = now; changed = true; }
    });
    if (changed) onStats?.({ ...entered.current, inside: rocks.filter((c) => c.inside).length });

    // Cámara: en vez de mover la cámara se mueve y escala el sistema (el cielo queda quieto detrás).
    let target = { x: 0, y: 0, zoom: ZOOM.fixed };
    if (camera.mode === 'planet') {
      const b = bodies[camera.planet];
      target = { x: b.x, y: b.y, zoom: ZOOM.planet };
    } else if (camera.mode === 'comets') {
      // Sigue a un cometa (los meteoritos no dejan estela y no se siguen), también mientras choca.
      // Si sale del sistema (más allá de la última órbita y alejándose), pasa a otro que esté dentro.
      const inside = (c, i) => i < amount && c.kind === 'comet' && c.wait <= 0
        && (Math.hypot(c.x, c.y) < (OUTER + 40) * s || c.x * c.vx + c.y * c.vy < 0);
      if (!rocks[follow.current] || !inside(rocks[follow.current], follow.current)) follow.current = rocks.findIndex(inside);
      const c = rocks[follow.current];
      if (c) target = { x: c.x, y: c.y, zoom: ZOOM.comets };
    }
    const g = view.current;
    const k = still ? 1 : 1 - Math.exp(-rawDt * 3);
    g.scale.setScalar(g.scale.x + (target.zoom - g.scale.x) * k);
    // Punto del plano (x, y) en pantalla: (x, y·cos(TILT)) por la inclinación.
    g.position.x += (-target.x * target.zoom - g.position.x) * k;
    g.position.y += (-target.y * COS_TILT * target.zoom - g.position.y) * k;
  });

  return (
    <>
      <Sky count={STARS} size={2} color={color} alpha={twinkle} time={time} />
      <Sky count={6} size={14} color={color} map={spark} alpha={glint} time={time} />
      <Sky count={3} size={9} color={color} map={spark} alpha={nova} time={time} />
      <group ref={view}>
        <group rotation={[-TILT, 0, 0]}>
          {PLANETS.map((p, i) => (
            <Ring key={`orbit-${i}`} {...ring} chars={dots(p.orbit * s)} radiusPx={p.orbit * s} opacity={0.3}
              cfg={{ tilt: [0, 0], spin: 0.01 }} fade={false} />
          ))}
          <group rotation={[TILT, 0, 0]}><Body rings={SUN} ring={{ ...ring, opacity: 0.9 }} /></group>
          {PLANETS.map((p, i) => (
            <group key={i} ref={(g) => { planetRefs.current[i] = g; }}>
              <group rotation={[TILT, 0, 0]}>
                <Body rings={p.rings.map((r, j) => ({ ...r, chars: designs[i][j] }))} hits={planetHits[i]} ring={{ ...ring, opacity: 0.8 }} />
              </group>
            </group>
          ))}
          {rocks.slice(0, amount).map((c, i) => (
            <group key={`rock-${i}`}>
              {c.tail && (
                <points ref={(p) => { tailRefs.current[i] = p; }} frustumCulled={false} visible={false}>
                  <bufferGeometry>
                    <bufferAttribute attach="attributes-position" args={[c.trail, 3]} />
                  </bufferGeometry>
                  <pointsMaterial color={color} size={1.5} sizeAttenuation={false} transparent opacity={0.5} depthWrite={false} />
                </points>
              )}
              <group ref={(g) => { rockRefs.current[i] = g; }} visible={false} scale={c.scale}>
                <group rotation={[TILT, 0, 0]}><Body rings={c.rings.map((r, j) => ({ ...r, chars: rockDesigns[i][j] }))} hits={c.hits} ring={{ ...ring, opacity: 0.9 }} /></group>
              </group>
            </group>
          ))}
        </group>
      </group>
    </>
  );
}

// Ring pide un puntero; este nunca está activo, así que el ratón no deshace nada.
const NO_POINTER = { current: { active: false } };
const MODES = ['fixed', 'comets', 'planet'];

// El lienzo es decorativo (oculto a lectores de pantalla y sin eventos de puntero);
// los botones de cámara sí son accesibles.
export default function SolarArt({ onView, ...props }) {
  const { t } = useTranslation();
  const box = useRef(null);
  const [visible, setVisible] = useState(false);
  const [camera, setCamera] = useState({ mode: 'fixed', planet: 2 });
  const [stats, setStats] = useState({ comet: 0, meteor: 0, inside: 0 });
  const [amount, setAmount] = useState(DEFAULT_ROCKS);
  const names = t('solar.planets', { returnObjects: true });

  useEffect(() => {
    const el = box.current;
    // Avisa a App si se ve: así la mandala grande se oculta y deja de renderizar.
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      onView?.(e.isIntersecting);
    });
    io.observe(el);
    // Alto = 75 % de la sección de contacto (cambia con el ancho de pantalla).
    const contact = document.getElementById('Contact');
    const ro = new ResizeObserver(() => { el.style.height = `${Math.round(contact.offsetHeight * 0.75)}px`; });
    if (contact) ro.observe(contact);
    return () => {
      io.disconnect();
      ro.disconnect();
      onView?.(false);
    };
  }, [onView]);

  return (
    <div ref={box} className="solar-art">
      <div className="mandala-terminal__rings solar-art__cam terminal-palette" role="group" aria-label={t('solar.camera')}>
        <span aria-hidden="true">$ {t('solar.camera')}:</span>
        {MODES.map((m) => (
          <button key={m} type="button" aria-pressed={camera.mode === m} className={camera.mode === m ? 'is-active' : ''}
            onClick={() => setCamera((c) => ({ ...c, mode: m }))}>
            {t(`solar.${m}`)}
          </button>
        ))}
        <select value={camera.planet} aria-label={t('solar.which')}
          onChange={(e) => setCamera({ mode: 'planet', planet: Number(e.target.value) })}>
          {names.map((n, i) => <option key={n} value={i}>{n}</option>)}
        </select>
      </div>
      {/* Barra de astros: el usuario elige cuántos entran; al lado, cuántos han entrado y cuántos hay dentro. */}
      <div className="mandala-terminal__rings solar-art__radar terminal-palette">
        <label htmlFor="solar-amount">$ {t('solar.amount')}:</label>
        <input id="solar-amount" type="range" min="1" max={MAX_ROCKS} value={amount}
          onChange={(e) => setAmount(Number(e.target.value))} />
        <output htmlFor="solar-amount" className="solar-art__meter">{String(amount).padStart(2, '0')}</output>
        <span>{t('solar.comets')} {stats.comet} · {t('solar.asteroids')} {stats.meteor} · {t('solar.inside')} {stats.inside}</span>
      </div>
      {/* Fuera de pantalla no se anima (ahorra batería). */}
      <div className="solar-art__canvas" aria-hidden="true">
        <Canvas orthographic camera={{ position: [0, 0, 3000], zoom: 1, far: 10000 }} dpr={[1, 2]} gl={{ alpha: true }}
          frameloop={visible ? 'always' : 'demand'}>
          <System {...props} pointer={NO_POINTER} camera={camera} onStats={setStats} amount={amount} />
        </Canvas>
      </div>
    </div>
  );
}
