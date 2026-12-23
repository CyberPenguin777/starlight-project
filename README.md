# Starlight Project

¿Cómo se veía el cielo la noche de tu cumpleaños? Elige un lugar y una fecha para crear una carta estelar imprimible. La aplicación calcula las posiciones de los astros en el navegador con `astronomy-engine` y usa el catálogo Hipparcos para ubicar las estrellas.

[Abrir Starlight Project](https://starlight-project-jhc2-peach.vercel.app/)

Este enlace abre la versión de Vercel. Si usas una instancia gratuita de Render, la primera carga tras un periodo de inactividad puede tardar cerca de un minuto.

| Mapa estelar | Carta lunar |
| :---: | :---: |
| [![Mapa estelar](docs/capturas/mapa.png)](https://starlight-project-jhc2-peach.vercel.app/mapa) | [![Carta lunar](docs/capturas/luna.png)](https://starlight-project-jhc2-peach.vercel.app/luna) |

## Exploración del cielo

En `/mapa` puedes ajustar la carta a la hora local. La ruta `/luna` muestra la fase lunar de la fecha elegida. Para observar la inclinación del eje de cada planeta, abre `/espacio-3d`.

El visor usa modelos de la NASA y la textura de *Deep Star Maps 2020* (NASA SVS 4851).

## Ejecución local

Usa Node.js 20 o posterior.

```bash
cd sky_web
npm install
npm run dev
```

Abre `http://localhost:3000`. No se requiere ningún servidor aparte.

## Despliegue

El repositorio está conectado a **Vercel** con `sky_web` como *Root Directory*. Consulta [DEPLOYMENT.md](DEPLOYMENT.md).

## Autoría

Copyright 2026 Starlight by **CyberPenguin** (Pedro Cauich).
- GitHub: [github.com/CyberPenguin777](https://github.com/CyberPenguin777/)
- Instagram: [@cyberpenguin777](https://www.instagram.com/cyberpenguin777/)
- TikTok: [@cyber_penguin777](https://www.tiktok.com/@cyber_penguin777)
