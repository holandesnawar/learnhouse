'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { BellRinging, BellSlash } from '@phosphor-icons/react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import {
  avisoDePrueba,
  claveComoBytes,
  estadoAvisos,
  guardarSuscripcion,
  motivoSinAvisos,
  nombreDelDispositivo,
  quitarSuscripcion,
} from '@services/avisosMovil/avisosMovil'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO } from './ui'

/**
 * «Avisos en este móvil» (29/11/2026, en pruebas: solo administradores). Una
 * línea en el Inicio del panel: activarlos, mandar uno de prueba y quitarlos.
 * Llamada reservada, matrícula nueva y pago llegan al móvil como una app.
 */
export default function AvisosMovil() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [clave, setClave] = useState('')
  const [miEndpoint, setMiEndpoint] = useState('')
  const [activo, setActivo] = useState(false)
  const [motivo, setMotivo] = useState('cargando')
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState('')

  const leer = useCallback(async () => {
    const m = motivoSinAvisos()
    setMotivo(m)
    if (!org?.id || !token) return
    const r = await estadoAvisos(org.id, token)
    if (!r.ok || !r.datos) {
      setMotivo('sin-acceso')
      return
    }
    setClave(r.datos.clave)
    if (m) return
    try {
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

  async function activar() {
    if (!org?.id || !token || !clave) return
    setAviso('')
    setOcupado(true)
    try {
      // En el iPhone el permiso hay que pedirlo justo al tocar el botón.
      const permiso = await Notification.requestPermission()
      if (permiso !== 'granted') {
        setAviso(
          permiso === 'denied'
            ? 'Los avisos están bloqueados. Actívalos en los ajustes del móvil para la escuela y vuelve a probar.'
            : 'No se ha dado permiso para los avisos.'
        )
        return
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
        return
      }
      setMiEndpoint(sub.endpoint)
      setActivo(true)
      const p = await avisoDePrueba(org.id, sub.endpoint, token)
      setAviso(p.ok && p.datos?.enviados ? 'Listo. Te acabamos de mandar un aviso de prueba.' : 'Activado, pero el aviso de prueba no ha salido: ' + (p.error || p.datos?.motivos?.join(', ') || ''))
    } catch (e: any) {
      setAviso('No se ha podido activar: ' + (e?.message || String(e)))
    } finally {
      setOcupado(false)
    }
  }

  async function probar() {
    if (!org?.id || !token || !miEndpoint) return
    setOcupado(true)
    const p = await avisoDePrueba(org.id, miEndpoint, token)
    setOcupado(false)
    setAviso(p.ok && p.datos?.enviados ? 'Aviso de prueba enviado: te tiene que llegar en unos segundos.' : 'No ha salido: ' + (p.error || p.datos?.motivos?.join(', ') || ''))
  }

  async function desactivar() {
    if (!org?.id || !token) return
    setOcupado(true)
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
  }

  if (motivo === 'cargando' || motivo === 'sin-acceso') return null

  return (
    <div className="mt-8 flex flex-col gap-2 border-t border-[#E6E8EE] pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {activo ? <BellRinging size={20} className="mt-0.5 shrink-0 text-[#0E8A4F]" /> : <BellSlash size={20} className="mt-0.5 shrink-0 text-[#8A93A3]" />}
        <div>
          <p className="text-[14px] font-medium text-[#0B1020]">
            {activo ? 'Avisos activados en este móvil' : 'Avisos en este móvil'}
            <span className="ml-2 text-[12px] font-normal text-[#8A93A3]">en pruebas</span>
          </p>
          <p className="text-[13px] text-[#4B5565]">
            {motivo === 'iphone-sin-instalar'
              ? 'Para recibirlos en el iPhone, abre la escuela desde su icono en la pantalla de inicio y vuelve aquí.'
              : motivo === 'no-soporta'
                ? 'Este navegador no puede recibir avisos.'
                : 'Llamada reservada, matrícula nueva y pago: te llega al momento, como una app.'}
          </p>
          {aviso && <p className="mt-1 text-[13px] text-[#0B1020]">{aviso}</p>}
        </div>
      </div>
      {!motivo && (
        <div className="flex shrink-0 gap-2">
          {activo ? (
            <>
              <button className={BOTON} disabled={ocupado} onClick={probar}>
                Mandar uno de prueba
              </button>
              <button className={BOTON_TEXTO} disabled={ocupado} onClick={desactivar}>
                Quitar
              </button>
            </>
          ) : (
            <button className={BOTON_PRINCIPAL} disabled={ocupado || !clave} onClick={activar}>
              {ocupado ? 'Activando…' : 'Activar avisos'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
