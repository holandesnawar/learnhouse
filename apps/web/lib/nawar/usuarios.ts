/** Los roles de fábrica (en inglés) con el nombre y lo que puede hacer cada
 *  uno. Test en `__tests__/usuarios.test.ts`. */
export const NOMBRE_ROL: Record<string, { nombre: string; que: string }> = {
  Admin: { nombre: 'Administrador', que: 'Lo verá y lo podrá cambiar TODO: el dinero, los alumnos y los ajustes.' },
  Maintainer: { nombre: 'Moderador', que: 'Podrá cambiar los cursos y las cuentas, y moderar la comunidad.' },
  Instructor: { nombre: 'Instructor', que: 'Es un rol antiguo: para dar clase, usa «Profe».' },
  Profe: { nombre: 'Profe', que: 'Verá las clases y a los alumnos, sin ventas ni dinero.' },
  Closer: { nombre: 'Closer', que: 'Verá Ventas y la escuela como un alumno, sin dinero.' },
  User: { nombre: 'Alumno', que: 'Verá la escuela como un alumno y saldrá en Progreso.' },
}

export const nombreDeRol = (n: string) => NOMBRE_ROL[n]?.nombre ?? n

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** «7 dic 2026». Las fechas del servidor llevan a veces un espacio en vez de la
 *  T, que Safari no entiende. */
export function fechaCorta(t: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t || '')
  return m ? `${+m[3]} ${MESES[+m[2] - 1]} ${m[1]}` : '—'
}
