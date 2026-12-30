import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '@atlaskit/avatar';
import Button, { IconButton } from '@atlaskit/button/new';
import ChevronDownIcon from '@atlaskit/icon/glyph/chevron-down';
import LogoutIcon from "@atlaskit/icon/glyph/sign-out";
import SettingsIcon from '@atlaskit/icon/glyph/settings';
import BoardIcon from '@atlaskit/icon/glyph/board';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { THEMES, THEME_IDS } from '../theme/themes';

/**
 * User dropdown ("subventana de usuario") for the top-right of the public
 * header. Shows the profile, shortcuts to the panel/settings and the color
 * theme picker, plus sign-out.
 */
export default function UserMenu() {
  const { user, logout } = useAuth();
  const { themeId, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div ref={rootRef} style={{ position: 'relative' }}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Opciones de usuario"
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: '4px 8px',
          borderRadius: 999,
          transition: 'background .2s',
        }}
      >
        <Avatar
          name={user?.email || 'Invitado'}
          size="small"
          appearance={user ? 'primary' : 'default'}
        />
        <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 14, color: 'var(--on-surface-variant)' }}>
          {user ? (user.email || '').split('@')[0] : 'Iniciar sesión'}
        </span>
        <IconButton
          icon={ChevronDownIcon}
          label="Abrir opciones"
          appearance="subtle"
          spacing="none"
          size="small"
          onClick={() => setOpen((o) => !o)}
        />
      </button>

      {open ? (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 59 }}
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              zIndex: 60,
              minWidth: 264,
              background: 'var(--surface-container-lowest)',
              borderRadius: 12,
              boxShadow: '0 12px 32px rgba(0,0,0,0.16)',
              padding: 8,
            }}
          >
            <div
              style={{
                padding: '12px 12px',
                borderBottom: '1px solid var(--outline-variant)',
                marginBottom: 8,
              }}
            >
              <strong style={{ fontSize: 14, color: 'var(--on-surface)', display: 'block' }}>
                {user ? user.email : 'Invitado'}
              </strong>
              <span style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>
                {user ? 'Administrador del portal' : 'Inicia sesión para administrar'}
              </span>
            </div>

            {user ? (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <MenuItem to="/panel-crm" icon={<BoardIcon size="small" label="" />} onClick={() => setOpen(false)}>
                  Mi panel
                </MenuItem>
                <MenuItem to="/panel-crm" icon={<SettingsIcon size="small" label="" />} onClick={() => setOpen(false)}>
                  Configuración
                </MenuItem>
              </div>
            ) : (
              <div style={{ padding: 12 }}>
                <Link to="/acceder" style={{ textDecoration: 'none' }} onClick={() => setOpen(false)}>
                  <Button appearance="primary" shouldFitContainer>
                    Ingresar
                  </Button>
                </Link>
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--outline-variant)', marginTop: 8, paddingTop: 8 }}>
              <span className="label-sm" style={{ display: 'block', padding: '4px 12px', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                Tema de color
              </span>
              <div style={{ display: 'flex', gap: 8, padding: '4px 12px 8px' }}>
                {THEME_IDS.map((id) => {
                  const active = themeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      title={themesLabel(id)}
                      aria-label={themesLabel(id)}
                      onClick={() => setTheme(id)}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        border: active ? '2px solid var(--primary)' : '1px solid var(--outline-variant)',
                        background: themeColor(id),
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {user ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  borderTop: '1px solid var(--outline-variant)',
                  marginTop: 4,
                  padding: '10px 12px',
                  cursor: 'pointer',
                  color: 'var(--error)',
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                <LogoutIcon size="small" label="" /> Cerrar sesión
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

function MenuItem({ to, icon, onClick, children }) {
  return (
    <Link
      to={to}
      role="menuitem"
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 12px',
        borderRadius: 8,
        textDecoration: 'none',
        color: 'var(--on-surface)',
        fontSize: 14,
        fontWeight: 500,
      }}
    >
      {icon}
      {children}
    </Link>
  );
}

function themesLabel(id) {
  return THEMES[id]?.label || id;
}

function themeColor(id) {
  return THEMES[id]?.tokens.primary || 'var(--primary)';
}