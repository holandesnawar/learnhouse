// Genera el icono y la pantalla de carga de la app (14/12/2026).
// Uso (desde apps/movil): node recursos/generar.cjs && npm run iconos
// Necesita Playwright (npx playwright) y sharp (viene con @capacitor/assets).
// Con otro logo: cambiar recursos/nawar-n.svg y volver a lanzarlo.
const { chromium } = require('playwright')
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')
const sharp = require('sharp')

;(async () => {
const aqui = __dirname
const salida = join(aqui, '..', 'assets')
mkdirSync(salida, { recursive: true })

// El logo nuevo (22/12/2026): la «N» para fondo oscuro, en vectores. Viene del
// zip del logo (05-solo-la-N). El de siempre se quitó de la app ese día.
const n64 = 'data:image/svg+xml;base64,' + readFileSync(join(aqui, 'nawar-n.svg')).toString('base64')
const AZUL = '#160E70'

const base = `
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; height: 100%; }
.fondo { position: absolute; inset: 0; background: ${AZUL}; }
.logo { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); }
`

async function foto(pagina, html, ancho, alto, archivo, transparente = false) {
  await pagina.setViewportSize({ width: ancho, height: alto })
  await pagina.setContent(`<html><head><style>${base}</style></head><body${transparente ? ' style="background:transparent"' : ''}>${html}</body></html>`)
  await pagina.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await pagina.screenshot({ path: join(salida, archivo), omitBackground: transparente })
  console.log('✓', archivo)
}

const navegador = await chromium.launch()
const pagina = await navegador.newPage({ deviceScaleFactor: 1 })

const fondo = '<div class="fondo"></div>'
const n = (px) => `<img class="logo" src="${n64}" style="width:${px}px">`

// El icono (iPhone y Android viejo): cuadrado entero, sin transparencia. El
// mismo dibujo que el icono de la ficha de Google Play (512 px, la N a 300).
await foto(pagina, fondo + n(620), 1024, 1024, 'icon-only.png')
// Android (icono adaptable): el fondo y, aparte, la N dentro de la zona segura.
await foto(pagina, fondo, 1024, 1024, 'icon-background.png')
await foto(pagina, n(600), 1024, 1024, 'icon-foreground.png', true)

// La pantalla de carga (22/12/2026, app 2.2): azul noche con la N en el centro.
// La animación de la escuela (apps/web/components/Objects/App/IntroApp.tsx)
// empieza justo en esta imagen: mismo lienzo de 2732 px, mismo color y la N a
// 320 px (N_NATIVA). El dibujo ocupa 216,5 de los 232,24 del encuadre.
const N_NATIVA = 320
const splash = fondo + n((N_NATIVA * 232.24) / 216.5)
await foto(pagina, splash, 2732, 2732, 'splash.png')
await foto(pagina, splash, 2732, 2732, 'splash-dark.png')

const res = join(aqui, '..', 'android', 'app', 'src', 'main', 'res')
// Android 12 en adelante: la pantalla de carga del sistema es un color y un
// dibujo de 288 dp (values/styles.xml). La N mide ahí unos 104 dp, lo mismo
// que la N de la entrada en un móvil normal.
mkdirSync(join(res, 'drawable-nodpi'), { recursive: true })
await foto(pagina, n((1152 * 104) / 288), 1152, 1152, 'splash-icono.png', true)
writeFileSync(join(res, 'drawable-nodpi', 'splash_icono.png'), await sharp(join(salida, 'splash-icono.png')).png({ compressionLevel: 9 }).toBuffer())

// El icono pequeño de los avisos: la N entera en blanco.
await foto(pagina, `<img class="logo" src="${n64}" style="width:92px;filter:brightness(0) invert(1)">`, 96, 96, 'aviso.png', true)

await navegador.close()

// El icono pequeño de los avisos en Android (blanco sobre transparente).
const tamanos = { mdpi: 24, hdpi: 36, xhdpi: 48, xxhdpi: 72, xxxhdpi: 96 }
for (const [d, px] of Object.entries(tamanos)) {
  const dir = join(res, `drawable-${d}`)
  try {
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'ic_stat_nawar.png'), await sharp(join(salida, 'aviso.png')).resize(px, px).png().toBuffer())
  } catch (e) {
    console.log('sin carpeta android todavía:', e.message)
  }
}
console.log('✓ icono de los avisos de Android')
})()
