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
import { db, isFirebaseConfigured } from './firebase';
import { seedMaterials } from '../data/seed';

/**
 * Data access layer for the resources collection.
 *
 * When Firebase is configured (via env vars) all operations run against the
 * `resources` collection in Firestore. Otherwise the app runs in demo mode
 * backed by seed data persisted in localStorage, so the UI can be developed
 * and previewed without any backend.
 *
 * On first load against an empty Firestore collection, the seed catalog is
 * written automatically so the example materials appear and can then be
 * edited/deleted from the CRM.
 */

const COLLECTION = 'resources';

const DEMO_KEY = 'edukation.resources.v1';

let seedPromise = null;

function ensureSeeded() {
  if (!isFirebaseConfigured) return Promise.resolve();
  if (seedPromise) return seedPromise;
  const col = collection(db, COLLECTION);
  seedPromise = getDocs(col)
    .then((snap) => {
      if (!snap.empty) return undefined;
      return Promise.all(
        seedMaterials.map((m) => {
          const data = { ...m };
          delete data.id;
          return addDoc(col, data);
        }),
      );
    })
    .catch((err) => {
      // Reset so a later load can retry (e.g. once rules are published).
      seedPromise = null;
      console.error('No se pudo sembrar Firestore:', err.message);
    });
  return seedPromise;
}

function loadDemo() {
  const raw = localStorage.getItem(DEMO_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      /* fallthrough to seed */
    }
  }
  return [...seedMaterials];
}

function saveDemo(items) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(items));
}

export function getAllResources() {
  if (!isFirebaseConfigured) {
    return Promise.resolve(loadDemo());
  }
  return ensureSeeded().then(() => {
    const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
    return getDocs(q).then((snap) =>
      snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    );
  });
}

export function getResource(id) {
  if (!isFirebaseConfigured) {
    const item = loadDemo().find((r) => r.id === id);
    return Promise.resolve(item);
  }
  return getDoc(doc(db, COLLECTION, id)).then((d) =>
    d.exists() ? { id: d.id, ...d.data() } : null,
  );
}

export function addResource(material) {
  if (!isFirebaseConfigured) {
    const items = loadDemo();
    const next = { id: `local-${Date.now()}`, ...material };
    saveDemo([next, ...items]);
    return Promise.resolve(next);
  }
  return addDoc(collection(db, COLLECTION), material).then((ref) => ({
    id: ref.id,
    ...material,
  }));
}

export function updateResource(id, patch) {
  if (!isFirebaseConfigured) {
    const items = loadDemo().map((r) =>
      r.id === id ? { ...r, ...patch } : r,
    );
    saveDemo(items);
    return Promise.resolve(items.find((r) => r.id === id));
  }
  return updateDoc(doc(db, COLLECTION, id), patch);
}

export function removeResource(id) {
  if (!isFirebaseConfigured) {
    saveDemo(loadDemo().filter((r) => r.id !== id));
    return Promise.resolve();
  }
  return deleteDoc(doc(db, COLLECTION, id));
}

export function resetDemoData() {
  localStorage.removeItem(DEMO_KEY);
  return Promise.resolve(loadDemo());
}

export function subscribeResources(onData, onError) {
  if (!isFirebaseConfigured) {
    const emit = () => onData(loadDemo());
    emit();
    const listener = (e) => {
      if (e.key === DEMO_KEY) emit();
    };
    window.addEventListener('storage', listener);
    const unsub = () => window.removeEventListener('storage', listener);
    return unsub;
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