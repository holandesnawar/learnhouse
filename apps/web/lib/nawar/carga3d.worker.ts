// El hilo aparte de la «N» en 3D (carga3d.ts): dibuja sin que la escuela, que
// se está montando en el hilo principal, le dé tirones.
import { girar, montar3d } from './carga3d'

const yo = self as unknown as {
  onmessage: ((e: MessageEvent) => void) | null
  postMessage(m: string): void
}
let parar: (() => void) | null = null

yo.onmessage = (e: MessageEvent) => {
  const { tipo, lienzo, lado } = e.data || {}
  if (tipo === 'montar') {
    try {
      const dibujo = montar3d(lienzo, lado, true)
      if (!dibujo) return yo.postMessage('no')
      // El primer fotograma, de frente: la página lo enseña y pide girar.
      dibujo.pintar(0)
      yo.onmessage = (m: MessageEvent) => {
        if (m.data?.tipo === 'girar') parar = parar || girar(dibujo, lado)
      }
      requestAnimationFrame(() => yo.postMessage('lista'))
    } catch {
      yo.postMessage('no')
    }
  }
}
