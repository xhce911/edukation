/**
 * Módulo abierto de actividades lúdicas.
 *
 * Para agregar un juego nuevo:
 *  1. Crea el componente en `src/activities/games/MiJuego.jsx`
 *     con firma `({ config, onProgress, onWin })`.
 *  2. Registra el tipo aquí abajo en ACTIVITY_TYPES con
 *     `defaultConfig()`, `validate()` y `summarize()`.
 *  3. El hub, el player y el builder del CRM lo toman
 *     automáticamente — no hay que tocar rutas.
 *
 * Todos los juegos están pensados para touch (Chrome en tablet):
 * targets >= 64px, `touch-action: manipulation`, sin drag fino
 * obligatorio (todo se puede resolver con toques).
 */

export const EMOJI_PRESETS = {
  animales: ['🐶', '🐱', '🦁', '🐸', '🐵', '🐰', '🐼', '🦄', '🐝', '🦋', '🐢', '🐙'],
  frutas: ['🍎', '🍌', '🍇', '🍓', '🍊', '🥑', '🍉', '🍒', '🥝', '🍍', '🥭', '🫐'],
  figuras: ['🔴', '🟡', '🔵', '🟢', '⭐', '❤️', '🔷', '🔶', '🟣', '⬛', '⚪', '🔺'],
  naturaleza: ['🌞', '🌙', '⭐', '🌈', '☁️', '🌧️', '❄️', '🌊', '🌳', '🌸', '🍁', '🌵'],
  letras: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'],
  numeros: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
};

export const EMOJI_QUICK_PICK = [
  ...EMOJI_PRESETS.animales.slice(0, 8),
  ...EMOJI_PRESETS.frutas.slice(0, 8),
  ...EMOJI_PRESETS.figuras.slice(0, 8),
  ...EMOJI_PRESETS.naturaleza.slice(0, 8),
];

export const ACTIVITY_TYPES = [
  {
    id: 'memorama',
    name: 'Memorama',
    tagline: 'Encuentra las parejas',
    desc: 'Voltea las cartas y encuentra cada par. Ideal para memoria y vocabulario.',
    icon: 'playing_cards',
    gradient: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)',
    softBg: '#ede9fe',
    accent: '#6d28d9',
    minAge: '3+',
    mechanics: 'Toca para voltear · 2 cartas por turno',
    defaultConfig: () => ({
      items: [
        { emoji: '🐶', label: 'Perro' },
        { emoji: '🐱', label: 'Gato' },
        { emoji: '🦁', label: 'León' },
        { emoji: '🐸', label: 'Rana' },
        { emoji: '🐵', label: 'Mono' },
        { emoji: '🐰', label: 'Conejo' },
      ],
      showLabels: true,
    }),
    validate: (config) => {
      const items = Array.isArray(config?.items) ? config.items.filter((i) => i?.emoji) : [];
      if (items.length < 2) return 'Agrega al menos 2 parejas.';
      if (items.length > 8) return 'Máximo 8 parejas para kínder.';
      return null;
    },
    summarize: (config) => {
      const n = Array.isArray(config?.items) ? config.items.length : 0;
      return `${n} parejas`;
    },
  },
  {
    id: 'columnas',
    name: 'Relación de columnas',
    tagline: 'Une cada cosa con su pareja',
    desc: 'Toca un elemento de la izquierda y luego su pareja de la derecha. Sin arrastrar: puro toque.',
    icon: 'compare_arrows',
    gradient: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
    softBg: '#d1fae5',
    accent: '#047857',
    minAge: '4+',
    mechanics: 'Toca izquierda → toca derecha',
    defaultConfig: () => ({
      leftTitle: 'Dibujo',
      rightTitle: 'Palabra',
      pairs: [
        { left: '🐶', right: 'Perro' },
        { left: '🐱', right: 'Gato' },
        { left: '🍎', right: 'Manzana' },
        { left: '🌞', right: 'Sol' },
      ],
    }),
    validate: (config) => {
      const pairs = Array.isArray(config?.pairs)
        ? config.pairs.filter((p) => p?.left && p?.right)
        : [];
      if (pairs.length < 2) return 'Agrega al menos 2 parejas.';
      if (pairs.length > 6) return 'Máximo 6 parejas para kínder.';
      const rights = pairs.map((p) => p.right.trim().toLowerCase());
      if (new Set(rights).size !== rights.length) return 'Las opciones de la derecha no deben repetirse.';
      return null;
    },
    summarize: (config) => {
      const n = Array.isArray(config?.pairs) ? config.pairs.length : 0;
      return `${n} relaciones`;
    },
  },
  {
    id: 'rompecabezas',
    name: 'Rompecabezas',
    tagline: 'Arma la imagen tocando',
    desc: 'Toca dos piezas para intercambiarlas u ordena deslizando al hueco. Con imagen o mosaico de emoji.',
    icon: 'extension',
    gradient: 'linear-gradient(135deg, #ea580c 0%, #db2777 100%)',
    softBg: '#ffedd5',
    accent: '#c2410c',
    minAge: '3+',
    mechanics: 'Toca 2 piezas para cambiarlas',
    defaultConfig: () => ({
      size: 3,
      mode: 'emoji',
      emoji: '🦁',
      image: '',
      title: 'El león',
    }),
    validate: (config) => {
      const size = Number(config?.size);
      if (![2, 3].includes(size)) return 'El tamaño debe ser 2 (4 piezas) o 3 (9 piezas).';
      if (config?.mode === 'image' && !config?.image?.trim()) return 'Pega la URL de una imagen o cambia a modo emoji.';
      if (config?.mode !== 'image' && !config?.emoji?.trim()) return 'Elige un emoji para el mosaico.';
      return null;
    },
    summarize: (config) => {
      const size = Number(config?.size) === 2 ? '2×2 · 4 piezas' : '3×3 · 9 piezas';
      return config?.mode === 'image' ? `${size} · con foto` : `${size} · ${config?.emoji || 'emoji'}`;
    },
  },
];

export const ACTIVITY_TYPE_MAP = Object.fromEntries(ACTIVITY_TYPES.map((t) => [t.id, t]));

export function getActivityType(id) {
  return ACTIVITY_TYPE_MAP[id] || null;
}

// Dificultad sugerida por edad / nivel (solo etiqueta, no bloquea).
export const ACTIVITY_LEVELS = ['Kínder 1º', 'Kínder 2º', 'Kínder 3º', 'Primaria 1º'];
