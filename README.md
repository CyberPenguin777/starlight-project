# Starlight Project

Aplicación web astronómica creada por **CyberPenguin** (Pedro Cauich) para descubrir cómo se veía el cielo en cualquier fecha y lugar, crear cartas estelares imprimibles y explorar planetas en 3D con recursos abiertos de la NASA.

## Características principales

- **Todo en Next.js 15 (`sky_web/`):** interfaz multipágina (`/`, `/mapa`, `/luna`, `/espacio-3d`, `/acerca`) y API astronómica nativa en TypeScript (`/api/v1/sky`, `/api/v1/geocode`, `/api/v1/sources`, `/api/health`) lista para desplegar en **Vercel** en un solo servicio.
- **Scrollytelling minimalista:** portada narrativa sincronizada al desplazamiento con la Tierra y la Luna flotando sin contornos, texto cinético y ergonomía táctil que nunca bloquea el scroll vertical.
- **Cálculo astronómico local en TypeScript:** `astronomy-engine` + `tz-lookup` + catálogo Hipparcos (`8 874` estrellas hasta magnitud `6.5` en `sky_web/src/data/hipparcos.json`), 88 constelaciones IAU, eclíptica y matriz de rotación `3×3`.
- **Vía Láctea y modelos 3D de la NASA:** textura celeste *Deep Star Maps 2020* (`NASA SVS #4851`) optimizada a WebP y modelos 3D en doble carpeta (`original/` y `optimized/` comprimidos con Meshopt y WebP) para la Luna, Tierra, Saturno, Júpiter, Marte y Telescopio Espacial James Webb.
- **Creador de cartas en `/mapa` y `/luna`:** formularios minimalistas centrados con selección de lugar por búsqueda, geolocalización o mapa interactivo, cuatro estilos visuales y exportación en PNG a 300 DPI o PDF tamaño carta.
- **Explorador 3D en `/espacio-3d`:** visor interactivo con inclinación axial real de cada astro y exportación de ficha informativa en PNG.

## Estructura del proyecto

```text
Starlight_project-main/
├── .env.example
├── .gitignore
├── DEPLOYMENT.md                # Guía de despliegue unificado en Vercel
├── README.md
├── scripts/                     # Scripts reproducibles de catálogos y activos NASA
│   ├── build_star_catalog.py
│   ├── export_ts_catalog.py
│   ├── export_home_skies.mjs
│   ├── export_moon_texture.mjs
│   ├── fetch_nasa_assets.py
│   ├── fetch_nasa_models.py
│   └── generate_og_image.mjs
└── sky_web/                     # Aplicación completa Next.js (frontend + API en Vercel)
    ├── next.config.ts
    ├── package.json
    ├── vercel.json
    ├── public/assets/
    │   ├── models/original/
    │   ├── models/optimized/
    │   └── textures/
    └── src/
        ├── app/
        │   ├── api/             # Route Handlers astronómicos y geocode en TypeScript
        │   ├── mapa/
        │   ├── luna/
        │   ├── espacio-3d/
        │   └── acerca/
        ├── components/
        ├── data/                # hipparcos.json, constellations.json, celestial_curves.json
        └── lib/
```

## Ejecución local

### Prerrequisitos

- Node.js 20 o superior.

### Pasos

```bash
cd sky_web
npm install
npm run dev
```

Abre `http://localhost:3000`. No se requiere ningún servidor aparte.

## Despliegue

El repositorio está conectado a **Vercel** con `sky_web` como *Root Directory*. Consulta [DEPLOYMENT.md](DEPLOYMENT.md).

## Autoría

© 2026 Starlight by **CyberPenguin** (Pedro Cauich).
- GitHub: [github.com/CyberPenguin777](https://github.com/CyberPenguin777/)
- Instagram: [@cyberpenguin777](https://www.instagram.com/cyberpenguin777/)
- TikTok: [@cyber_penguin777](https://www.tiktok.com/@cyber_penguin777)
