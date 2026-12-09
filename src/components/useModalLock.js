import { useEffect } from 'react';

// Bloquea el scroll y difumina la página (clase game-active) mientras hay un modal; Esc lo cierra.
export function useModalLock(onClose) {
  useEffect(() => {
    const root = document.documentElement;
    document.body.classList.add('game-active');
    root.classList.add('game-active');
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('game-active');
      root.classList.remove('game-active');
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
}
