'use client'
import { useCallback, useEffect, useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { esApp } from '@/lib/nawar/app'
import { activarEnApp, estadoEnApp, quitarEnApp } from './avisosApp'
import {
  avisoDePrueba,
  claveComoBytes,
  estadoAvisos,
  guardarPreferencias,
  guardarSuscripcion,
  motivoSinAvisos,
  nombreDelDispositivo,
  quitarSuscripcion,
  type TipoAviso,
} from '@services/avisosMovil/avisosMovil'

/**
 * Avisos en el móvil (29/11/2026): lo que comparten la tarjeta del Inicio, Mi
 * cuenta y la línea del panel. El servidor dice si esta persona puede
 * activarlos (`puede`; desde el 30/11/2026, todos).
 *
 * `motivo`: 'cargando' · 'sin-acceso' (no puede) · 'iphone-sin-instalar' ·
 * 'no-soporta' · '' (puede activarlos aquí).
 */
export function useAvisosMovil() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [clave, setClave] = useState('')
  const [miEndpoint, setMiEndpoint] = useState('')
  const [activo, setActivo] = useState(false)
  const [motivo, setMotivo] = useState('cargando')
  const [admin, setAdmin] = useState(false)
  const [alumno, setAlumno] = useState(false)
  const [tipos, setTipos] = useState<TipoAviso[]>([])
  const [apagados, setApagados] = useState<string[]>([])
  const [permisoBloqueado, setPermisoBloqueado] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState('')
  const [firebase, setFirebase] = useState(true)

  const leer = useCallback(async () => {
    const m = motivoSinAvisos()
    if (!org?.id || !token) return
    const r = await estadoAvisos(org.id, token)
    if (!r.ok || !r.datos || !r.datos.puede) {
      setMotivo('sin-acceso')
      return
    }
    setClave(r.datos.clave)
    setAdmin(!!r.datos.admin)
    setAlumno(!!r.datos.alumno)
    setTipos(r.datos.tipos || [])
    setApagados(r.datos.apagados || [])
    setMotivo(m)
    if (m) return
    if (esApp()) {
      const e = await estadoEnApp()
      setPermisoBloqueado(e.bloqueado)
      const ep = e.endpoint
      setMiEndpoint(ep)
      setActivo(!!ep && r.datos.moviles.some((x) => x.endpoint === ep))
      setFirebase(r.datos.firebase !== false)
      return
    }
    try {
      setPermisoBloqueado(typeof Notification !== 'undefined' && Notification.permission === 'denied')
      const reg = await navigator.serviceWorker.getRegistration('/')
      const sub = await reg?.pushManager.getSubscription()
      const ep = sub?.endpoint || ''
      setMiEndpoint(ep)
      setActivo(!!ep && r.datos.moviles.some((x) => x.endpoint === ep))
    } catch {
      setActivo(false)
    }
  }, [org?.id, token])

  useEffect(() => {
    leer()
  }, [leer])

  /** Pide el permiso (en el iPhone, justo al tocar el botón), suscribe y manda uno de prueba. */
  const activar = useCallback(async () => {
    if (!org?.id || !token || !clave) return false
    setAviso('')
    setOcupado(true)
    if (esApp()) {
      try {
        const r = await activarEnApp(org.id, token)
        if (!r.ok) {
          setPermisoBloqueado(!!r.bloqueado)
          setAviso(r.error || 'No se ha podido activar')
          return false
        }
        setMiEndpoint(r.endpoint)
        setActivo(true)
        if (!r.firebase) {
          setAviso('Activado. La escuela está terminando de conectar los avisos de la app: te llegarán en cuanto esté.')
          return true
        }
        const p = await avisoDePrueba(org.id, r.endpoint, token)
        setAviso(p.ok && p.datos?.enviados ? 'Listo. Te acabamos de mandar un aviso de prueba.' : 'Activado, pero el aviso de prueba no ha salido: ' + (p.error || p.datos?.motivos?.join(', ') || ''))
        return true
      } finally {
        setOcupado(false)
      }
    }
    try {
      const permiso = await Notification.requestPermission()
      if (permiso !== 'granted') {
        setPermisoBloqueado(permiso === 'denied')
        setAviso(
          permiso === 'denied'
            ? 'Los avisos están bloqueados para la escuela. Actívalos en Ajustes del móvil → Notificaciones y vuelve a probar.'
            : 'No se ha dado permiso para los avisos.'
        )
        return false
      }
      const reg = await navigator.serviceWorker.register('/sw-avisos.js', { scope: '/' })
      await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveComoBytes(clave) as BufferSource })
      const j = sub.toJSON() as any
      const r = await guardarSuscripcion(
        org.id,
        { endpoint: sub.endpoint, p256dh: j?.keys?.p256dh || '', auth: j?.keys?.auth || '', dispositivo: nombreDelDispositivo() },
        token
      )
      if (!r.ok) {
        setAviso(r.error || 'No se ha podido guardar')
        return false
      }
      setMiEndpoint(sub.endpoint)
      setActivo(true)
      const p = await avisoDePrueba(org.id, sub.endpoint, token)
      setAviso(p.ok && p.datos?.enviados ? 'Listo. Te acabamos de mandar un aviso de prueba.' : 'Activado, pero el aviso de prueba no ha salido: ' + (p.error || p.datos?.motivos?.join(', ') || ''))
      return true
    } catch (e: any) {
      setAviso('No se ha podido activar: ' + (e?.message || String(e)))
      return false
    } finally {
      setOcupado(false)
    }
  }, [org?.id, token, clave])

  const probar = useCallback(
    async (tipo = '') => {
      if (!org?.id || !token || !miEndpoint) return
      setOcupado(true)
      const p = await avisoDePrueba(org.id, miEndpoint, token, tipo)
      setOcupado(false)
      setAviso(p.ok && p.datos?.enviados ? 'Aviso de prueba enviado: te tiene que llegar en unos segundos.' : 'No ha salido: ' + (p.error || p.datos?.motivos?.join(', ') || ''))
    },
    [org?.id, token, miEndpoint]
  )

  const desactivar = useCallback(async () => {
    if (!org?.id || !token) return
    setOcupado(true)
    if (esApp()) {
      try {
        await quitarEnApp(org.id, token, miEndpoint)
        setActivo(false)
        setMiEndpoint('')
        setAviso('Avisos quitados de este móvil.')
      } finally {
        setOcupado(false)
      }
      return
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration('/')
      const sub = await reg?.pushManager.getSubscription()
      if (sub) {
        await quitarSuscripcion(org.id, sub.endpoint, token)
        await sub.unsubscribe().catch(() => {})
      }
      await reg?.unregister().catch(() => {})
      setActivo(false)
      setMiEndpoint('')
      setAviso('Avisos quitados de este móvil.')
    } finally {
      setOcupado(false)
    }
  }, [org?.id, token, miEndpoint])

  /** Enciende o apaga un tipo de aviso (se guarda al momento). */
  const cambiarTipo = useCallback(
    async (tipo: string, encendido: boolean) => {
      if (!org?.id || !token) return
      const nuevos = encendido ? apagados.filter((x) => x !== tipo) : Array.from(new Set([...apagados, tipo]))
      setApagados(nuevos)
      const r = await guardarPreferencias(org.id, nuevos, token)
      if (r.ok && r.datos) setApagados(r.datos.apagados)
      else setAviso(r.error || 'No se ha podido guardar')
    },
    [org?.id, token, apagados]
  )

  return { motivo, admin, alumno, activo, ocupado, aviso, tipos, apagados, permisoBloqueado, firebase, activar, probar, desactivar, cambiarTipo }
}
