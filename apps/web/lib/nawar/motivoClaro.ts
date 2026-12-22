/**
 * Por qué ha fallado una petición, para enseñárselo a un alumno (22/12/2026):
 * lo que diga la escuela («No tienes acceso…») tal cual; un corte de red o un
 * «Error 500» («Load failed» en el iPhone), con el texto de cada pantalla.
 */
export function motivoClaro(error: unknown, siNo: string): string {
  const m = String((error as any)?.message || '').trim()
  return !m || /failed to fetch|load failed|networkerror|network connection|^error \d/i.test(m) ? siNo : m
}
