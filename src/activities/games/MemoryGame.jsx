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

// Memorama kinder: todo con toques, cartas gigantes, sin tiempo límite.
export default function MemoryGame({ config, onProgress, onWin }) {
  const items = useMemo(
    () => (Array.isArray(config?.items) ? config.items.filter((i) => i?.emoji).slice(0, 8) : []),
    [config],
  );
  const showLabels = config?.showLabels !== false;
  const [deck, setDeck] = useState([]);
  const [open, setOpen] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);
  const [gameId, setGameId] = useState(0);

  useEffect(() => {
    const cards = shuffle(
      items.flatMap((item, idx) => [
        { key: `${idx}-a-${gameId}`, pair: idx, emoji: item.emoji, label: item.label || '' },
        { key: `${idx}-b-${gameId}`, pair: idx, emoji: item.emoji, label: item.label || '' },
      ]),
    );
    setDeck(cards);
    setOpen([]);
    setMatched([]);
    setMoves(0);
    setLock(false);
  }, [items, gameId]);

  const total = items.length;
  const found = matched.length;
  const done = total > 0 && found === total;

  useEffect(() => {
    onProgress?.(total ? found / total : 0, moves);
    if (done) {
      sfx.win();
      const t = setTimeout(() => onWin?.(moves), 600);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [found, total, moves, done, onProgress, onWin]);

  const flip = (card) => {
    if (lock || done) return;
    if (open.includes(card.key) || matched.includes(card.pair)) return;
    sfx.flip();
    const nextOpen = [...open, card.key];
    setOpen(nextOpen);
    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      setLock(true);
      const [k1, k2] = nextOpen;
      const c1 = deck.find((c) => c.key === k1);
      const c2 = deck.find((c) => c.key === k2);
      setTimeout(() => {
        if (c1 && c2 && c1.pair === c2.pair) {
          sfx.good();
          setMatched((m) => [...m, c1.pair]);
        } else {
          sfx.bad();
        }
        setOpen([]);
        setLock(false);
      }, 650);
    }
  };

  if (!total) return <p className="play-empty">Esta actividad aún no tiene cartas.</p>;

  return (
    <div className="mem-wrap">
      <div
        className={`mem-grid cols-${Math.min(4, Math.ceil(Math.sqrt(deck.length)))}`}
        style={{ '--n': items.length }}
      >
        {deck.map((card) => {
          const isOpen = open.includes(card.key) || matched.includes(card.pair);
          const isMatched = matched.includes(card.pair);
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => flip(card)}
              className={`mem-card${isOpen ? ' is-open' : ''}${isMatched ? ' is-matched' : ''}`}
              aria-label={isOpen ? `${card.label || card.emoji}` : 'Carta tapada, tócala para voltear'}
            >
              <span className="mem-inner">
                <span className="mem-face mem-back" aria-hidden="true">🌟</span>
                <span className="mem-face mem-front" aria-hidden={!isOpen}>
                  <span className="mem-emoji">{card.emoji}</span>
                  {showLabels && card.label ? <span className="mem-label">{card.label}</span> : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className="play-ghost-btn" onClick={() => setGameId((g) => g + 1)}>
        <span className="material-symbols-outlined">shuffle</span> Revolver
      </button>
    </div>
  );
}
