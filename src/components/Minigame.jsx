import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { result } from '../utils/ticTacToe.js';
import { reveal } from './reveal.js';
import { useIsDesktop } from './useIsDesktop.js';

const GAME_URL = 'https://mr-do-raylib-web-assembly.vercel.app';
const REPO_URL = 'https://github.com/21harley/Mr_Do_Raylib_WebAssembly';
const SCROLL_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'];

// PC = ratón o trackpad (puntero fino que puede hacer hover). Teléfonos y tablets no
// tienen teclado ni pantalla para Mr. Do, así que ahí solo se ofrece el minijuego JS.

function TicTacToe() {
  const { t } = useTranslation();
  const [board, setBoard] = useState(Array(9).fill(''));
  const outcome = result(board);
  const player = board.filter(Boolean).length % 2 ? 'O' : 'X';

  const play = (i) => {
    if (board[i] || outcome) return;
    setBoard(board.map((v, j) => (j === i ? player : v)));
  };

  const status = outcome === 'draw' ? t('minigame.draw')
    : outcome ? t('minigame.won', { player: outcome })
    : t('minigame.turn', { player });

  return (
    <div className="ttt">
      <h3>Tic Tac Toe</h3>
      <div className="ttt-board">
        {board.map((v, i) => (
          <button key={i} className="ttt-cell" onClick={() => play(i)} aria-label={`${i + 1}`}>{v}</button>
        ))}
      </div>
      <h4 className="ttt-status" aria-live="polite">{status}</h4>
      <button className="minigame-btn ttt-reset" onClick={() => setBoard(Array(9).fill(''))}>{t('minigame.reset')}</button>
    </div>
  );
}

function GameModal({ onClose }) {
  const { t } = useTranslation();
  const iframe = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    document.body.classList.add('game-active');
    root.classList.add('game-active');
    const focus = setTimeout(() => iframe.current?.focus(), 300);

    const onKey = (e) => {
      if (e.key === 'Escape') return onClose();
      if (SCROLL_KEYS.includes(e.code)) { e.preventDefault(); e.stopPropagation(); }
    };
    const noScroll = (e) => e.preventDefault();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('wheel', noScroll, { passive: false });
    window.addEventListener('touchmove', noScroll, { passive: false });

    return () => {
      clearTimeout(focus);
      document.body.classList.remove('game-active');
      root.classList.remove('game-active');
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('wheel', noScroll);
      window.removeEventListener('touchmove', noScroll);
    };
  }, [onClose]);

  return createPortal(
    <div className="game-modal-overlay active" role="dialog" aria-modal="true" aria-label="Mr. Do! Arcade"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="game-modal-content">
        <div className="game-modal-header">
          <span className="game-modal-title"><i className="fa-solid fa-gamepad" /> Mr. Do! Arcade</span>
          <div className="game-modal-header-actions">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="minigame-btn frame-action-btn">
              <i className="fa-brands fa-github" /> Repo
            </a>
            <button className="minigame-btn close-frame-btn" onClick={onClose}>
              <i className="fa-solid fa-xmark" /> {t('minigame.close')}
            </button>
          </div>
        </div>
        <div className="game-modal-body">
          <iframe ref={iframe} src={GAME_URL} className="mr-do-inline-iframe" title="Mr. Do Game" />
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function Minigame() {
  const { t } = useTranslation();
  const desktop = useIsDesktop();
  const [picked, setTab] = useState('mrdo');
  const tab = desktop ? picked : 'js'; // Mr. Do solo en PC
  const [playing, setPlaying] = useState(false);
  const closeGame = useCallback(() => setPlaying(false), []);

  return (
    <motion.section id="minigame" className="container container-miniGame" {...reveal}>
      <h2>{t('nav.minigame')}</h2>
      {desktop && <div className="minigame-selector-container">
        <button className={`minigame-btn ${tab === 'mrdo' ? 'active-minigame-btn' : ''}`} onClick={() => setTab('mrdo')}>{t('minigame.mrDoTab')}</button>
        <button className={`minigame-btn ${tab === 'js' ? 'active-minigame-btn' : ''}`} onClick={() => setTab('js')}>{t('minigame.jsTab')}</button>
      </div>}

      {/* Ambas opciones apiladas en la misma celda: la altura es la de la más alta y
          cambiar de pestaña no mueve la página. La oculta queda inerte. */}
      <div className="minigame-container">
        {desktop && (
          <div className={`minigame-panel ${tab === 'mrdo' ? 'is-shown' : ''}`} inert={tab !== 'mrdo'}>
          <div className="mr-do-card">
            <h3 className="mr-do-card-title"><i className="fa-solid fa-gamepad" /> Mr. Do! (Raylib WASM)</h3>
            <div className="mr-do-badge-container">
              <span className="mr-do-badge">C / Raylib</span>
              <span className="mr-do-badge">WebAssembly</span>
              <span className="mr-do-badge">60 FPS Arcade</span>
            </div>
            <p className="mr-do-card-desc">{t('minigame.mrDoDesc')}</p>
            <div className="mr-do-actions">
              <button className="minigame-btn play-modal-btn" onClick={() => setPlaying(true)}>
                <i className="fa-solid fa-play" /> {t('minigame.play')}
              </button>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="minigame-btn">
                <i className="fa-brands fa-github" /> {t('minigame.repository')}
              </a>
            </div>
          </div>
          </div>
        )}
        <div className={`minigame-panel ${tab === 'js' ? 'is-shown' : ''}`} inert={tab !== 'js'}>
          <TicTacToe />
        </div>
      </div>

      {playing && <GameModal onClose={closeGame} />}
    </motion.section>
  );
}
