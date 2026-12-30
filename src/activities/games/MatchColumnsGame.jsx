import { useEffect, useMemo, useState } from 'react';
import { sfx } from '../sound';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Relación de columnas 100% táctil: tocar izquierda → tocar derecha.
// No usa drag, ideal para tablets.
export default function MatchColumnsGame({ config, onProgress, onWin }) {
  const pairs = useMemo(
    () => (Array.isArray(config?.pairs) ? config.pairs.filter((p) => p?.left && p?.right).slice(0, 6) : []),
    [config],
  );
  const leftTitle = config?.leftTitle || 'Dibujo';
  const rightTitle = config?.rightTitle || 'Palabra';

  const [order, setOrder] = useState([]);
  const [selected, setSelected] = useState(null);
  const [linked, setLinked] = useState([]);
  const [wrong, setWrong] = useState(null);
  const [moves, setMoves] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    setOrder(shuffle(pairs.map((_, i) => i)));
    setSelected(null);
    setLinked([]);
    setWrong(null);
    setMoves(0);
  }, [pairs, round]);

  const done = pairs.length > 0 && linked.length === pairs.length;

  useEffect(() => {
    onProgress?.(pairs.length ? linked.length / pairs.length : 0, moves);
    if (done) {
      sfx.win();
      const t = setTimeout(() => onWin?.(moves), 600);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [linked, pairs, moves, done, onProgress, onWin]);

  if (!pairs.length) return <p className="play-empty">Esta actividad aún no tiene parejas.</p>;

  const tapLeft = (idx) => {
    if (done || linked.includes(idx)) return;
    sfx.pop();
    setSelected(idx);
    setWrong(null);
  };

  const tapRight = (rightIdx) => {
    if (done || linked.includes(rightIdx)) return;
    if (selected == null) {
      // Si tocan primero la derecha, damos pista suave.
      sfx.pop();
      setWrong(`r-${rightIdx}`);
      setTimeout(() => setWrong(null), 500);
      return;
    }
    setMoves((m) => m + 1);
    if (selected === rightIdx) {
      sfx.good();
      setLinked((l) => [...l, rightIdx]);
      setSelected(null);
    } else {
      sfx.bad();
      setWrong(`r-${rightIdx}`);
      setTimeout(() => {
        setWrong(null);
        setSelected(null);
      }, 600);
    }
  };

  return (
    <div className="cols-wrap">
      <div className="cols-board">
        <div className="cols-col">
          <h3>{leftTitle}</h3>
          <div className="cols-list">
            {pairs.map((p, i) => {
              const isDone = linked.includes(i);
              const isSel = selected === i;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={isDone}
                  onClick={() => tapLeft(i)}
                  className={`cols-btn is-left${isSel ? ' is-selected' : ''}${isDone ? ' is-done' : ''}`}
                >
                  <span className="cols-emoji">{isDone ? '✅' : p.left}</span>
                  {isDone ? <span className="cols-check">¡Bien!</span> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="cols-mid" aria-hidden="true">
          <span className="material-symbols-outlined">link</span>
        </div>

        <div className="cols-col">
          <h3>{rightTitle}</h3>
          <div className="cols-list">
            {order.map((pairIdx) => {
              const p = pairs[pairIdx];
              const isDone = linked.includes(pairIdx);
              const isWrong = wrong === `r-${pairIdx}`;
              return (
                <button
                  key={pairIdx}
                  type="button"
                  disabled={isDone}
                  onClick={() => tapRight(pairIdx)}
                  className={`cols-btn is-right${isDone ? ' is-done' : ''}${isWrong ? ' is-wrong' : ''}${selected != null && !isDone ? ' is-awaiting' : ''}`}
                >
                  {p.right}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="cols-foot">
        <p className="cols-hint">
          {selected == null
            ? `👆 Toca un ${leftTitle.toLowerCase()} primero`
            : '👉 Ahora toca su pareja'}
        </p>
        <button type="button" className="play-ghost-btn" onClick={() => setRound((r) => r + 1)}>
          <span className="material-symbols-outlined">shuffle</span> Revolver
        </button>
      </div>
    </div>
  );
}
