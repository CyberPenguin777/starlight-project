# Despliegue de Starlight en Vercel

La aplicación y la API se ejecutan en Next.js. Vercel debe compilar el contenido de [sky_web](sky_web/).

## Prueba local

Desde la raíz del repositorio, instala las versiones registradas en `package-lock.json` y comprueba que la aplicación compile.

```bash
cd sky_web
npm ci
npm run build
npm start
```

Abre [la aplicación](http://localhost:3000) y comprueba que se cargue el mapa del cielo. Antes de subir cambios, revisa que [.gitignore](.gitignore) excluya los archivos de entorno y los resultados de la compilación.

## Configuración en Vercel

1. Importa el repositorio desde GitHub y selecciona `sky_web` en **Root Directory**.
2. Si ya conoces la dirección pública del sitio, asígnala a `NEXT_PUBLIC_SITE_URL` en **Environment Variables**. La aplicación la usa para generar los metadatos de los enlaces compartidos.
3. Pulsa **Deploy**. El archivo [vercel.json](sky_web/vercel.json) define las cabeceras de seguridad y las reglas de caché para los modelos y las texturas.

## Cómo comprobar el despliegue

Abre `/api/health` en el dominio publicado. La respuesta debe tener el código HTTP 200 e incluir `"status": "ok"` y `"runtime": "nextjs-typescript"`. La versión puede cambiar con cada publicación.

Si faltan datos en el mapa, consulta `/api/v1/sources` para revisar los catálogos y las texturas de NASA SVS. Si el navegador sigue mostrando una versión anterior, comprueba que la respuesta de `/sw.js` incluya `Cache-Control: no-cache, no-store, must-revalidate`.
