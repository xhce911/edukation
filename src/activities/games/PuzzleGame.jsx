import { useEffect, useMemo, useState } from 'react';
import { sfx } from '../sound';

function shuffleSolvable(n) {
  // Mezcla simple tocando piezas al azar (siempre resoluble por swaps).
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let k = 0; k < n * 4; k += 1) {
    const a = Math.floor(Math.random() * n);
    const b = Math.floor(Math.random() * n);
    [arr[a], arr[b]] = [arr[b], arr[a]];
  }
  // Evita que salga ya resuelto.
  if (arr.every((v, i) => v === i)) [arr[0], arr[1]] = [arr[1], arr[0]];
  return arr;
}

// Rompecabezas kinder por TOQUES: toca 2 piezas para intercambiarlas.
// Soporta mosaico emoji gigante o imagen por URL (cortada con CSS).
export default function PuzzleGame({ config, onProgress, onWin }) {
  const size = Number(config?.size) === 2 ? 2 : 3;
  const mode = config?.mode === 'image' ? 'image' : 'emoji';
  const emoji = config?.emoji || '🦁';
  const image = (config?.image || '').trim();
  const caption = config?.title || '';
  const total = size * size;

  const [positions, setPositions] = useState(() => shuffleSolvable(total));
  const [picked, setPicked] = useState(null);
  const [moves, setMoves] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    setPositions(shuffleSolvable(size * size));
    setPicked(null);
    setMoves(0);
  }, [size, mode, emoji, image, round]);

  const solved = useMemo(
    () => positions.length === total && positions.every((v, i) => v === i),
    [positions, total],
  );

  useEffect(() => {
    const correct = positions.filter((v, i) => v === i).length;
    onProgress?.(total ? correct / total : 0, moves);
    if (solved && moves > 0) {
      sfx.win();
      const t = setTimeout(() => onWin?.(moves), 650);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [positions, total, moves, solved, onProgress, onWin]);

  const tap = (slot) => {
    if (solved) return;
    if (picked == null) {
      sfx.pop();
      setPicked(slot);
      return;
    }
    if (picked === slot) {
      setPicked(null);
      return;
    }
    setMoves((m) => m + 1);
    setPositions((prev) => {
      const next = [...prev];
      [next[picked], next[slot]] = [next[slot], next[picked]];
      return next;
    });
    setPicked(null);
    sfx.flip();
  };

  const cellFor = (piece) => {
    const r = Math.floor(piece / size);
    const c = piece % size;
    return { r, c };
  };

  return (
    <div className="puz-wrap">
      <div className="puz-preview-row">
        <div className={`puz-preview ${mode}`}>
          {mode === 'image' && image ? (
            <img src={image} alt={caption || 'Imagen del rompecabezas'} />
          ) : (
            <span>{emoji}</span>
          )}
        </div>
        <p className="puz-caption">{caption ? `Arma: ${caption}` : 'Mira la imagen y arma el puzzle 👆'}</p>
      </div>

      <div
        className={`puz-grid size-${size} ${mode}`}
        role="grid"
        aria-label={`Rompecabezas de ${total} piezas`}
      >
        {positions.map((piece, slot) => {
          const { r, c } = cellFor(piece);
          const correct = piece === slot;
          return (
            <button
              key={slot}
              type="button"
              role="gridcell"
              aria-label={`Pieza ${slot + 1}${correct ? ', bien colocada' : ''}`}
              onClick={() => tap(slot)}
              className={`puz-piece${picked === slot ? ' is-picked' : ''}${correct ? ' is-ok' : ''}${solved ? ' is-solved' : ''}`}
            >
              {mode === 'image' && image ? (
                <span
                  className="puz-img"
                  style={{
                    backgroundImage: `url("${image}")`,
                    backgroundSize: `${size * 100}% ${size * 100}%`,
                    backgroundPosition: `${(c / (size - 1 || 1)) * 100}% ${(r / (size - 1 || 1)) * 100}%`,
                  }}
                />
              ) : (
                <span
                  className="puz-emoji"
                  aria-hidden="true"
                  style={{
                    fontSize: size === 2 ? 240 : 300,
                    transform: `translate(${(c - (size - 1) / 2) * (size === 2 ? 112 : 98)}px, ${(r - (size - 1) / 2) * (size === 2 ? 112 : 98)}px)`,
                  }}
                >
                  {emoji}
                </span>
              )}
              <span className="puz-num">{slot + 1}</span>
            </button>
          );
        })}
      </div>

      <div className="puz-foot">
        <p className="cols-hint">
          {picked == null ? '👆 Toca una pieza' : '👉 Toca otra para cambiarlas'}
        </p>
        <button type="button" className="play-ghost-btn" onClick={() => setRound((x) => x + 1)}>
          <span className="material-symbols-outlined">shuffle</span> Revolver
        </button>
      </div>
    </div>
  );
}
