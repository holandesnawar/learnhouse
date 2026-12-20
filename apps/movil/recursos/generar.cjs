// Genera el icono y la pantalla de carga de la app (14/12/2026).
// Uso (desde apps/movil): node recursos/generar.cjs && npm run iconos
// Necesita Playwright (npx playwright) y sharp (viene con @capacitor/assets).
// Si llega el logo en grande (SVG o PNG de 2000 px), cámbialo en LOGO y vuelve a lanzarlo.
const { chromium } = require('playwright')
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')
const sharp = require('sharp')

;(async () => {
const aqui = __dirname
const salida = join(aqui, '..', 'assets')
mkdirSync(salida, { recursive: true })

// El logo en vectores (18/12/2026, el de la animación de entrada): nítido a
// cualquier tamaño. Es el mismo archivo que apps/web/public/nawar-logo.svg.
const logo64 = 'data:image/svg+xml;base64,' + readFileSync(join(aqui, 'logo-nawar.svg')).toString('base64')
const fuente = (f) => 'data:font/woff2;base64,' + readFileSync(join(aqui, f)).toString('base64')

const base = `
@font-face { font-family: P; src: url(${fuente('poppins-700-latin.woff2')}); font-weight: 700; }
@font-face { font-family: I; src: url(${fuente('inter-latin.woff2')}); font-weight: 100 900; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; height: 100%; }
.fondo { position: absolute; inset: 0; overflow: hidden; background: #1D0084; }
.fondo::before { content: ''; position: absolute; inset: 0;
  background:
    radial-gradient(circle at 78% 12%, rgba(77,163,255,0.55) 0%, rgba(11,109,240,0.25) 30%, transparent 58%),
    radial-gradient(circle at 12% 95%, rgba(11,109,240,0.35) 0%, transparent 50%),
    linear-gradient(160deg, #2a12a8 0%, #1D0084 48%, #140062 100%); }
.fondo::after { content: ''; position: absolute; inset: 0;
  background-image: radial-gradient(circle, rgba(255,255,255,0.07) var(--p), transparent calc(var(--p) + 0.5px));
  background-size: var(--r) var(--r);
  -webkit-mask-image: radial-gradient(circle at 50% 45%, #000 0%, rgba(0,0,0,0.55) 55%, transparent 85%); }
.arco { position: absolute; border-radius: 50%; border: var(--g) solid rgba(255,255,255,0.08); }
.logo { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); filter: drop-shadow(0 var(--s) calc(var(--s) * 3) rgba(5,0,40,0.45)); }
`

async function foto(pagina, html, ancho, alto, archivo, transparente = false) {
  await pagina.setViewportSize({ width: ancho, height: alto })
  await pagina.setContent(`<html><head><style>${base}</style></head><body${transparente ? ' style="background:transparent"' : ''}>${html}</body></html>`)
  await pagina.evaluate(() => document.fonts.ready)
  await pagina.screenshot({ path: join(salida, archivo), omitBackground: transparente })
  console.log('✓', archivo)
}

const navegador = await chromium.launch()
const pagina = await navegador.newPage({ deviceScaleFactor: 1 })

// El icono (iPhone y Android viejo): cuadrado entero, sin transparencia.
// 20/12/2026: el símbolo de la «N» con la hoja (recursos/icono-app.png, 1024 px,
// lo pasó el usuario). Va tal cual: ya trae su fondo azul de la marca.
const icono64 = 'data:image/png;base64,' + readFileSync(join(aqui, 'icono-app.png')).toString('base64')
await sharp(join(aqui, 'icono-app.png')).resize(1024, 1024).removeAlpha().png().toFile(join(salida, 'icon-only.png'))
console.log('✓ icon-only.png')
// Android (icono adaptable): el fondo con los mismos azules y, aparte, el icono
// al 72 %: así la «N» cae dentro de la zona segura (también con máscara redonda)
// y los bordes del cuadrado quedan fuera de lo que se ve.
const fondoIcono = `<div style="position:absolute;inset:0;background:
  radial-gradient(70% 55% at 50% 0%, #0b4ed0 0%, rgba(11,78,208,0) 70%),
  linear-gradient(180deg, #1620a3 0%, #1a0d90 50%, #1d0084 100%)"></div>`
await foto(pagina, fondoIcono, 1024, 1024, 'icon-background.png')
await foto(pagina, `<img src="${icono64}" style="position:absolute;left:50%;top:50%;width:737px;height:737px;transform:translate(-50%,-50%)">`, 1024, 1024, 'icon-foreground.png', true)

// La pantalla de carga (19/12/2026, app 2.1): SOLO el azul claro con luz en
// el centro, sin el logo: las letras entran luego con la animación de la
// escuela (apps/web/components/Objects/App/IntroApp.tsx, mismo lienzo de
// 2732 px y mismo degradado). Si se cambia aquí, cambiarlo allí.
const splash = `<div style="position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 45%,#2fd0ff 0%,#1c9cf2 38%,#1663d6 100%)"></div>`
await foto(pagina, splash, 2732, 2732, 'splash.png')
await foto(pagina, splash, 2732, 2732, 'splash-dark.png')

await navegador.close()

// El icono pequeño de los avisos en Android (blanco sobre transparente).
const tamanos = { mdpi: 24, hdpi: 36, xhdpi: 48, xxhdpi: 72, xxxhdpi: 96 }
for (const [d, px] of Object.entries(tamanos)) {
  const dir = join(aqui, '..', 'android', 'app', 'src', 'main', 'res', `drawable-${d}`)
  try {
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'ic_stat_nawar.png'), await sharp(join(aqui, 'nawar-badge.png')).resize(px, px).png().toBuffer())
  } catch (e) {
    console.log('sin carpeta android todavía:', e.message)
  }
}
console.log('✓ icono de los avisos de Android')
})()
