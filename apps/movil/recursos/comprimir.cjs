// Comprime los PNG de iconos y pantallas de carga (256 colores con tramado:
// el degradado no se nota y pesan diez veces menos). Lo lanza `npm run iconos`.
const sharp = require('sharp')
const { readdirSync, statSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

function pngs(dir) {
  let salida = []
  for (const f of readdirSync(dir)) {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) salida = salida.concat(pngs(p))
    else if (f.endsWith('.png')) salida.push(p)
  }
  return salida
}

;(async () => {
  const raiz = join(__dirname, '..')
  let antes = 0
  let despues = 0
  for (const d of ['assets', 'android/app/src/main/res', 'ios/App/App/Assets.xcassets']) {
    for (const p of pngs(join(raiz, d))) {
      // El icono de la App Store: sin tocar (Apple lo quiere sin transparencia ni paleta).
      if (p.includes('AppIcon')) continue
      const original = await sharp(p).toBuffer()
      const nuevo = await sharp(original).png({ palette: true, colors: 256, dither: 1, effort: 10, compressionLevel: 9 }).toBuffer()
      antes += original.length
      if (nuevo.length < original.length) {
        writeFileSync(p, nuevo)
        despues += nuevo.length
      } else despues += original.length
    }
  }
  // capacitor-assets deja el fondo del icono de Android con margen, y al moverlo
  // el lanzador se verían los bordes: el fondo, un color entero.
  for (const f of ['ic_launcher', 'ic_launcher_round']) {
    writeFileSync(join(raiz, 'android/app/src/main/res/mipmap-anydpi-v26', `${f}.xml`), `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground>
        <inset android:drawable="@mipmap/ic_launcher_foreground" android:inset="16.7%" />
    </foreground>
</adaptive-icon>
`)
  }
  console.log(`PNG: ${(antes / 1e6).toFixed(1)} MB → ${(despues / 1e6).toFixed(1)} MB`)
})()
