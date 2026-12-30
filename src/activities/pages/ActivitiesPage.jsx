import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ACTIVITY_TYPES } from '../registry';
import { subscribeActivities } from '../store';

export default function ActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [filter, setFilter] = useState('todas');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const unsub = subscribeActivities(setActivities, () => {});
    return unsub;
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activities.filter((a) => {
      if (a.status && a.status !== 'Activo') return false;
      if (filter !== 'todas' && a.type !== filter) return false;
      if (!q) return true;
      return `${a.title} ${a.desc} ${a.level}`.toLowerCase().includes(q);
    });
  }, [activities, filter, query]);

  const featured = useMemo(() => visible.filter((a) => a.featured).slice(0, 3), [visible]);

  return (
    <div className="act-page">
      {/* HERO lúdico */}
      <section className="act-hero">
        <div className="container act-hero-inner">
          <div className="act-hero-copy">
            <span className="act-eyebrow">🎮 Zona de juegos · Kínder</span>
            <h1 className="display-lg act-hero-title">
              Aprender jugando <em>es más divertido</em>
            </h1>
            <p className="body-lg act-hero-sub">
              Memorama, relación de columnas y rompecabezas con botones gigantes,
              sonido y estrellas. Todo se juega con el dedo, sin teclado.
            </p>
            <div className="act-hero-actions">
              <Link to={featured[0] ? `/actividades/${featured[0].id}` : '#sesiones'} className="act-cta is-primary">
                <span className="material-symbols-outlined">play_arrow</span> Jugar ahora
              </Link>
              <a href="#sesiones" className="act-cta">Ver sesiones</a>
            </div>
            <div className="act-hero-meta">
              <span>👆 100% táctil</span>
              <span>🔊 Con sonido y voz</span>
              <span>⭐ Sin perder nunca</span>
            </div>
          </div>
          <div className="act-hero-art" aria-hidden="true">
            <div className="act-float-card fc1">🐶</div>
            <div className="act-float-card fc2">🌈</div>
            <div className="act-float-card fc3">⭐</div>
            <div className="act-float-card fc4">🍎</div>
          </div>
        </div>
      </section>

      {/* TIPOS DE JUEGO */}
      <section className="container act-types">
        <h2 className="headline-md">¿A qué jugamos hoy?</h2>
        <p className="act-sub">Tres mecánicas abiertas: el sistema acepta nuevos juegos sin reprogramar.</p>
        <div className="act-type-grid">
          {ACTIVITY_TYPES.map((t) => {
            const count = activities.filter((a) => a.type === t.id && a.status !== 'Borrador').length;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter((f) => (f === t.id ? 'todas' : t.id))}
                className={`act-type-card${filter === t.id ? ' is-active' : ''}`}
                style={{ '--g': t.gradient, '--soft': t.softBg, '--acc': t.accent }}
              >
                <span className="act-type-icon material-symbols-outlined">{t.icon}</span>
                <strong>{t.name}</strong>
                <small>{t.tagline}</small>
                <span className="act-type-count">{count} {count === 1 ? 'sesión' : 'sesiones'}</span>
                <span className="act-type-mech">{t.mechanics}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SESIONES */}
      <section id="sesiones" className="container act-list-sec">
        <div className="act-list-head">
          <div>
            <h2 className="headline-md">Sesiones listas para jugar</h2>
            <p className="act-sub">Creadas por docentes, personalizables desde el panel.</p>
          </div>
          <input
            className="act-search"
            placeholder="🔍 Buscar: animales, colores..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="act-filter-row" role="tablist" aria-label="Filtrar por tipo">
          <FilterBtn active={filter === 'todas'} onClick={() => setFilter('todas')}>Todas</FilterBtn>
          {ACTIVITY_TYPES.map((t) => (
            <FilterBtn key={t.id} active={filter === t.id} onClick={() => setFilter(t.id)}>
              {t.name}
            </FilterBtn>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="act-empty">
            <span style={{ fontSize: 48 }}>🧸</span>
            <p><strong>No hay sesiones aquí todavía.</strong></p>
            <p>Crea una desde el Panel CRM → Actividades.</p>
            <Link to="/panel-crm/actividades" className="act-cta is-primary">Ir al panel</Link>
          </div>
        ) : (
          <div className="act-card-grid">
            {visible.map((a) => (
              <ActivityCard key={a.id} activity={a} />
            ))}
          </div>
        )}
      </section>

      {/* AYUDA DOCENTE */}
      <section className="container act-teacher">
        <div className="act-teacher-card">
          <span className="material-symbols-outlined">school</span>
          <div>
            <strong>¿Eres docente? Personaliza todo.</strong>
            <p>Cambia emojis, palabras, parejas, tamaño del puzzle, nivel y portada. Sin código.</p>
          </div>
          <Link to="/panel-crm/actividades" className="act-cta is-dark">Crear sesión</Link>
        </div>
      </section>
    </div>
  );
}

function FilterBtn({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className={`act-filter${active ? ' is-active' : ''}`}>
      {children}
    </button>
  );
}

function ActivityCard({ activity }) {
  const type = ACTIVITY_TYPES.find((t) => t.id === activity.type);
  return (
    <Link to={`/actividades/${activity.id}`} className="act-card" style={{ '--g': type?.gradient || 'linear-gradient(135deg,#004ac6,#2563eb)' }}>
      <div className="act-card-top">
        <span className="act-card-emoji">{coverEmoji(activity)}</span>
        <span className="act-card-level">{activity.level || 'Kínder'}</span>
      </div>
      <div className="act-card-body">
        <span className="act-card-type">{type?.name || activity.type}</span>
        <h3>{activity.title}</h3>
        {activity.desc ? <p>{activity.desc}</p> : null}
        <div className="act-card-foot">
          <span>⏱ {activity.minutes || 5} min</span>
          <span>·</span>
          <span>{type?.summarize?.(activity.config) || ''}</span>
        </div>
        <span className="act-card-play"><span className="material-symbols-outlined">play_arrow</span> Jugar</span>
      </div>
    </Link>
  );
}

function coverEmoji(activity) {
  const c = activity.config || {};
  if (activity.type === 'memorama') return c.items?.[0]?.emoji || '🃏';
  if (activity.type === 'columnas') return c.pairs?.[0]?.left || '🔗';
  if (activity.type === 'rompecabezas') return c.mode === 'image' ? '🧩' : c.emoji || '🧩';
  return '🎮';
}
