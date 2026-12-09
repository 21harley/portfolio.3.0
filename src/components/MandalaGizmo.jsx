import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { rotateXY } from '../data/mandala.js';

// Guía de orientación tipo Blender dibujada en ASCII (vive dentro de la terminal simulada).
// Arrastrar gira la mandala; clic en X/Y/Z la pone de frente a ese eje; flechas del teclado también.
const SIZE = 110;
const C = SIZE / 2;
const LEN = 38;             // largo del eje en px
const STEP = 7;             // separación entre caracteres del eje
const RIM = 24;             // puntos del círculo de fondo
const DRAG = 0.012;         // rad por px arrastrado
const KEY_STEP = 0.15;      // rad por flecha del teclado
const AXES = [
  { id: 'X', color: '#ff3352', v: [1, 0, 0], snap: { x: 0, y: -Math.PI / 2 } },
  { id: 'Y', color: '#8bdc00', v: [0, 1, 0], snap: { x: Math.PI / 2, y: 0 } },
  { id: 'Z', color: '#2890ff', v: [0, 0, 1], snap: { x: 0, y: 0 } },
];

// Carácter que mejor dibuja una línea con esa dirección en pantalla.
function lineChar(dx, dy) {
  const deg = ((Math.atan2(-dy, dx) * 180) / Math.PI + 180) % 180;
  if (deg < 22.5 || deg >= 157.5) return '-';
  if (deg < 67.5) return '/';
  if (deg < 112.5) return '|';
  return '\\';
}

const rim = Array.from({ length: RIM }, (_, i) => {
  const a = (i / RIM) * Math.PI * 2;
  return [C + Math.cos(a) * (C - 5), C + Math.sin(a) * (C - 5)];
});

export default function MandalaGizmo({ orientation, onChange }) {
  const { t } = useTranslation();
  const drag = useRef(null);

  // Puntas +/- de cada eje proyectadas; se dibujan de atrás hacia adelante.
  const tips = AXES.flatMap((ax) => [1, -1].map((s) => {
    const [x, y, z] = rotateXY(ax.v.map((n) => n * s), orientation.x, orientation.y);
    return { ...ax, s, px: C + x * LEN, py: C - y * LEN, z };
  })).sort((a, b) => a.z - b.z);

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: orientation, moved: 0, axis: e.target.dataset.axis };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved = Math.max(d.moved, Math.hypot(dx, dy));
    if (d.moved > 3) onChange({ x: d.start.x + dy * DRAG, y: d.start.y + dx * DRAG });
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    // Un clic (sin arrastrar) sobre un eje positivo lo pone de frente, como en Blender.
    if (d && d.moved <= 3 && d.axis) onChange(AXES.find((a) => a.id === d.axis).snap);
  };
  const key = (e) => {
    const delta = { ArrowUp: [-KEY_STEP, 0], ArrowDown: [KEY_STEP, 0], ArrowLeft: [0, -KEY_STEP], ArrowRight: [0, KEY_STEP] }[e.key];
    if (!delta) return;
    e.preventDefault();
    onChange({ x: orientation.x + delta[0], y: orientation.y + delta[1] });
  };

  return (
    <svg className="mandala-gizmo" viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE}
      role="application" tabIndex={0} aria-label={t('terminal.gizmo')}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      <title>{t('terminal.gizmo')}</title>
      <circle cx={C} cy={C} r={C} fill="transparent" />
      {rim.map(([x, y], i) => <text key={i} x={x} y={y} className="mandala-gizmo__rim">.</text>)}
      {tips.map((tip) => {
        const dx = tip.px - C, dy = tip.py - C;
        const len = Math.hypot(dx, dy);
        const ch = lineChar(dx, dy);
        const dim = tip.z < -0.05;
        // El eje se dibuja con caracteres desde el centro hasta antes de la punta.
        const body = tip.s > 0
          ? Array.from({ length: Math.max(0, Math.floor((len - 10) / STEP)) }, (_, k) => {
            const f = ((k + 1) * STEP) / len;
            return <text key={k} x={C + dx * f} y={C + dy * f}>{ch}</text>;
          })
          : null;
        return (
          <g key={`${tip.id}${tip.s}`} fill={tip.color} opacity={dim ? 0.5 : 1}>
            {body}
            {tip.s > 0 ? (
              <>
                <text x={tip.px} y={tip.py} className="mandala-gizmo__tip">({tip.id})</text>
                <circle cx={tip.px} cy={tip.py} r={11} fill="transparent" data-axis={tip.id} className="mandala-gizmo__axis" />
              </>
            ) : (
              <text x={tip.px} y={tip.py}>o</text>
            )}
          </g>
        );
      })}
      <text x={C} y={C} className="mandala-gizmo__center">+</text>
    </svg>
  );
}
