// El fondo del certificado de finalización (28/12/2026): el diseño del usuario,
// sin lo que cambia en cada alumno (nombre, fecha, año, código y QR), que lo pone
// components/Pages/Certificate/NawarCertificateArt.tsx.
//
// Uso, desde apps/web:  NODE_PATH=$(npm root -g) node scripts/generar-certificado.cjs
// LETRAS = carpeta con las .woff2 de Poppins 800 e Inter (nawar-web/public/fonts).
// Si se cambia el dibujo, cambiarle el nombre (aquí y en lib/brand.ts).
const { chromium } = require('playwright')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const sharp = require('sharp')

const PUBLICO = join(__dirname, '..', 'public')
const svg = (f) => 'data:image/svg+xml;base64,' + readFileSync(join(PUBLICO, f)).toString('base64')
// Las firmas salen del certificado anterior, a 4000 px: la tinta pasa a transparente.
const firma = async (left, top, width, height) => {
  const tinta = await sharp(join(PUBLICO, 'nawar-certificado-fondo.png')).extract({ left, top, width, height }).flatten({ background: '#fff' }).greyscale().negate().linear(1.08, -14).raw().toBuffer()
  const png = await sharp({ create: { width, height, channels: 3, background: '#000' } }).joinChannel(tinta, { raw: { width, height, channels: 1 } }).png().toBuffer()
  return 'data:image/png;base64,' + png.toString('base64')
}
const letra = (f) => 'data:font/woff2;base64,' + readFileSync(join(process.env.LETRAS, f)).toString('base64')

const html = (rida, paul) => `<style>
@font-face{font-family:P;font-weight:800;src:url(${letra('poppins-800-latin.woff2')})}
@font-face{font-family:I;font-weight:100 900;src:url(${letra('inter-latin.woff2')})}
*{margin:0;box-sizing:border-box}body{font-family:I;color:#120a10}.h>*{position:absolute}
.h{position:relative;width:2000px;height:1414px;background:#fff;overflow:hidden}.c{left:0;right:0;text-align:center}
.f{text-align:center;font-size:37px;line-height:52px;font-weight:500}.f img{display:block;margin:0 auto -6px;height:113px}
.f i{display:block;height:2px;background:#222;width:246px;margin:0 auto 16px}.f b{display:block}</style>
<div class=h>
<svg width=2000 height=1414 style="left:0;top:0"><defs>
<linearGradient id=a><stop offset=0 stop-color="#160082"/><stop offset=.5 stop-color="#0060c9"/><stop offset=1 stop-color="#160082"/></linearGradient>
<linearGradient id=b x2=0 y2=1><stop offset=0 stop-color="#0b1f9e"/><stop offset=.5 stop-color="#0050bd"/><stop offset=1 stop-color="#160082"/></linearGradient></defs>
<path d="M1332 0H2000V44H1380Z" fill="url(#a)"/><path d="M1960 0H2000V540L1960 502Z" fill="url(#b)"/><rect y=1367 width=2000 height=47 fill="url(#a)"/>
<rect x=131 y=729 width=801 height=4 fill="url(#a)"/><rect x=1076 y=729 width=802 height=4 fill="url(#a)"/>
<g fill="#0a3fb0"><path d="M1004 707q4 20 24 24q-20 4-24 24q-4-20-24-24q20-4 24-24z"/><path d="M948 715q3 13 16 16q-13 3-16 16q-3-13-16-16q13-3 16-16z"/><path d="M1060 715q3 13 16 16q-13 3-16 16q-3-13-16-16q13-3 16-16z"/></g></svg>
<img src="${svg('nawar-n-claro.svg')}" style="left:505px;top:285px;width:990px;opacity:.04">
<img src="${svg('nawar-marca.svg')}" style="left:842px;top:100px;width:326px">
<div class=c style="top:300px;font:800 76px/96px P;letter-spacing:.02em">CERTIFICAAT VAN AFRONDING</div>
<div class=c style="top:396px;font-size:39px;line-height:58px;letter-spacing:.03em;font-weight:500">Dit certificaat verklaart dat</div>
<div class=c style="top:806px;font-size:40px;line-height:56px;font-weight:500">de cursus <b>Holandés Nawar A0-A1</b> van de Nederlandse taal</div>
<div class=f style="left:98px;top:976px;width:300px"><img src="${rida}"><i></i><b>Rida Nawar</b>Oprichter</div>
<div class=f style="left:1522px;top:976px;width:400px"><img src="${paul}"><i></i><b>Paul Plaat</b>Academisch directeur</div>
</div>`

;(async () => {
  const rida = await firma(236, 1900, 570, 226)
  const paul = await firma(3196, 1920, 556, 206)
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 2000, height: 1414 }, deviceScaleFactor: 2 })
  await p.setContent(`<body>${html(rida, paul)}</body>`)
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  const datos = await sharp(await p.screenshot()).removeAlpha().png({ compressionLevel: 9, effort: 10 }).toBuffer()
  writeFileSync(join(PUBLICO, 'nawar-certificado-finalizacion.png'), datos)
  console.log('✓', Math.round(datos.length / 1024) + ' KB')
  await b.close()
})()
