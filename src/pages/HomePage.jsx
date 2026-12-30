import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Button from '@atlaskit/button/new';
import ArrowRightIcon from '@atlaskit/icon/glyph/arrow-right';
import RepositoryView from '../components/RepositoryView';
import { useLandingContent } from '../lib/landingStore';

export default function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const content = useLandingContent();

  useEffect(() => {
    if (location.hash === '#repositorio') {
      const el = document.getElementById('repositorio');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash, location.pathname]);

  const goToRepo = () => {
    const el = document.getElementById('repositorio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <LibrarySection />

      <GamesSection navigate={navigate} />

      <CTASection content={content} navigate={goToRepo} />
    </div>
  );
}

/* ---------- Sections ---------- */

function SectionHeading({ eyebrow, title, desc, align = 'center' }) {
  return (
    <div style={{ textAlign: align, maxWidth: 640, margin: align === 'center' ? '0 auto' : 0 }}>
      <span className="label-lg" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>{eyebrow}</span>
      <h2 className="display-lg" style={{ fontSize: 30, lineHeight: 1.2, marginTop: 8 }}>{title}</h2>
      {desc ? <p className="body-lg" style={{ color: 'var(--on-surface-variant)', margin: '12px 0 0' }}>{desc}</p> : null}
    </div>
  );
}

function LibrarySection() {
  return (
    <section
      id="repositorio"
      style={{
        scrollMarginTop: 72,
        padding: '96px 0 72px',
        background: 'var(--surface-container-low)',
      }}
    >
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <SectionHeading
            align="left"
            eyebrow="Repositorio"
            title="Todos los recursos"
            desc="Busca, filtra por nivel y ordena la colección completa. Todo en una sola página."
          />
        </div>
        <RepositoryView />
      </div>
    </section>
  );
}

function GamesSection({ navigate }) {
  return (
    <section style={{ padding: '8px 0 32px', background: 'var(--surface-container-low)' }}>
      <div className="container">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
            background: '#0b1c30',
            color: '#fff',
            borderRadius: 28,
            padding: '28px 28px',
          }}
        >
          <div style={{ fontSize: 56 }} aria-hidden="true">🎮</div>
          <div style={{ flex: '1 1 260px', minWidth: 240 }}>
            <span className="label-lg" style={{ color: '#b4c5ff', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
              Nuevo · Zona de juegos
            </span>
            <h2 className="headline-md" style={{ margin: '4px 0', color: '#fff' }}>
              Actividades lúdicas para Kínder
            </h2>
            <p style={{ margin: 0, opacity: 0.85, lineHeight: 1.5 }}>
              Memorama, relación de columnas y rompecabezas con botones gigantes para tablet touch.
              Crea tus propias sesiones sin código.
            </p>
          </div>
          <Button appearance="warning" iconAfter={ArrowRightIcon} onClick={() => navigate('/actividades')}>
            Jugar ahora
          </Button>
        </div>
      </div>
    </section>
  );
}

function CTASection({ content, navigate }) {
  return (
    <section style={{ padding: '64px 0' }}>
      <div className="container">
        <div style={{ textAlign: 'center', padding: '56px 24px', borderRadius: 24, background: 'var(--primary)', color: 'var(--on-primary)' }}>
          <h2 className="display-lg" style={{ fontSize: 32, color: 'var(--on-primary)', marginBottom: 12 }}>{content.cta.title}</h2>
          <p style={{ maxWidth: 560, margin: '0 auto 24px', lineHeight: 1.6, color: 'var(--on-primary)' }}>
            {content.cta.desc}
          </p>
          <Button appearance="warning" iconAfter={ArrowRightIcon} onClick={navigate}>{content.cta.button}</Button>
        </div>
      </div>
    </section>
  );
}
