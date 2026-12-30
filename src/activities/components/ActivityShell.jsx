import { useEffect, useState } from 'react';
import { sfx, speak } from '../sound';

/**
 * Envoltorio común de sesión de juego:
 * - barra de progreso + estrellas
 * - botón escuchar, reiniciar, salir
 * - overlay de celebración touch gigante
 */
export default function ActivityShell({
  title,
  instruction,
  speakText,
  progress = 0,
  moves = null,
  onRestart,
  onExit,
  children,
  accent = '#004ac6',
  celebrating = false,
  stars = 3,
  winTitle = '¡Increíble! 🎉',
  winSubtitle = 'Lo hiciste muy bien',
}) {
  const [showWin, setShowWin] = useState(false);

  useEffect(() => {
    if (celebrating) {
      const t = setTimeout(() => setShowWin(true), 450);
      return () => clearTimeout(t);
    }
    setShowWin(false);
    return undefined;
  }, [celebrating]);

  return (
    <div className="play-shell">
      <div className="play-topbar">
        <button type="button" className="play-icon-btn" onClick={onExit} aria-label="Salir del juego">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <div className="play-title-wrap">
          <h1 className="play-title">{title}</h1>
          <p className="play-instruction">{instruction}</p>
        </div>
        <div className="play-top-actions">
          <button
            type="button"
            className="play-icon-btn"
            aria-label="Escuchar instrucciones"
            onClick={() => {
              sfx.pop();
              speak(speakText || instruction);
            }}
          >
            <span className="material-symbols-outlined">volume_up</span>
          </button>
          <button type="button" className="play-icon-btn" aria-label="Reiniciar" onClick={onRestart}>
            <span className="material-symbols-outlined">refresh</span>
          </button>
        </div>
      </div>

      <div className="play-progress-row">
        <div className="play-progress-track" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin="0" aria-valuemax="100">
          <div className="play-progress-fill" style={{ width: `${Math.round(progress * 100)}%`, background: accent }} />
          <span
            className="play-progress-emoji"
            style={{ left: `clamp(2px, calc(${Math.round(progress * 100)}% - 14px), calc(100% - 28px))` }}
            aria-hidden="true"
          >
            🚀
          </span>
        </div>
        <div className="play-stars" aria-label={`${stars} estrellas`}>
          {[1, 2, 3].map((i) => (
            <span key={i} className={`play-star${i <= stars ? ' is-on' : ''}`}>⭐</span>
          ))}
        </div>
        {moves != null ? <span className="play-moves num">{moves} toques</span> : null}
      </div>

      <div className="play-board">{children}</div>

      {showWin ? (
        <div className="play-win-overlay" role="dialog" aria-modal="true" aria-label="Juego completado">
          <div className="play-win-confetti" aria-hidden="true">
            {['🎉', '⭐', '🎈', '🌟', '🍎', '🌈', '💜', '💛'].map((e, i) => (
              <span key={i} style={{ '--d': `${(i % 8) * 0.22}s`, '--x': `${(i - 4) * 34}px` }}>{e}</span>
            ))}
          </div>
          <div className="play-win-card">
            <div className="play-win-stars">
              {[1, 2, 3].map((i) => (
                <span key={i} className={`play-win-star${i <= stars ? ' is-on' : ''}`} style={{ animationDelay: `${i * 0.15}s` }}>⭐</span>
              ))}
            </div>
            <h2>{winTitle}</h2>
            <p>{winSubtitle}</p>
            <div className="play-win-actions">
              <button type="button" className="play-big-btn is-primary" onClick={onRestart}>
                <span className="material-symbols-outlined">replay</span> Otra vez
              </button>
              <button type="button" className="play-big-btn" onClick={onExit}>
                <span className="material-symbols-outlined">grid_view</span> Más juegos
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function starsFor(moves, perfect, ok) {
  if (moves <= perfect) return 3;
  if (moves <= ok) return 2;
  return 1;
}
