import { useEffect, useState } from 'react';
import { doc, setDoc, onSnapshot } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

/**
 * Landing page content store.
 *
 * Mirrors the same demo/Firebase pattern as `store.js`: in demo mode content is
 * persisted to localStorage; with Firebase it lives in a single `landing/content`
 * document. The CRM edits this content and the public site renders it live.
 */

const DEMO_KEY = 'edukation.landing.v1';
const DOC_PATH = 'landing/content';

export const DEFAULT_LANDING = {
  hero: {
    eyebrow: 'Plataforma Educativa Abierta',
    title: 'Recursos didácticos listos para descargar y usar en tu aula.',
    accent: 'descargar',
    subtitle:
      'Miles de materiales en PDF, Word, Excel y PowerPoint para Kínder, Primaria, Secundaria y Preparatoria. Gratuitos y organizados por nivel.',
    ctaPrimary: 'Explorar Repositorio',
    ctaSecondary: 'Ver Demo',
  },
  stats: { resources: '1500+', teachers: '300+', rating: '4.9/5' },
  categories: [
    {
      name: 'Matemáticas',
      icon: 'calculate',
      count: '450+ Docs',
      desc: 'Ejercicios prácticos, guías de álgebra, geometría y cálculo estructurados por nivel.',
    },
    {
      name: 'Ciencias Naturales',
      icon: 'science',
      count: '320+ Docs',
      desc: 'Módulos interactivos, experimentos de laboratorio y simulaciones de biología y física.',
    },
    {
      name: 'Lenguaje y Literatura',
      icon: 'menu_book',
      count: '512+ Docs',
      desc: 'Antologías de lectura, talleres de redacción creativa y guías de análisis gramatical.',
    },
  ],
  steps: [
    { n: '01', title: 'Explora por nivel', desc: 'Filtra recursos por Kínder, Primaria o Secundaria y encuentra lo que necesitas al instante.', icon: 'travel_explore' },
    { n: '02', title: 'Descarga el documento', desc: 'Cada material incluye archivos listos para usar: PDF, Word, Excel o PowerPoint.', icon: 'download_for_offline' },
    { n: '03', title: 'Úsalo en tu aula', desc: 'Aplica las guías, fichas y presentaciones para enriquecer tus clases.', icon: 'co_present' },
  ],
  testimonials: [
    { name: 'María Fernanda', role: 'Docente de Kínder', quote: 'Los recursos de lectoescritura para Kínder son justo lo que necesitaba. Súper fáciles de descargar.', avatar: 'MF' },
    { name: 'Carlos Reyes', role: 'Profesor de Primaria', quote: 'Por fin encuentro material ordenado por grado. Ahorro horas de preparación cada semana.', avatar: 'CR' },
    { name: 'Lucía Soto', role: 'Coordinadora de Secundaria', quote: 'La variedad de formatos (DOCX, XLS, PPT) hace que adaptarlos sea muy sencillo.', avatar: 'LS' },
  ],
  formats: [
    { ext: 'PDF', desc: 'Guías y fichas imprimibles para repartir en clase.' },
    { ext: 'DOCX', desc: 'Documentos editables de Word para adaptarlos.' },
    { ext: 'XLS', desc: 'Planillas de datos, rúbricas y evaluaciones.' },
    { ext: 'PPT', desc: 'Presentaciones listas para proyectar.' },
  ],
  cta: {
    title: 'Únete a la comunidad educativa',
    desc: 'Accede a recursos, programas y planes perfectos para cada nivel de tu grupo desde preescolar hasta secundaria.',
    button: 'Comenzar ahora',
  },
  footer: {
    ctaTitle: '¿Buscas material para tu aula?',
    ctaDesc: 'Explora la colección completa en un solo scroll.',
    ctaButton: 'Ir al repositorio',
    brandTitle: 'Edukation',
    brandDesc:
      'Plataforma educativa abierta con recursos didácticos descargables para estudiantes y docentes de Kínder, Primaria y Secundaria.',
    social: [
      { icon: 'groups', label: 'Comunidad docente' },
      { icon: 'mail', label: 'Escríbenos' },
      { icon: 'school', label: 'Recursos' },
    ],
    columns: [
      {
        title: 'Plataforma',
        links: [
          { label: 'Inicio', to: '/' },
          { label: 'Repositorio', to: '/#repositorio' },
          { label: 'Acceso', to: '/acceder' },
          { label: 'Categorías', to: '/#repositorio' },
        ],
      },
      {
        title: 'Niveles',
        links: [
          { label: 'Kínder', to: '/?grupo=kinder#repositorio' },
          { label: 'Primaria', to: '/?grupo=primaria#repositorio' },
          { label: 'Secundaria', to: '/?grupo=secundaria#repositorio' },
          { label: 'Preparatoria', to: '/?grupo=preparatoria#repositorio' },
        ],
      },
    ],
    contact: [
      { icon: 'mail', text: 'hola@edukation.app' },
      { icon: 'location_on', text: 'Santiago, Chile' },
      { icon: 'schedule', text: 'Lun a Vie · 9:00–18:00' },
    ],
    copyright: '© 2026 Edukation · Plataforma Educativa Abierta',
    legal: [{ label: 'Privacidad' }, { label: 'Términos' }, { label: 'Accesibilidad' }],
  },
};

function loadDemo() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* fallthrough */
  }
  return DEFAULT_LANDING;
}

export function subscribeLanding(onData, onError) {
  if (!isFirebaseConfigured) {
    const emit = () => onData(loadDemo());
    emit();
    const listener = (e) => {
      if (e.key === DEMO_KEY) emit();
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }

  const ref = doc(db, DOC_PATH);
  return onSnapshot(ref, {
    next: (snap) => onData(snap.exists() ? snap.data() : DEFAULT_LANDING),
    error: onError,
  });
}

export async function saveLanding(content) {
  if (!isFirebaseConfigured) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(content));
    return content;
  }
  await setDoc(doc(db, DOC_PATH), content, { merge: true });
  return content;
}

export function useLandingContent() {
  const [content, setContent] = useState(DEFAULT_LANDING);

  useEffect(() => {
    const unsubscribe = subscribeLanding(
      (data) => setContent({ ...DEFAULT_LANDING, ...data }),
      () => {},
    );
    return unsubscribe;
  }, []);

  return content;
}