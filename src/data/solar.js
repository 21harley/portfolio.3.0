// Símbolos para el nuevo diseño de un planeta al explotar.
export const SYMBOLS = '!#$%&*+-:;=?@^~<>{}[]/\\|o';

// Carácter al azar que no está en recent (el actual y el anterior de ese anillo): así un
// símbolo solo puede volver a salir después de al menos dos choques con otros distintos.
export function pickChar(recent, random = Math.random) {
  const pool = [...SYMBOLS].filter((c) => !recent.includes(c));
  return pool[Math.floor(random() * pool.length)];
}

// Historial nuevo tras elegir c: solo se recuerdan los 2 últimos.
export const remember = (recent, c) => [c, ...recent].slice(0, 2);

// Caracteres nuevos de un planeta tras el choque: cada anillo usa un solo carácter y el planeta
// como mucho dos (uno por anillo). El interior toma el del objeto y el exterior conserva el del
// planeta; si son iguales, ese se queda y el otro sale al azar (sin repetir los recientes).
// Con un solo anillo: el del objeto, o uno al azar si coincide. Devuelve un carácter por anillo
// y el carácter nuevo para el historial.
export function combine(rings, planet, object, recent, random = Math.random) {
  const same = planet === object;
  const fresh = same ? pickChar([planet, ...recent], random) : object;
  if (rings === 1) return { chars: [fresh], fresh };
  return { chars: same ? [planet, fresh] : [object, planet], fresh };
}
