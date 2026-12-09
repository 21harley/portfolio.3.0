// Patrones por defecto de los 3 anillos (mismos que Mandala.js de v2).
export const DEFAULT_PATTERNS = [
  '{{ {{ << {{ }} >> }} }} {{ {{ << {{ }} >> }} }}',
  ' + + + + + + + + + + + + + + + + + + + + + + + + + + + + + +',
  '/////////////////////////////////////////////////////////////////////',
];

// Solo símbolos ASCII y espacio: sin letras, dígitos ni caracteres de otros idiomas.
const ALLOWED = /^[!-/:-@[-`{-~ ]*$/;
export const MAX_INPUT = 40;

export const isAllowed = (text) => ALLOWED.test(text);
export const stripDisallowed = (text) => [...text].filter((c) => ALLOWED.test(c)).join('');

// Repite la entrada hasta el largo del anillo para que lo cubra entero.
export function fillPattern(input, length) {
  if (!isAllowed(input) || !input.trim()) return null;
  return input.repeat(Math.ceil(length / input.length)).slice(0, length);
}

// Orientación (rad) que fija el gizmo. Euler XYZ de three.js: R = Rx(x)·Ry(y).
// all gira la mandala entera; rings[i] se suma solo al anillo i.
const ZERO = { x: 0, y: 0 };
export const DEFAULT_ORIENTATION = { all: ZERO, rings: [ZERO, ZERO, ZERO] };
// Solo la primera visita (nada guardado) arranca inclinada en 3D; ↺ vuelve a DEFAULT_ORIENTATION.
export const INITIAL_ORIENTATION = { all: { x: -0.62, y: -0.74 }, rings: [ZERO, ZERO, ZERO] };

const isAngle = (o) => Number.isFinite(o?.x) && Number.isFinite(o?.y);
// Valida lo guardado en localStorage; cualquier forma inválida vuelve al valor por defecto.
export function parseOrientation(o) {
  if (isAngle(o?.all) && Array.isArray(o.rings) && o.rings.length === 3 && o.rings.every(isAngle)) return o;
  return DEFAULT_ORIENTATION;
}

// Aplica R a un vector: [x, y, z] con z > 0 hacia la cámara.
export function rotateXY([vx, vy, vz], a, b) {
  const x1 = vx * Math.cos(b) + vz * Math.sin(b);
  const z1 = -vx * Math.sin(b) + vz * Math.cos(b);
  return [x1, vy * Math.cos(a) - z1 * Math.sin(a), vy * Math.sin(a) + z1 * Math.cos(a)];
}
