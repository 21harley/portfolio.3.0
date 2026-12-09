# Portafolio 3.0 — John Llanes

Migración a React del [portafolio 2.0](https://github.com/21harley/potafolio.2.0_html_css_js).

- **React + Vite**
- **i18next / react-i18next**: textos en `src/locales/{en,es}.json`
- **motion**: entrada de secciones, roles del inicio y filtro de proyectos
- **three.js / @react-three/fiber**: mandala de caracteres 3D de fondo (`src/components/Mandala3D.jsx`)

```bash
npm install
npm run dev      # desarrollo
npm test         # test de la lógica del tic tac toe
npm run build    # genera dist/
```

## Cloudflare

**Opción A: Workers (wrangler)**: `npx wrangler login` una vez, luego `npm run deploy`.
Config en `wrangler.jsonc` (sirve `dist/` como assets estáticos).

**Opción B: Pages conectado al repo de GitHub**:
build command `npm run build`, output directory `dist`. Node 22 (`.node-version`).

`public/_headers` aplica caché larga a los archivos con hash de `/assets/*`.
