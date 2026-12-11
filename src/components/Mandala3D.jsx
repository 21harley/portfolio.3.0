import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useIsDesktop } from './useIsDesktop.js';
import { CanvasTexture, Color, DoubleSide, Object3D, SRGBColorSpace, Vector3 } from 'three';

// Eje de inclinación de cada anillo al hacer scroll (rad a scroll máximo) y giro propio (rad/s).
const RINGS = [
  { tilt: [1.1, 0.2], spin: 0.05 },
  { tilt: [-0.3, 1.2], spin: -0.04 },
  { tilt: [0.9, -0.9], spin: 0.03 },
];
const FONT_PX = 16;
const CELL = FONT_PX * 2;   // lado del cuadro de cada glifo (px)
const P = 16;               // partículas por carácter
const HOVER_PX = 40;        // distancia del ratón que dispara el efecto
export const BURST_S = 1.1; // duración total: dispersión + regreso
const HIDDEN_Z = 1e4;       // partículas inactivas: detrás de la cámara
// Fase binaria: alrededor de la máxima dispersión cada partícula crece hasta ser un 0 o un 1
// y vuelve a encogerse en partícula antes de rehacer el carácter (fracciones de BURST_S).
const BIN_FROM = 0.1;
const BIN_TO = 0.55;
const BIN_SCALE = 0.5;      // tamaño del dígito respecto al carácter
const BITS = ['0', '1'];

const font = `${FONT_PX}px 'Courier New', Courier, monospace`;

function drawGlyph(ch, color, dpr, weight = '') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = CELL * dpr;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.scale(dpr, dpr);
  ctx.fillStyle = color;
  ctx.font = `${weight} ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, CELL / 2, CELL / 2);
  return { canvas, ctx };
}

// P puntos tomados de los píxeles del glifo, en px relativos al centro (y hacia arriba).
const sampleCache = new Map();
function glyphSamples(ch) {
  if (sampleCache.has(ch)) return sampleCache.get(ch);
  const { ctx } = drawGlyph(ch, '#fff', 1);
  const { data } = ctx.getImageData(0, 0, CELL, CELL);
  const filled = [];
  for (let y = 0; y < CELL; y++) {
    for (let x = 0; x < CELL; x++) if (data[(y * CELL + x) * 4 + 3] > 128) filled.push([x - CELL / 2, CELL / 2 - y]);
  }
  if (!filled.length) filled.push([0, 0]);
  const out = Array.from({ length: P }, () => filled[Math.floor(Math.random() * filled.length)]);
  sampleCache.set(ch, out);
  return out;
}

const ease = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
// 0 -> 1 rápido (dispersión, 25 %), luego 1 -> 0 suave (se rehace).
const burstCurve = (t) => (t < 0.25 ? ease(t / 0.25) : 1 - easeInOut((t - 0.25) / 0.75));

// 0 en los bordes de la fase binaria, 1 en el centro (meseta para que se lea el dígito).
const binEnvelope = (t) => {
  if (t <= BIN_FROM || t >= BIN_TO) return 0;
  return Math.min(1, 1.6 * Math.sin((Math.PI * (t - BIN_FROM)) / (BIN_TO - BIN_FROM)));
};

const dummy = new Object3D();
const tint = new Color();
const from = new Color();
const v = new Vector3();

// fade: baja la opacidad al hacer scroll (fondo principal). hit: ref que, puesto a true,
// deshace en partículas todo el anillo (choques del arte del pie).
export function Ring({ chars, radiusPx, color, peak, vivid, cfg, opacity, still, pointer, fade = true, hit }) {
  const tilt = useRef();
  const spin = useRef();
  const meshes = useRef({});
  const mats = useRef([]);
  const pts = useRef();
  const bitMeshes = useRef([]);
  const { viewport, size, camera } = useThree();
  const k = viewport.height / size.height; // px -> unidades del mundo en z=0

  // Un objeto por carácter (sin espacios), mismo cálculo de ángulos que v2.
  const { items, glyphs } = useMemo(() => {
    const step = 360 / chars.length;
    const counts = {};
    const list = [];
    for (const start of [0, 180]) {
      [...chars].forEach((ch, i) => {
        if (ch === ' ') return;
        const deg = start + i * step;
        const rad = (deg * Math.PI) / 180;
        counts[ch] = (counts[ch] || 0) + 1;
        list.push({ ch, idx: counts[ch] - 1, x: radiusPx * Math.cos(rad), y: -radiusPx * Math.sin(rad), rot: -((deg + 90) * Math.PI) / 180 });
      });
    }
    return { items: list, glyphs: counts };
  }, [chars, radiusPx]);

  const textures = useMemo(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return Object.fromEntries(Object.keys(glyphs).map((ch) => {
      const tex = new CanvasTexture(drawGlyph(ch, color, dpr).canvas);
      tex.colorSpace = SRGBColorSpace;
      return [ch, tex];
    }));
  }, [glyphs, color]);
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures]);

  // Dígitos en blanco: el color real lo pone cada instancia (del color del anillo al de pico).
  const bitTextures = useMemo(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return BITS.map((ch) => {
      const tex = new CanvasTexture(drawGlyph(ch, '#ffffff', dpr, 'bold').canvas);
      tex.colorSpace = SRGBColorSpace;
      return tex;
    });
  }, []);
  const bitColors = useMemo(() => ({ base: new Color(color), peak: new Color(peak) }), [color, peak]);
  useEffect(() => () => bitTextures.forEach((t) => t.dispose()), [bitTextures]);

  // Partículas: posición "de reposo" (forma del glifo) y velocidad de dispersión.
  const particles = useMemo(() => {
    const n = items.length * P;
    const home = new Float32Array(n * 3);
    const pos = new Float32Array(n * 3);
    items.forEach((it, i) => {
      const cos = Math.cos(it.rot), sin = Math.sin(it.rot);
      glyphSamples(it.ch).forEach(([sx, sy], j) => {
        const o = (i * P + j) * 3;
        home[o] = (it.x + sx * cos - sy * sin) * k;
        home[o + 1] = (it.y + sx * sin + sy * cos) * k;
        pos[o + 2] = HIDDEN_Z;
      });
    });
    return {
      home, pos, vel: new Float32Array(n * 3), age: new Float32Array(items.length).fill(-1),
      bit: new Uint8Array(n), hue: new Float32Array(n * 3), // color de partida de cada dígito (tema claro)
    };
  }, [items, k]);

  // Cada partícula tiene su instancia en la malla del 0 y en la del 1; solo se ve la de su bit.
  // mix: 0 = color de partida, 1 = transformación completa (blanco en oscuro, negro en claro).
  // En oscuro se parte del color del anillo; en claro, de un color RGB al azar por dígito.
  const placeBit = (pi, x, y, z, scale, mix) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    const mesh = bitMeshes.current[particles.bit[pi]];
    mesh.setMatrixAt(pi, dummy.matrix);
    if (vivid) from.fromArray(particles.hue, pi * 3);
    else from.copy(bitColors.base);
    mesh.setColorAt(pi, tint.lerpColors(from, bitColors.peak, mix));
  };
  // Las instancias nacen con matriz identidad (visibles en el centro): se ocultan al crear.
  useLayoutEffect(() => {
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    bitMeshes.current.forEach((m) => {
      for (let i = 0; i < m.count; i++) {
        m.setMatrixAt(i, dummy.matrix);
        m.setColorAt(i, bitColors.base); // crea instanceColor antes del primer render
      }
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    });
  }, [particles, bitColors]);

  const placeChar = (it, visible) => {
    dummy.position.set(it.x * k, it.y * k, 0);
    dummy.rotation.set(0, 0, it.rot);
    dummy.scale.setScalar(visible ? 1 : 0);
    dummy.updateMatrix();
    meshes.current[it.ch].setMatrixAt(it.idx, dummy.matrix);
    meshes.current[it.ch].instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    items.forEach((it, i) => placeChar(it, particles.age[i] < 0));
  });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    // Progreso del scroll solo si el anillo lo usa (fondo principal): leer scrollHeight en cada
    // fotograma puede forzar un recálculo de la página, y el arte del pie tiene ~40 anillos.
    const max = fade ? document.documentElement.scrollHeight - window.innerHeight : 0;
    const p = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    // Arriba (p=0) el anillo queda plano frente a la cámara: giro 2D. Al bajar se inclina en 3D.
    tilt.current.rotation.x += (cfg.tilt[0] * p - tilt.current.rotation.x) * 0.1;
    tilt.current.rotation.y += (cfg.tilt[1] * p - tilt.current.rotation.y) * 0.1;
    if (!still) spin.current.rotation.z += cfg.spin * dt;
    // Al salir del inicio baja a la mitad de opacidad para no competir con el texto.
    const alpha = fade ? opacity * (1 - 0.5 * Math.min(p * 4, 1)) : opacity;
    mats.current.forEach((m) => m && (m.opacity = alpha));

    if (still) return;
    const { home, pos, vel, age } = particles;

    // Deshace un carácter en partículas con su velocidad de dispersión.
    const burst = (it, i) => {
      age[i] = 0;
      placeChar(it, false);
      for (let j = 0; j < P; j++) {
        const o = (i * P + j) * 3;
        particles.bit[i * P + j] = Math.random() < 0.5 ? 0 : 1;
        tint.setHSL(Math.random(), 0.95, 0.5).toArray(particles.hue, (i * P + j) * 3);
        const dx = home[o] - it.x * k, dy = home[o + 1] - it.y * k;
        const len = Math.hypot(dx, dy) || 1;
        const dist = (25 + Math.random() * 45) * k;
        vel[o] = (dx / len + (Math.random() - 0.5)) * dist;
        vel[o + 1] = (dy / len + (Math.random() - 0.5)) * dist;
        vel[o + 2] = (Math.random() - 0.5) * 80 * k;
      }
    };
    if (hit?.current) {
      hit.current = false;
      items.forEach((it, i) => age[i] < 0 && burst(it, i));
    }

    // ¿El ratón está cerca de algún carácter? -> se deshace en partículas.
    if (pointer.current.active) {
      spin.current.updateMatrixWorld();
      items.forEach((it, i) => {
        if (age[i] >= 0) return;
        v.set(it.x * k, it.y * k, 0).applyMatrix4(spin.current.matrixWorld).project(camera);
        const sx = ((v.x + 1) / 2) * size.width;
        const sy = ((1 - v.y) / 2) * size.height;
        if (Math.hypot(sx - pointer.current.x, sy - pointer.current.y) > HOVER_PX) return;
        burst(it, i);
      });
    }

    // Anima las partículas activas; al terminar vuelve a mostrarse el carácter.
    let dirty = false;
    items.forEach((it, i) => {
      if (age[i] < 0) return;
      dirty = true;
      age[i] += dt;
      const t = age[i] / BURST_S;
      const done = t >= 1;
      const f = done ? 0 : burstCurve(t);
      const bin = done ? 0 : binEnvelope(t);
      // Oscuro: el dígito se aclara hasta blanco en su pico. Claro: nace con su color RGB
      // y se oscurece poco a poco durante toda la fase hasta llegar a negro al volver a partícula.
      const mix = vivid
        ? easeInOut(Math.min(1, Math.max(0, (t - BIN_FROM) / (BIN_TO - BIN_FROM))))
        : easeInOut(bin);
      for (let j = 0; j < P; j++) {
        const o = (i * P + j) * 3;
        const x = home[o] + vel[o] * f;
        const y = home[o + 1] + vel[o + 1] * f;
        const z = vel[o + 2] * f;
        pos[o] = x;
        pos[o + 1] = y;
        // Mientras es dígito, la partícula se esconde; en los bordes vuelve a ser punto.
        pos[o + 2] = done || bin > 0 ? HIDDEN_Z : z;
        placeBit(i * P + j, x, y, z, bin * BIN_SCALE, mix);
      }
      if (done) { age[i] = -1; placeChar(it, true); }
    });
    if (dirty) {
      pts.current.geometry.attributes.position.needsUpdate = true;
      bitMeshes.current.forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      });
    }
  });

  const cell = CELL * k;
  return (
    <group ref={tilt}>
      <group ref={spin}>
        {Object.entries(glyphs).map(([ch, count], gi) => (
          <instancedMesh key={`${ch}-${count}`} ref={(m) => { meshes.current[ch] = m; }} args={[undefined, undefined, count]} frustumCulled={false}>
            <planeGeometry args={[cell, cell]} />
            <meshBasicMaterial ref={(m) => { mats.current[gi] = m; }} map={textures[ch]} transparent opacity={opacity} side={DoubleSide} depthWrite={false} />
          </instancedMesh>
        ))}
        {BITS.map((ch, b) => (
          <instancedMesh key={`bit-${ch}-${particles.bit.length}`} ref={(m) => { bitMeshes.current[b] = m; }}
            args={[undefined, undefined, particles.bit.length]} frustumCulled={false}>
            <planeGeometry args={[cell, cell]} />
            {/* Opacidad completa (no sigue al anillo) para que el dígito destaque en su pico. */}
            <meshBasicMaterial map={bitTextures[b]} transparent side={DoubleSide} depthWrite={false} />
          </instancedMesh>
        ))}
        <points ref={pts} frustumCulled={false}>
          <bufferGeometry key={particles.pos.length}>
            <bufferAttribute attach="attributes-position" args={[particles.pos, 3]} />
          </bufferGeometry>
          <pointsMaterial
            ref={(m) => { mats.current[Object.keys(glyphs).length] = m; }}
            color={color} size={2} sizeAttenuation={false} transparent opacity={opacity} depthWrite={false}
          />
        </points>
      </group>
    </group>
  );
}

// Orientación base (gizmo): la mandala la sigue con suavidad en lugar de saltar.
function Oriented({ orientation, still, children }) {
  const g = useRef();
  useFrame(() => {
    const f = still ? 1 : 0.12;
    g.current.rotation.x += (orientation.x - g.current.rotation.x) * f;
    g.current.rotation.y += (orientation.y - g.current.rotation.y) * f;
  });
  return <group ref={g}>{children}</group>;
}

// Fondo decorativo: fijo, sin eventos de puntero (no bloquea clics ni scroll) y oculto a
// lectores de pantalla. El ratón se lee desde window solo para el efecto de partículas.
// paused: no se ve (el arte del pie la oculta) -> deja de renderizar fotogramas.
export default function Mandala3D({ color, peak, vivid, still, patterns, orientation, focus = 'all', focusColor, paused }) {
  const mobile = window.innerWidth <= 660;
  // Mismo tamaño en teléfono que en PC: los anillos llenan el espacio de arriba y abajo del inicio.
  const radii = [300, 385, 470];
  const pointer = useRef({ x: 0, y: 0, active: false });
  const desktop = useIsDesktop();
  const box = useRef(null);

  // Táctil: la mandala se queda en su sitio del inicio (sube con él) hasta que queda el último
  // 25% del bloque; ahí baja para alcanzar al usuario justo al llegar a "Sobre mí" y desde ese
  // punto queda fija de fondo hasta el pie de página. En PC sigue siempre fija.
  useEffect(() => {
    const el = box.current;
    if (desktop || !el) return;
    const home = document.querySelector('.container-home');
    const update = () => {
      const y = window.scrollY;
      const end = home ? home.offsetTop + home.offsetHeight : window.innerHeight;
      const start = end * 0.75;
      const offset = y <= start ? -y : y < end ? -3 * (end - y) : 0;
      el.style.transform = offset ? `translateY(${offset}px)` : '';
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      el.style.transform = '';
    };
  }, [desktop]);

  useEffect(() => {
    const move = (e) => Object.assign(pointer.current, { x: e.clientX, y: e.clientY, active: true });
    const leave = (e) => { if (!e.relatedTarget) pointer.current.active = false; };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerout', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerout', leave);
    };
  }, []);

  return (
    <div ref={box} className="mandala-3d" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 10], fov: 50 }} dpr={[1, 2]} gl={{ alpha: true }} frameloop={paused ? 'demand' : 'always'}>
        <Oriented orientation={orientation.all} still={still}>
          {patterns.map((chars, i) => {
            // Anillo elegido en la terminal: verde Matrix y más visible; los demás se atenúan.
            const on = focus === i;
            const base = mobile ? 0.3 : 0.6;
            return (
              <Oriented key={i} orientation={orientation.rings[i]} still={still}>
                <Ring chars={chars} radiusPx={radii[i]} color={on ? focusColor : color} peak={peak} vivid={vivid} cfg={RINGS[i]}
                  opacity={focus === 'all' ? base : on ? 0.95 : base * 0.6} still={still} pointer={pointer} />
              </Oriented>
            );
          })}
        </Oriented>
      </Canvas>
    </div>
  );
}
