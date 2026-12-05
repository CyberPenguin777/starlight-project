# Guía de despliegue

Todo Starlight Project (`sky_web/`) funciona de forma unificada en **Vercel**, incluyendo la interfaz web, los modelos 3D, las texturas y los cálculos astronómicos en Next.js Route Handlers (`/api/v1/sky`, `/api/v1/geocode`, `/api/v1/sources` y `/api/health`), sin necesidad de servidor Python externo.

## Despliegue en Vercel

1. Importa el repositorio de GitHub en **Vercel**.
2. En **Root Directory**, selecciona `sky_web`.
3. (Opcional) Define en **Environment Variables**:
   - `NEXT_PUBLIC_SITE_URL`: URL pública final de tu proyecto en Vercel (usada en los metadatos Open Graph y Twitter Card).
4. Despliega. El archivo [sky_web/vercel.json](sky_web/vercel.json) configura automáticamente:
   - `no-cache, no-store, must-revalidate` en `/sw.js`.
   - Caché `immutable` con `Accept-Ranges: bytes` en `/assets/models/optimized/` y `/assets/textures/`.
   - Cabeceras de seguridad (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`).

## Lista de verificación previa al despliegue

- Confirmar que `.env`, `.venv/`, `.DS_Store`, `__pycache__/` y `sky_web/.next/` estén excluidos en [.gitignore](.gitignore).
- Probar la compilación local antes de subir cambios:
  ```bash
  cd sky_web
  npm run build
  ```
- Comprobar tras desplegar:
  - `GET /api/health` → `{"status":"ok","runtime":"nextjs-typescript"}`
  - `GET /api/v1/sources` → estado de catálogos y texturas NASA SVS.
