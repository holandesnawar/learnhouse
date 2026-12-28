/**
 * La sala de profes (08/11/2026): el equipo, su tablero de tareas y el manual.
 * La API está en apps/api/src/routers/equipo.py y la explicación entera en
 * apps/api/src/services/equipo/equipo.py.
 */
import { getAPIUrl } from '@services/config/config'

export type EstadoTareaEquipo = 'por-hacer' | 'en-curso' | 'hecho'

export interface Miembro {
  id: number
  nombre: string
  rol: string
  avatar: string
}

export interface TareaEquipo {
  id: number
  titulo: string
  notas: string
  estado: EstadoTareaEquipo
  prioridad: 'normal' | 'alta'
  fecha: string
  asignado_id: number
  asignado: string
  course_uuid: string
  orden: number
  creado_por_id: number
  creado_por: string
  created_at: string
  updated_at: string
  done_at: string
}

export type LecturaProceso = '' | 'pendiente' | 'leido' | 'cambiado'

export interface AsignadoProceso {
  id: number
  nombre: string
  /** Solo lo recibe el administrador. */
  estado?: LecturaProceso
  leido_at?: string
  asignado_at?: string
}

/** Una página del manual = un proceso del equipo (24/11/2026). */
export interface DocManual {
  id: number
  titulo: string
  seccion: string
  texto: string
  orden: number
  creado_por: string
  actualizado_por: string
  created_at: string
  updated_at: string
  resumen?: string
  /** '' = todo el equipo · 'asignados' = solo las personas asignadas. */
  visible?: '' | 'asignados'
  cambiado_at?: string
  /** Asignado a quien lo mira. */
  mio?: boolean
  lectura?: LecturaProceso
  leido_at?: string
  asignados?: AsignadoProceso[]
}

/** El tema de la semana de la sala de profes (03/12/2026). */
export interface TemaDeSemana {
  /** El tema del banco del que sale; 0 si se escribió a mano. */
  tema_id?: number
  semana: string
  tema: string
  nota: string
  por: string
}

export interface TemasSala {
  este_lunes: string
  siguiente_lunes: string
  actual: TemaDeSemana | null
  siguiente: TemaDeSemana | null
}

export interface SalaProfesDatos {
  tema_semana?: TemasSala | null
  yo: { id: number; admin: boolean }
  miembros: Miembro[]
  tareas: TareaEquipo[]
  manual: DocManual[]
  /** Todo el equipo, closers incluidos: para asignar procesos. */
  todo_el_equipo?: Miembro[]
}

const base = () => `${getAPIUrl()}equipo`

async function pedir<T>(url: string, token: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include',
    cache: 'no-store',
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) {
    const detalle = datos && typeof datos.detail === 'string' ? datos.detail : `Error ${res.status}`
    throw new Error(detalle)
  }
  return datos as T
}

export const guardarTemaSemana = (orgId: number, datos: { semana: string; tema: string; nota: string }, token: string) =>
  pedir<TemasSala>(`${base()}/org/${orgId}/tema-semana`, token, 'PUT', datos)

export const getSalaProfes = (orgId: number, token: string) => pedir<SalaProfesDatos>(`${base()}/org/${orgId}`, token)

export type CambioTarea = Partial<Pick<TareaEquipo, 'titulo' | 'notas' | 'estado' | 'prioridad' | 'fecha' | 'asignado_id' | 'course_uuid' | 'orden'>>

export const crearTareaEquipo = (orgId: number, datos: CambioTarea, token: string) =>
  pedir<TareaEquipo>(`${base()}/org/${orgId}/tareas`, token, 'POST', datos)
export const cambiarTareaEquipo = (orgId: number, id: number, datos: CambioTarea, token: string) =>
  pedir<TareaEquipo>(`${base()}/org/${orgId}/tareas/${id}`, token, 'PUT', datos)
export const borrarTareaEquipo = (orgId: number, id: number, token: string) =>
  pedir<{ ok: boolean }>(`${base()}/org/${orgId}/tareas/${id}`, token, 'DELETE')

export type CambioDoc = Partial<Pick<DocManual, 'titulo' | 'seccion' | 'texto' | 'orden' | 'resumen' | 'visible'>> & { asignados?: number[] }

export const crearDoc = (orgId: number, datos: CambioDoc, token: string) => pedir<DocManual>(`${base()}/org/${orgId}/manual`, token, 'POST', datos)
export const cambiarDoc = (orgId: number, id: number, datos: CambioDoc, token: string) =>
  pedir<DocManual>(`${base()}/org/${orgId}/manual/${id}`, token, 'PUT', datos)
export const borrarDoc = (orgId: number, id: number, token: string) => pedir<{ ok: boolean }>(`${base()}/org/${orgId}/manual/${id}`, token, 'DELETE')
export const plantillaManual = (orgId: number, token: string) =>
  pedir<{ manual: DocManual[] }>(`${base()}/org/${orgId}/manual/plantilla`, token, 'POST', {})

// ── Procesos del equipo (24/11/2026): todo el equipo, closers incluidos ──

export interface ProcesosDatos {
  yo: { id: number; admin: boolean; closer: boolean; nombre: string }
  miembros: Miembro[]
  procesos: DocManual[]
}

export const getProcesos = (orgId: number, token: string) => pedir<ProcesosDatos>(`${base()}/org/${orgId}/procesos`, token)
export const marcarLeido = (orgId: number, id: number, leido: boolean, token: string) =>
  pedir<DocManual>(`${base()}/org/${orgId}/procesos/${id}/leido`, token, leido ? 'POST' : 'DELETE', leido ? {} : undefined)

// Carpetas de Procesos creadas a mano (16/12/2026): vacías incluidas.
export type CarpetasDatos = { carpetas: string[]; procesos?: DocManual[] }
export const getCarpetasProcesos = (orgId: number, token: string) =>
  pedir<CarpetasDatos>(`${base()}/org/${orgId}/procesos/carpetas`, token)
export const crearCarpetaProceso = (orgId: number, ruta: string, token: string) =>
  pedir<CarpetasDatos>(`${base()}/org/${orgId}/procesos/carpetas`, token, 'POST', { ruta })
export const renombrarCarpetaProceso = (orgId: number, de: string, a: string, token: string) =>
  pedir<CarpetasDatos>(`${base()}/org/${orgId}/procesos/carpetas`, token, 'PUT', { de, a })
export const borrarCarpetaProceso = (orgId: number, ruta: string, token: string) =>
  pedir<CarpetasDatos>(`${base()}/org/${orgId}/procesos/carpetas?ruta=${encodeURIComponent(ruta)}`, token, 'DELETE')

/* Seguimiento de cada alumno, semana a semana (03/12/2026). Lo escriben los
 * administradores y lo leen ellos y el monitor. Servidor:
 * apps/api/src/services/equipo/seguimiento_alumnos.py. */
export type EstadoSeguimiento = '' | 'bien' | 'regular' | 'atencion'
export type NotaSeguimiento = {
  id: number
  user_id: number
  semana: string
  estado: EstadoSeguimiento
  como_va: string
  necesita: string
  preocupa: string
  /** '' = la de la dirección · 'monitor' = la propia de un monitor (06/12/2026). */
  tipo?: '' | 'monitor'
  por: string
  por_id?: number
  creado_at?: string
  cambiado_at: string
}
export type AlumnoSeguimiento = {
  user_id: number
  nombre: string
  avatar: string
  grupos: string[]
  entro: string
  ultima_vez: string
  /** Su WhatsApp (matrícula o formulario), para escribirle desde aquí. */
  telefono?: string
}
export type DatosSeguimiento = {
  alumnos: AlumnoSeguimiento[]
  notas: Record<string, NotaSeguimiento[]>
  esta_semana: string
  hoy: string
  puede_escribir: boolean
  /** Quién mira: el administrador escribe la de la dirección; el monitor, la suya. */
  soy?: { id: number; admin: boolean; monitor: boolean; nombre?: string }
}
export const getSeguimientoAlumnos = (orgId: number, token: string) =>
  pedir<DatosSeguimiento>(`${base()}/org/${orgId}/seguimiento`, token)
export const guardarNotaSeguimiento = (
  orgId: number,
  userId: number,
  semana: string,
  datos: Pick<NotaSeguimiento, 'estado' | 'como_va' | 'necesita' | 'preocupa'>,
  token: string
) => pedir<{ nota: NotaSeguimiento | null }>(`${base()}/org/${orgId}/seguimiento/${userId}/${semana}`, token, 'PUT', datos)

// ── Seguimiento nuevo (28/12/2026): cómo va cada uno, su próximo paso, sus
// tutorías y su historia. apps/api/src/services/equipo/pasos.py ──
export type EstadoComoVa = 'atencion' | 'regular' | 'bien' | 'nuevo' | 'pausa' | 'terminado'
export type PasoAlumno = {
  id: number
  user_id: number
  tipo: '' | 'tutoria'
  numero: number
  que: string
  motivo: string
  quien_id: number
  quien: string
  dia: string
  hora: string
  vencido: boolean
}
export type SemanaMesa = {
  lunes: string
  hechas: number
  directo: { posibles: number; fue: number }
  tareas: { tema: string; limite: string; estado: string }[]
  frase: string
  antes_de_entrar: boolean
  total: number
}
export type AlumnoMesa = AlumnoSeguimiento & {
  alta: string
  ultima_entrada: string
  semana: number
  camino: string
  modulo: string
  seguir: string
  objetivo: string
  objetivo_texto: string
  problema: string
  como_va: { estado: EstadoComoVa; por_que: string }
  /** La más nueva, primero. */
  semanas: SemanaMesa[]
  pasos: PasoAlumno[]
  sugerido: { que: string; por_que: string; motivo: string } | null
  tutorias: { numero: number; nombre: string; hecha: string }[]
  notas: NotaSeguimiento[]
  historia: { at: string; dia: string; titulo: string; texto: string; por: string; estado?: EstadoSeguimiento; tutoria?: number }[]
}
export type MesaSeguimiento = {
  hoy: string
  alumnos: AlumnoMesa[]
  gente: { id: number; nombre: string; rol: string }[]
  tutorias_mes: { hechas: number; puestas: number }
  soy: { id: number; admin: boolean; monitor: boolean; nombre: string }
}
export type DatosPaso = { que?: string; tipo?: string; motivo?: string; quien_id?: number; dia?: string; hora?: string }
export const getMesaSeguimiento = (orgId: number, token: string) => pedir<MesaSeguimiento>(`${base()}/org/${orgId}/seguimiento/mesa`, token)
export const ponerPaso = (orgId: number, userId: number, datos: DatosPaso, token: string) => pedir<PasoAlumno>(`${base()}/org/${orgId}/seguimiento/${userId}/pasos`, token, 'POST', datos)
export const cambiarPaso = (orgId: number, id: number, datos: DatosPaso, token: string) => pedir<PasoAlumno>(`${base()}/org/${orgId}/pasos/${id}`, token, 'PUT', datos)
export const cerrarPaso = (orgId: number, id: number, datos: { resultado: string; nota: string }, token: string) => pedir<PasoAlumno>(`${base()}/org/${orgId}/pasos/${id}/hecho`, token, 'POST', datos)
export const quitarPaso = (orgId: number, id: number, token: string) => pedir<{ ok: boolean }>(`${base()}/org/${orgId}/pasos/${id}`, token, 'DELETE')

// ── Alumnos para el monitor (09/12/2026): Progreso y Camino, solo mirar ──
// El servidor solo manda lo que puede ver (sin correo, teléfono ni dinero):
// apps/api/src/services/equipo/alumnos_monitor.py

export interface ProgresoMonitor {
  user_id: number
  nombre: string
  avatar: string
  grupos: string[]
  alta: string
  ultima_entrada: string
  donde: { modulo: string; clase: string; cuando: string; como: 'abrio' | 'termino' | 'repaso' } | null
  siguiente: { modulo: string; clase: string } | null
  hechas: number
  total: number
  pct: number
  modulos: { nombre: string; hechas: number; total: number }[]
  dias_que_entro: number
  entradas_7d: number
  racha: number
  estado: { id: 'activo' | 'enfriando' | 'descolgado' | 'sin-empezar' | 'nunca'; texto: string; dias: number | null }
  bienvenida?: string
  lecturas?: { id: string; titulo: string; aciertos: number; total: number; mejor?: number; veces?: number }[]
  por_avance?: boolean
  aperturas?: any[]
  sin_avanzar?: { atascado?: boolean; dias?: number | null; desde?: string; sin_empezar?: boolean; en_pausa?: boolean }
  pausa: { desde: string; hasta: string; dias: number; estado: string } | null
  plan: {
    objetivo: string
    texto: string
    dias: string
    hora: string
    minutos: number
    conocerte: Record<string, string>
  } | null
}

export interface CaminoMonitor {
  user_id: number
  nombre: string
  grupos: string[]
  entro: string
  semana: number
  termina: string
  estado: 'en-curso' | 'ultimas' | 'terminado' | 'sin-empezar' | 'sin-fecha' | 'en-pausa'
  dias_quedan: number | null
  clases_directo: number
  clases_por_curso: { curso: string; n: number }[]
  pausa: { desde: string; hasta: string; dias: number; estado: string } | null
}

export const getProgresoMonitor = (orgId: number, token: string) =>
  pedir<{ alumnos: ProgresoMonitor[]; total_clases: number }>(`${base()}/org/${orgId}/alumnos/progreso`, token)
export const getCaminoMonitor = (orgId: number, token: string) =>
  pedir<{ semanas: number; hoy: string; alumnos: CaminoMonitor[]; minimo_min: number; aviso: string }>(
    `${base()}/org/${orgId}/alumnos/camino`,
    token
  )

// ── Los dos espacios y el chat del equipo (22/12/2026, en pruebas) ─────────

export interface PersonaEspacio extends Miembro {
  lo_ve: boolean
  /** Dirección: los tiene siempre. */
  siempre: boolean
}
export interface QuienEspacios {
  todos: boolean
  personas: PersonaEspacio[]
}
export const getEspacios = (orgId: number, token: string) => pedir<QuienEspacios>(`${base()}/org/${orgId}/espacios`, token)
export const guardarEspacios = (orgId: number, datos: { pruebas?: number[]; todos?: boolean }, token: string) =>
  pedir<QuienEspacios>(`${base()}/org/${orgId}/espacios`, token, 'PUT', datos)

export interface CanalEquipo {
  uuid: string
  tipo: 'canal' | 'directo'
  nombre: string
  descripcion: string
  persona: { id: number; nombre: string; avatar: string } | null
  /** Vacío = todo el equipo. */
  miembros: number[]
  sin_leer: number
  menciones: number
  ultimo: { autor: string; texto: string; at: string } | null
}
export interface ChatEquipoDatos {
  canales: CanalEquipo[]
  directos: CanalEquipo[]
  personas: Miembro[]
  admin: boolean
}
export const getChatEquipo = (orgId: number, token: string) => pedir<ChatEquipoDatos>(`${base()}/org/${orgId}/chat`, token)
export const abrirDirecto = (orgId: number, otraId: number, token: string) =>
  pedir<{ uuid: string }>(`${base()}/org/${orgId}/chat/directo/${otraId}`, token, 'POST', {})
export const crearCanalEquipo = (orgId: number, datos: { nombre: string; descripcion?: string; miembros?: number[] }, token: string) =>
  pedir<{ uuid: string }>(`${base()}/org/${orgId}/chat/canal`, token, 'POST', datos)
export const cambiarCanalEquipo = (orgId: number, uuid: string, datos: { nombre?: string; descripcion?: string }, token: string) =>
  pedir<{ ok: boolean }>(`${base()}/org/${orgId}/chat/canal/${uuid}`, token, 'PUT', datos)
export const borrarCanalEquipo = (orgId: number, uuid: string, token: string) =>
  pedir<{ ok: boolean }>(`${base()}/org/${orgId}/chat/canal/${uuid}`, token, 'DELETE')

/* Lo que tienes que hacer, en el Inicio del equipo (23/12/2026). Servidor:
 * apps/api/src/services/equipo/hoy.py. */
export type ModuloHoy = {
  id: number
  titulo: string
  curso: string
  color: string
  total: number
  hechas: number
  vencidas: number
  siguiente: { id: number; titulo: string; vence: string; estado: string } | null
}
export type TareaHoy = { id: number; titulo: string; vence: string; estado: string; tablero: string; vencida: boolean }
export type TrabajoHoy = {
  modulos: ModuloHoy[]
  tareas: TareaHoy[]
  procesos: { id: number; titulo: string; cambiado: boolean }[]
  /** Solo en lo de quien mira. */
  corregir?: { que: 'tareas' | 'retos'; n: number; url: string }[]
  reuniones?: { id: number; titulo: string; de: string; me_toca: boolean; elegir: boolean; cuando: string }[]
  /** Lo que tiene puesto con alumnos en Seguimiento. */
  pasos?: { id: number; user_id: number; alumno: string; que: string; dia: string; hora: string; vencido: boolean; es_hoy: boolean }[]
}
export type HoyEquipo = { yo: TrabajoHoy; /** Solo administradores. */ equipo?: (Miembro & TrabajoHoy)[] }

export const getHoy = (orgId: number, token: string) => pedir<HoyEquipo>(`${base()}/org/${orgId}/hoy`, token)
export const asignarModulo = (orgId: number, tablero: number, persona_id: number, si: boolean, token: string) =>
  pedir<HoyEquipo>(`${base()}/org/${orgId}/hoy/modulo/${tablero}`, token, 'PUT', { persona_id, si })

/* «Para hoy» (24/12/2026): a quién escribir hoy, por qué y qué hacer. La
 * lógica, en apps/api/src/services/equipo/para_hoy.py. */
export type Recomendacion = {
  /** hoy = hay algo que hacer · esperando = ya se le escribió · direccion = lo lleva la dirección (monitor) */
  estado: 'hoy' | 'esperando' | 'direccion' | 'pausa' | 'bien'
  motivo: string
  por_que: string
  nombre?: string
  urgencia?: 'alta' | 'media' | 'buena'
  para?: 'monitor' | 'direccion'
  paso?: number
  pasos?: number
  canal?: '' | 'whatsapp' | 'llamada'
  mensaje?: string
  que_hacer?: string[]
  hito?: number | null
  hasta?: string
}
export type ClaseDirecto = { curso: string; tema: string; dia: string; fue: boolean | null }
export type SemanaAlumno = {
  lunes: string
  dias: number
  hechas: number
  lecciones: string[]
  directo: { posibles: number; fue: number }
  clases: ClaseDirecto[]
  tareas: { tema: string; limite: string; estado: string }[]
  antes_de_entrar: boolean
  frase: string
}
export type ContactoAlumno = {
  id: number | null
  motivo: string
  canal: string
  resultado: string
  nota: string
  volver_el: string
  por: string
  por_id: number
  at: string
  dia: string
}
export type AlumnoHoy = {
  user_id: number
  nombre: string
  avatar: string
  grupos: string[]
  telefono: string
  alta: string
  ultima_entrada: string
  semana: number
  camino: string
  pct: number
  seguir: string
  objetivo: string
  objetivo_texto: string
  problema: string
  recomendacion: Recomendacion
  semanas: SemanaAlumno[]
  tareas_sin: number
  contactos: ContactoAlumno[]
  notas: NotaSeguimiento[]
}
export type DatosHoy = {
  hoy: string
  alumnos: AlumnoHoy[]
  resultados: { escritos: number; volvieron: number }
  soy: { id: number; admin: boolean; nombre: string }
  aviso: boolean
}
export type ApunteContacto = { motivo: string; canal?: string; resultado: string; nota?: string; volver_el?: string; hito?: number | null }

export const getParaHoy = (orgId: number, token: string, userId?: number) =>
  pedir<DatosHoy>(`${base()}/org/${orgId}/para-hoy${userId ? `?user_id=${userId}` : ''}`, token)
export const apuntarContacto = (orgId: number, userId: number, datos: ApunteContacto, token: string) =>
  pedir<{ id: number }>(`${base()}/org/${orgId}/para-hoy/${userId}`, token, 'POST', datos)
export const deshacerContacto = (orgId: number, id: number, token: string) =>
  pedir<{ ok: boolean }>(`${base()}/org/${orgId}/para-hoy/contacto/${id}`, token, 'DELETE')
export const encenderAvisoHoy = (orgId: number, activo: boolean, token: string) =>
  pedir<{ aviso: boolean }>(`${base()}/org/${orgId}/para-hoy/aviso`, token, 'PUT', { activo })
