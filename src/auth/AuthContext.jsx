import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';

const AuthContext = createContext(null);

const USER_KEY = 'edukation.user';
const ACCOUNTS_KEY = 'edukation.accounts';

function readAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || [];
  } catch {
    return [];
  }
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

/**
 * Auth provider.
 *
 * - With Firebase configured: uses Firebase Auth (email/password).
 * - Otherwise: demo mode backed by localStorage so login/register work locally
 *   without any backend.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (isFirebaseConfigured ? null : readStoredUser()));
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    return onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({ email: firebaseUser.email, uid: firebaseUser.uid });
      } else {
        setUser(null);
      }
      setLoading(false);
    });
  }, []);

  const login = useCallback(async (email, password) => {
    if (isFirebaseConfigured) {
      await signInWithEmailAndPassword(auth, email, password);
      return;
    }
    // Demo mode: allow any registered account, or create one on first login.
    const accounts = readAccounts();
    const match = accounts.find((a) => a.email === email && a.password === password);
    if (!match) {
      throw new Error('Credenciales inválidas. Regístrate primero.');
    }
    setUser({ email, uid: email });
    localStorage.setItem(USER_KEY, JSON.stringify({ email }));
  }, []);

  const register = useCallback(async (email, password) => {
    if (isFirebaseConfigured) {
      await createUserWithEmailAndPassword(auth, email, password);
      return;
    }
    const accounts = readAccounts();
    if (accounts.some((a) => a.email === email)) {
      throw new Error('Ya existe una cuenta con ese correo.');
    }
    accounts.push({ email, password });
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    setUser({ email });
    localStorage.setItem(USER_KEY, JSON.stringify({ email }));
  }, []);

  const logout = useCallback(async () => {
    if (isFirebaseConfigured) {
      await signOut(auth);
      return;
    }
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    demoMode: !isFirebaseConfigured,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- context + hook pattern
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}