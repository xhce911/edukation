import { useLocation, Link } from 'react-router-dom';
import { useLandingContent } from '../lib/landingStore';

export default function Footer() {
  const location = useLocation();
  const { footer } = useLandingContent();
  const isCRM = location.pathname.startsWith('/panel-crm');
  const isAuth = location.pathname.startsWith('/acceder');

  if (isCRM || isAuth) return null;

  const {
    brandTitle = 'Edukation',
    brandDesc = 'Plataforma educativa abierta con recursos didácticos descargables para estudiantes y docentes de Kínder, Primaria y Secundaria.',
    social = [],
    columns = [],
    contact = [],
    copyright = '© 2026 Edukation · Plataforma Educativa Abierta',
    legal = [],
  } = footer || {};

  return (
    <footer
      className="footer-full"
      style={{
        background: 'linear-gradient(180deg, var(--surface-container-lowest) 0%, var(--surface-container-low) 100%)',
        borderTop: '1px solid var(--outline-variant)',
        marginTop: 'auto',
      }}
    >
      {/* Main footer content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="container footer-stretch">
          <div
            className="footer-grid"
            style={{ padding: '48px 0 40px' }}
          >
            <div className="brand footer-brand" style={{ maxWidth: 340 }}>
              <strong className="headline-md" style={{ fontSize: 20, color: 'var(--primary)' }}>{brandTitle}</strong>
              <p style={{ color: 'var(--on-surface-variant)', lineHeight: 1.6, margin: '12px 0 0' }}>
                {brandDesc}
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                {social.map((s, i) => (
                  <span
                    key={i}
                    title={s.label}
                    role="img"
                    aria-label={s.label}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 999,
                      background: 'var(--surface-container)',
                      color: 'var(--on-surface-variant)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{s.icon}</span>
                  </span>
                ))}
              </div>
            </div>

            {columns.map((col, i) => (
              <FooterCol key={i} title={col.title} links={col.links || []} />
            ))}

            <div>
              <span className="label-lg" style={{ textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--on-surface-variant)' }}>Contacto</span>
              <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {contact.map((c, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--on-surface-variant)', fontSize: 14 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{c.icon}</span> {c.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar pinned to the footer's bottom */}
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap',
              padding: '24px 0 32px',
              borderTop: '1px solid var(--outline-variant)',
            }}
          >
            <p className="label-lg" style={{ margin: 0, color: 'var(--on-surface-variant)' }}>
              {copyright}
            </p>
            <div style={{ display: 'flex', gap: 16, fontSize: 14 }}>
              {legal.map((l, i) => (
                <a key={i} href="#" style={{ color: 'var(--on-surface-variant)', textDecoration: 'none' }}>{l.label}</a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <span className="label-lg" style={{ textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--on-surface-variant)' }}>{title}</span>
      <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {links.map((l, i) => (
          <li key={i}>
            <Link to={l.to} style={{ color: 'var(--on-surface-variant)', textDecoration: 'none', fontSize: 14 }}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}