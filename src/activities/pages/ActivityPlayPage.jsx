import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Spinner from '@atlaskit/spinner';
import ActivityShell, { starsFor } from '../components/ActivityShell';
import MemoryGame from '../games/MemoryGame';
import MatchColumnsGame from '../games/MatchColumnsGame';
import PuzzleGame from '../games/PuzzleGame';
import { getActivityType } from '../registry';
import { getActivity } from '../store';
import { speak, stopSpeak } from '../sound';

const GAME_COMPONENTS = {
  memorama: MemoryGame,
  columnas: MatchColumnsGame,
  rompecabezas: PuzzleGame,
};

const INSTRUCTIONS = {
  memorama: {
    text: 'Toca las cartas para voltearlas y encuentra las parejas.',
    win: '¡Encontraste todas las parejas! 🎉',
  },
  columnas: {
    text: 'Toca un dibujo de la izquierda y luego su pareja de la derecha.',
    win: '¡Uniste todas las parejas! 🌟',
  },
  rompecabezas: {
    text: 'Toca una pieza y luego otra para cambiarlas de lugar.',
    win: '¡Armaste el rompecabezas! 🧩',
  },
};

export default function ActivityPlayPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [progress, setProgress] = useState(0);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [session, setSession] = useState(0);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    getActivity(id)
      .then((a) => {
        if (!a) setNotFound(true);
        else setActivity(a);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    setProgress(0);
    setMoves(0);
    setWon(false);
  }, [id, session]);

  useEffect(() => () => stopSpeak(), []);

  const type = getActivityType(activity?.type);
  const Game = activity ? GAME_COMPONENTS[activity.type] : null;
  const copy = INSTRUCTIONS[activity?.type] || { text: 'Toca para jugar.', win: '¡Muy bien! 🎉' };

  const stars = useMemo(() => {
    if (!won) return progress >= 0.66 ? 2 : progress > 0 ? 1 : 0;
    const perfect = activity?.type === 'memorama' ? (activity?.config?.items?.length || 4) + 2 : 6;
    return starsFor(moves, perfect, perfect + 6);
  }, [won, moves, progress, activity]);

  useEffect(() => {
    if (activity && !loading) {
      const t = setTimeout(() => speak(`${activity.title}. ${copy.text}`), 500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [activity, loading, copy.text]);

  if (loading) {
    return (
      <div className="act-page container" style={{ padding: '120px 0', display: 'flex', justifyContent: 'center' }}>
        <Spinner size="large" />
      </div>
    );
  }

  if (notFound || !activity) {
    return (
      <div className="act-page container" style={{ padding: '120px 0 64px', textAlign: 'center' }}>
        <div style={{ fontSize: 64 }}>🧸</div>
        <h1 className="headline-md">No encontramos esa sesión</h1>
        <p className="act-sub">Puede que haya sido eliminada. Elige otra para seguir jugando.</p>
        <Link to="/actividades" className="act-cta is-primary">Ver juegos</Link>
      </div>
    );
  }

  if (!Game || !type) {
    return (
      <div className="act-page container" style={{ padding: '120px 0 64px', textAlign: 'center' }}>
        <h1 className="headline-md">Juego no disponible</h1>
        <p className="act-sub">El tipo “{activity.type}” aún no tiene reproductor.</p>
        <Link to="/actividades" className="act-cta is-primary">Volver</Link>
      </div>
    );
  }

  return (
    <div className="act-page play-page">
      <div className="container">
        <ActivityShell
          title={activity.title}
          instruction={copy.text}
          speakText={`${activity.title}. ${copy.text}`}
          progress={progress}
          moves={moves}
          stars={won ? stars : progress >= 1 ? 3 : progress >= 0.5 ? 2 : progress > 0 ? 1 : 0}
          celebrating={won}
          accent={type.accent}
          winSubtitle={copy.win}
          onRestart={() => {
            stopSpeak();
            setSession((s) => s + 1);
          }}
          onExit={() => {
            stopSpeak();
            navigate('/actividades');
          }}
        >
          <Game
            key={session}
            config={activity.config || {}}
            onProgress={(p, m) => {
              setProgress(p);
              if (typeof m === 'number') setMoves(m);
            }}
            onWin={(m) => {
              if (typeof m === 'number') setMoves(m);
              setWon(true);
              try {
                const key = 'edukation.stars.v1';
                const raw = JSON.parse(localStorage.getItem(key) || '{}');
                raw[id] = Math.max(raw[id] || 0, 3);
                localStorage.setItem(key, JSON.stringify(raw));
              } catch { /* noop */ }
            }}
          />
        </ActivityShell>
      </div>
    </div>
  );
}
