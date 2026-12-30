import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import UserMenu from './UserMenu';

export default function Header() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  const isCRM = location.pathname.startsWith('/panel-crm');
  const showAuth = location.pathname !== '/acceder';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (isCRM) return null;

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        height: 64,
        background: 'color-mix(in srgb, var(--surface-container-lowest) 82%, transparent)',
        backdropFilter: 'blur(12px)',
        boxShadow: scrolled ? '0 6px 24px -8px rgba(0,45,120,0.14)' : '0 1px 8px rgba(0,0,0,0.04)',
        borderBottom: scrolled ? '1px solid var(--outline-variant)' : '1px solid transparent',
        transition: 'box-shadow .3s, border-color .3s',
      }}
    >
      <div
        className="container"
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            textDecoration: 'none',
          }}
        >
          <span
            className="headline-md"
            style={{ fontSize: 22, color: 'var(--primary)', letterSpacing: '-0.02em' }}
          >
            <strong>Edukation</strong>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Navegación principal">
          <NavLink to="/#repositorio" label="Repositorio" />
          <NavLink to="/actividades" label="🎮 Actividades" />
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link
            to="/actividades"
            className="header-menu-toggle"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              textDecoration: 'none',
              fontWeight: 800,
              color: 'var(--primary)',
              fontSize: 15,
              padding: '8px 12px',
              borderRadius: 999,
              background: 'var(--primary-container)',
            }}
          >
            🎮 Jugar
          </Link>
          {showAuth ? <UserMenu /> : null}
        </div>
      </div>
    </header>
  );
}

function NavLink({ to, label }) {
  const location = useLocation();
  const active = location.pathname.startsWith('/actividades');
  const isAct = to.startsWith('/actividades');
  return (
    <Link
      to={to}
      style={{
        textDecoration: 'none',
        fontWeight: 700,
        fontSize: 15,
        color: isAct && active ? '#fff' : 'var(--on-surface-variant)',
        background: isAct ? (active ? 'var(--primary)' : 'var(--primary-container)') : 'transparent',
        padding: '8px 16px',
        borderRadius: 999,
      }}
    >
      {label}
    </Link>
  );
}
