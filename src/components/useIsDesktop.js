import { useSyncExternalStore } from 'react';

// PC = ratón y hover reales. Teléfonos y tablets (táctiles) dan false.
// matchMedia responde al instante, así que no hay parpadeo esperando la validación.
const mq = matchMedia('(hover: hover) and (pointer: fine)');
const subscribe = (cb) => {
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

export const useIsDesktop = () => useSyncExternalStore(subscribe, () => mq.matches);
