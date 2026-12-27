// Genera los PNG de la marca de la escuela (22/12/2026) a partir de los
// vectores del logo nuevo que están en public/ (nawar-marca*.svg, nawar-n*.svg).
//
// Uso, desde apps/web:  NODE_PATH=$(npm root -g) node scripts/generar-marca.cjs
// Necesita Playwright y sharp (sharp ya viene con la web).
//
// Salen sueltos en public/ y con punto en el nombre: una carpeta pasaría por
// el middleware (proxy.ts). Si se cambia el dibujo, cambiar también el nombre
// (…-2.png) en lib/brand.ts, el manifest, sw-avisos.js y emails.py: los
// navegadores y Gmail guardan la imagen vieja por su nombre.
const { chromium } = require('playwright')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const sharp = require('sharp')

const PUBLICO = join(__dirname, '..', 'public')
const AZUL = '#160E70' // el mismo azul noche que el icono de la app
const svg = (f) => 'data:image/svg+xml;base64,' + readFileSync(join(PUBLICO, f)).toString('base64')

const N = svg('nawar-n.svg')
const MARCA_OSCURO = svg('nawar-marca-oscuro.svg')

const centro = (src, ancho, extra = '') =>
  `<img src="${src}" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:${ancho}px;${extra}">`
const fondo = (extra = '') => `<div style="position:absolute;inset:0;background:${AZUL};${extra}"></div>`

;(async () => {
  const navegador = await chromium.launch()

  async function foto(archivo, html, ancho, alto, { escala = 1, transparente = false, colores = 0 } = {}) {
    const pagina = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala })
    await pagina.setContent(`<body style="margin:0;background:${transparente ? 'transparent' : '#fff'}">${html}</body>`)
    await pagina.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    let img = sharp(await pagina.screenshot({ omitBackground: transparente }))
    if (!transparente) img = img.flatten({ background: AZUL }).removeAlpha()
    img = colores
      ? img.png({ palette: true, colours: colores, dither: 1, compressionLevel: 9, effort: 10 })
      : img.png({ compressionLevel: 9, effort: 10 })
    const datos = await img.toBuffer()
    writeFileSync(join(PUBLICO, archivo), datos)
    await pagina.close()
    console.log('✓', archivo, `${ancho * escala}×${alto * escala}`, Math.round(datos.length / 1024) + ' KB')
  }

  // Los iconos: el MISMO dibujo que el icono de la app (la N a 620 de 1024,
  // apps/movil/recursos/generar.cjs), cuadrados enteros y sin transparencia.
  // Se dibujan a 1024 y se reducen, para que el pequeño también salga limpio.
  const icono = async (archivo, px, n = 620) => {
    const pagina = await navegador.newPage({ viewport: { width: 1024, height: 1024 } })
    await pagina.setContent(`<body style="margin:0">${fondo()}${centro(N, n)}</body>`)
    await pagina.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    const datos = await sharp(await pagina.screenshot())
      .resize(px, px, { kernel: 'mitchell' })
      .removeAlpha()
      .png({ compressionLevel: 9, effort: 10, palette: px >= 180, colours: 256, dither: 1 })
      .toBuffer()
    writeFileSync(join(PUBLICO, archivo), datos)
    await pagina.close()
    console.log('✓', archivo, `${px}×${px}`, (datos.length / 1024).toFixed(1) + ' KB')
  }
  // El de la pestaña, con las proporciones del favicon que pasó el usuario
  // (26/12/2026): la N ocupa algo más de la mitad del cuadro.
  await icono('nawar-pestana.png', 192, 575)
  await icono('favicon.png', 48, 575)
  await icono('nawar-icono-180.png', 180)
  await icono('nawar-icono-192.png', 192)
  await icono('nawar-icono-512.png', 512)
  // «maskable»: Android lo recorta en círculo; la N entera dentro del 80 %.
  await icono('nawar-icono-maskable-512.png', 512, 520)
  // El icono pequeño de los avisos en Android: la N en blanco sobre nada.
  await foto('nawar-aviso-96.png', centro(N, 92, 'filter:brightness(0) invert(1)'), 96, 96, { transparente: true })

  // Los nombres de antes, con el dibujo nuevo: los piden todavía las escuelas
  // ya instaladas y el sw-avisos.js viejo hasta que se ponen al día.
  for (const [viejo, nuevo] of [
    ['nawar-favicon.png', 'nawar-pestana.png'],
    ['nawar-icono-96.png', 'nawar-pestana.png'],
    ['nawar-apple-touch-icon.png', 'nawar-icono-180.png'],
    ['nawar-icon-192.png', 'nawar-icono-192.png'],
    ['nawar-icon-512.png', 'nawar-icono-512.png'],
    ['nawar-badge.png', 'nawar-aviso-96.png'],
  ]) writeFileSync(join(PUBLICO, viejo), readFileSync(join(PUBLICO, nuevo)))

  // favicon.ico: lo piden solos algunos navegadores y buscadores. Es un PNG
  // metido en la cabecera de un .ico (vale en todos los navegadores de hoy).
  const png = readFileSync(join(PUBLICO, 'favicon.png'))
  const cab = Buffer.alloc(22)
  cab.writeUInt16LE(1, 2); cab.writeUInt16LE(1, 4)
  cab.writeUInt8(48, 6); cab.writeUInt8(48, 7)
  cab.writeUInt16LE(1, 10); cab.writeUInt16LE(24, 12)
  cab.writeUInt32LE(png.length, 14); cab.writeUInt32LE(22, 18)
  writeFileSync(join(PUBLICO, 'favicon.ico'), Buffer.concat([cab, png]))

  // Los correos, al doble de tamaño. PNG porque Gmail no pinta SVG ni WebP.
  // Los tres llevan su propio azul noche dentro: si el correo se ve en modo
  // oscuro (o Gmail da la vuelta a los colores), el logo se lee igual.
  const luz =
    'background-image:radial-gradient(ellipse 420px 190px at 50% -8%, rgba(77,163,255,.36), transparent 78%),' +
    'radial-gradient(ellipse 260px 150px at 100% 110%, rgba(36,116,229,.40), transparent 70%),' +
    'radial-gradient(ellipse 260px 150px at 0% 110%, rgba(36,116,229,.28), transparent 70%);'
  // El banner que se usa hoy es nawar-correo-banner-2.png, hecho por el usuario
  // (27/12/2026): no sale de aquí. Este lo piden los correos ya enviados.
  await foto('nawar-correo-banner.png', fondo(luz) + centro(MARCA_OSCURO, 236), 600, 144, { escala: 2, colores: 256 })
  await foto('nawar-correo-franja.png', fondo() + centro(MARCA_OSCURO, 128), 136, 40, { escala: 2 })
  await foto(
    'nawar-correo-pie.png',
    `<div style="position:absolute;inset:0;border-radius:10px;background:${AZUL}"></div>` + centro(MARCA_OSCURO, 118),
    146, 50, { escala: 2, transparente: true }
  )

  await navegador.close()
})()
