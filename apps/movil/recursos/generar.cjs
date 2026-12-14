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

const LOGO = join(aqui, 'logo-nawar.webp')
// El logo, agrandado con cuidado (el que hay es de 360 px).
const logoGrande = await sharp(LOGO).resize({ width: 1800, kernel: 'lanczos3' }).png().toBuffer()
const logo64 = 'data:image/png;base64,' + logoGrande.toString('base64')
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
const fondoIcono = `<div class="fondo" style="--p:2.2px;--r:34px"></div>`
await foto(pagina, `${fondoIcono}<img class="logo" src="${logo64}" style="width:780px;--s:10px">`, 1024, 1024, 'icon-only.png')
// Android (icono adaptable): el fondo y, aparte, el logo dentro de la zona segura.
await foto(pagina, fondoIcono, 1024, 1024, 'icon-background.png')
await foto(pagina, `<img class="logo" src="${logo64}" style="width:600px;--s:8px">`, 1024, 1024, 'icon-foreground.png', true)

// La pantalla de carga: el logo y, debajo, de qué va.
const splash = (oscuro) => `<div class="fondo" style="--p:3px;--r:56px"><div class="arco" style="--g:10px;width:3600px;height:3600px;left:-430px;top:-2700px"></div></div>
<img class="logo" src="${logo64}" style="width:980px;top:46%;--s:14px">
<p style="position:absolute;left:0;right:0;top:54.5%;text-align:center;font-family:I;font-weight:500;font-size:64px;letter-spacing:0.01em;color:rgba(255,255,255,${oscuro ? 0.72 : 0.82})">Tu escuela de neerlandés</p>`
await foto(pagina, splash(false), 2732, 2732, 'splash.png')
await foto(pagina, splash(true), 2732, 2732, 'splash-dark.png')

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
