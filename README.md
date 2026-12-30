# Edukation

Plataforma de recursos didácticos construida con **React + Vite**, componentes UI de **Atlassian (Atlaskit)** y **Firebase** (Firestore + Hosting). Reconstruye el prototipo `horizonte_educativo_plataforma_de_recursos_did_cticos.html` como una aplicación real y desplegable.

## Stack

- [React 18](https://react.dev) + [Vite](https://vitejs.dev)
- [React Router v6](https://reactrouter.com) (SPA)
- [Atlaskit](https://atlassian.design/components) — `@atlaskit/button`, `textfield`, `modal-dialog`, `dynamic-table`, `lozenge`, `pagination`, `spinner`, `section-message`, `form`, `avatar`, `icon`
- [Firebase](https://firebase.google.com) — Firestore (datos) + Hosting (deploy), Auth (preparado)

## Estructura

```
edukation/
├── public/
├── scripts/seed-firestore.mjs   # siembra la colección resources en Firestore
├── src/
│   ├── components/              # Header, Footer, AppShell, MaterialCard
│   ├── data/seed.js             # catálogo inicial (modo demo / siembra)
│   ├── lib/
│   │   ├── firebase.js          # init de Firebase desde variables de entorno
│   │   └── store.js             # capa de datos (Firestore o demo local)
│   ├── pages/
│   │   ├── HomePage.jsx         # Inicio (hero + categorías)
│   │   ├── RepositorioPage.jsx  # Búsqueda, filtros, grilla, paginación
│   │   ├── MaterialDetallePage.jsx
│   │   └── CRMAdminPage.jsx     # Panel admin (CRUD de materiales)
│   ├── styles/index.css         # Tokens + estilos de la marca
│   ├── App.jsx                  # Rutas
│   └── main.jsx
├── firebase.json                # Hosting + rewrites SPA
├── firestore.rules              # Reglas de seguridad
├── .firebaserc
└── vite.config.js
```

## Arranque local

```bash
npm install --legacy-peer-deps
npm run dev
```

> `--legacy-peer-deps` es necesario porque algunos paquetes de Atlaskit declaran rangos de peer dependencies antiguos.

### Modo demo vs. Firebase

- **Sin configuración**: la app corre en *modo demo* usando los datos de `src/data/seed.js` persistidos en `localStorage`. Perfecto para desarrollo sin backend.
- **Con Firebase**: copia `.env.example` a `.env.local` y completa las credenciales de tu proyecto Firebase. Al recargar, la app se conecta a Firestore automáticamente (`src/lib/firebase.js`).

## Despliegue a Firebase Hosting

```bash
# 1. Instala la CLI de Firebase (si no la tienes)
npm install -g firebase-tools

# 2. Inicia sesión y vincula el proyecto (una vez)
firebase login
firebase use portafolio-52798   # proyecto definido en .firebaserc

# 3. Crea el sitio de hosting "eduktiva" (genera eduktiva.web.app) — solo la primera vez
firebase hosting:sites:create eduktiva

# 4. Asocia el target "eduktiva" del hosting al sitio creado (una vez)
firebase target:apply hosting eduktiva eduktiva

# 5. Compila y publica en el dominio eduktiva.web.app
npm run deploy
```

> El proyecto está preconfigurado para desplegar en el sitio de hosting **`eduktiva`** (dominio `eduktiva.web.app`). La credenciales de Firebase están en `.env.local` (no se suben al repo). Si prefieres el subdominio por defecto del proyecto (`portafolio-52798.web.app`), quita el `"target"` de `firebase.json`.

El hosting usa un *rewrite* `** → /index.html` (`firebase.json`) para que el enrutador SPA funcione en rutas como `/repositorio` o `/material/:id`.

### Configurar Firestore

1. Crea una base de datos en el console de Firebase (modo producción recomendado).
2. Publica las reglas de seguridad:
   ```bash
   npm run deploy:firestore
   ```
   (`firestore.rules`: lectura pública del catálogo, escrituras solo con `request.auth != null`.)
3. (Opcional) Siembra el catálogo inicial:
   ```bash
   GOOGLE_APPLICATION_CREDENTIALS=/ruta/a/serviceAccount.json npm run seed
   ```

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila a `dist/` |
| `npm run preview` | Sirve `dist/` localmente |
| `npm run lint` | ESLint |
| `npm run seed` | Siembra Firestore (requiere credenciales admin) |
| `npm run deploy` | Build + `firebase deploy --only hosting` |
