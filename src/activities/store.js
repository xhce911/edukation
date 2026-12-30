import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { seedActivities } from './seed';

/**
 * Store de actividades. Replica el patrón de `src/lib/store.js`:
 * - Sin Firebase → demo local en localStorage.
 * - Con Firebase → colección `activities` en Firestore.
 */

const COLLECTION = 'activities';
const DEMO_KEY = 'edukation.activities.v1';

let seedPromise = null;

function ensureSeeded() {
  if (!isFirebaseConfigured) return Promise.resolve();
  if (seedPromise) return seedPromise;
  const col = collection(db, COLLECTION);
  seedPromise = getDocs(col)
    .then((snap) => {
      if (!snap.empty) return undefined;
      return Promise.all(
        seedActivities.map((a) => {
          const data = { ...a };
          delete data.id;
          return addDoc(col, data);
        }),
      );
    })
    .catch((err) => {
      seedPromise = null;
      console.error('No se pudo sembrar actividades:', err.message);
    });
  return seedPromise;
}

function loadDemo() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* fallthrough */
  }
  return [...seedActivities];
}

function saveDemo(items) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(items));
}

export function resetActivitiesDemo() {
  localStorage.removeItem(DEMO_KEY);
  return Promise.resolve(loadDemo());
}

export function getAllActivities() {
  if (!isFirebaseConfigured) return Promise.resolve(loadDemo());
  return ensureSeeded().then(() => {
    const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
    return getDocs(q).then((snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function getActivity(id) {
  if (!isFirebaseConfigured) {
    return Promise.resolve(loadDemo().find((a) => a.id === id) || null);
  }
  return getDoc(doc(db, COLLECTION, id)).then((d) =>
    d.exists() ? { id: d.id, ...d.data() } : null,
  );
}

export async function addActivity(activity) {
  if (!isFirebaseConfigured) {
    const items = loadDemo();
    const next = { id: `local-act-${Date.now()}`, ...activity };
    saveDemo([next, ...items]);
    return next;
  }
  const ref = await addDoc(collection(db, COLLECTION), activity);
  return { id: ref.id, ...activity };
}

export async function updateActivity(id, patch) {
  if (!isFirebaseConfigured) {
    const items = loadDemo().map((a) => (a.id === id ? { ...a, ...patch } : a));
    saveDemo(items);
    return items.find((a) => a.id === id);
  }
  await updateDoc(doc(db, COLLECTION, id), patch);
  return { id, ...patch };
}

export async function removeActivity(id) {
  if (!isFirebaseConfigured) {
    saveDemo(loadDemo().filter((a) => a.id !== id));
    return;
  }
  await deleteDoc(doc(db, COLLECTION, id));
}

export function subscribeActivities(onData, onError) {
  if (!isFirebaseConfigured) {
    const emit = () => {
      try {
        onData(loadDemo());
      } catch (err) {
        onError?.(err);
      }
    };
    emit();
    const listener = (e) => {
      if (e.key === DEMO_KEY) emit();
    };
    const custom = () => emit();
    window.addEventListener('storage', listener);
    window.addEventListener('edukation:activities', custom);
    return () => {
      window.removeEventListener('storage', listener);
      window.removeEventListener('edukation:activities', custom);
    };
  }

  let unsubscribe = null;
  let cancelled = false;
  ensureSeeded().then(() => {
    if (cancelled) return;
    const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
    unsubscribe = onSnapshot(q, {
      next: (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      error: onError,
    });
  });
  return () => {
    cancelled = true;
    if (unsubscribe) unsubscribe();
  };
}

export function notifyActivitiesChanged() {
  window.dispatchEvent(new Event('edukation:activities'));
}
