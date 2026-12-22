/**
 * La extensión de una nota de voz según lo que grabó el navegador (22/12/2026):
 * Safari y el iPhone graban mp4, Chrome webm. Subir un mp4 llamado «.webm»
 * hacía que la escuela lo sirviera como webm, y así puede no sonar.
 */
export function extensionAudio(tipo: string): string {
  const t = (tipo || '').toLowerCase()
  if (t.includes('mp4') || t.includes('aac') || t.includes('m4a')) return 'm4a'
  if (t.includes('ogg')) return 'ogg'
  if (t.includes('mpeg')) return 'mp3'
  return 'webm'
}

/** La nota de voz como archivo, con su nombre («nota-de-voz-12s.m4a»). */
export function archivoDeVoz(audio: Blob, segundos: number): File {
  return new File([audio], `nota-de-voz-${segundos}s.${extensionAudio(audio.type)}`, { type: audio.type || 'audio/webm' })
}
