import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import TextField from '@atlaskit/textfield';
import Button from '@atlaskit/button/new';
import SectionMessage from '@atlaskit/section-message';
import Field from '@atlaskit/form/Field';
import { useAuth } from '../auth/AuthContext';

export default function LoginPage() {
  const { user, login, register, demoMode } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) {
    return (
      <div style={{ maxWidth: 440, margin: '0 auto', paddingTop: 40, textAlign: 'center' }}>
        <p className="headline-md" style={{ marginBottom: 16 }}>Ya tienes sesión iniciada</p>
        <Button appearance="primary" onClick={() => navigate('/panel-crm')}>
          Ir al Panel CRM
        </Button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Completa el correo y la contraseña.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password);
      }
      navigate('/panel-crm');
    } catch (err) {
      setError(err.message || 'Ocurrió un error.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'var(--background)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'var(--surface-container-lowest)',
          borderRadius: 16,
          padding: 32,
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 className="headline-md" style={{ fontSize: 28, marginBottom: 8 }}>
            {mode === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', margin: 0 }}>
            {mode === 'login'
              ? 'Inicia sesión para acceder al panel de administración.'
              : 'Regístrate para administrar el repositorio.'}
          </p>
        </div>

        {demoMode ? (
          <div style={{ marginBottom: 16 }}>
            <SectionMessage appearance="info" title="Modo demo">
              Sin Firebase configurado. Puedes registrarte y usando el correo/contraseña en esta sesión.
            </SectionMessage>
          </div>
        ) : null}

        {error ? (
          <div style={{ marginBottom: 16 }}>
            <SectionMessage appearance="error" title={error} />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field label="Correo electrónico" isRequired>
            {({ fieldProps }) => (
              <TextField
                {...fieldProps}
                type="email"
                placeholder="usuario@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            )}
          </Field>
          <Field label="Contraseña" isRequired>
            {({ fieldProps }) => (
              <TextField
                {...fieldProps}
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            )}
          </Field>
          <Button
            type="submit"
            appearance="primary"
            shouldFitContainer
            isLoading={busy}
          >
            {mode === 'login' ? 'Iniciar sesión' : 'Registrarse'}
          </Button>
        </form>

        <p
          style={{
            textAlign: 'center',
            marginTop: 16,
            color: 'var(--on-surface-variant)',
          }}
        >
          {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary)',
              fontWeight: 600,
              cursor: 'pointer',
              font: 'inherit',
            }}
          >
            {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
          </button>
        </p>

        <div style={{ textAlign: 'center' }}>
          <Link to="/" style={{ color: 'var(--on-surface-variant)', fontSize: 14 }}>
            ← Volver al sitio
          </Link>
        </div>
      </div>
    </div>
  );
}