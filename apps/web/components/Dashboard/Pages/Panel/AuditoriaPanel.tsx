'use client'

/**
 * Cuenta de auditoría (14/12/2026). Para la certificación de calidad (ARP):
 * «acceso completo para un usuario auditor». Una cuenta con la que el auditor
 * ve la escuela COMO UN ALUMNO, pero con todo abierto y sin poder escribir:
 *
 * - la formación entera, sin candados;
 * - todas las clases en directo publicadas (la página, las grabaciones, las
 *   presentaciones);
 * - todos los canales de la comunidad, solo para leer.
 *
 * Desde el 24/12/2026, también las cuentas con las que Apple y Google revisan la
 * app: lo mismo, pero pudiendo escribir (tienen que probar a publicar, reportar,
 * bloquear y borrar la cuenta). Con la de auditoría la rechazarían.
 *
 * No entra al panel, no sale en Progreso ni en los números y no recibe los
 * correos de los alumnos (cuenta como «Tester»). La contraseña se enseña UNA
 * vez al crearla: copiarla al formulario de ARP. Solo administradores.
 * Servidor: apps/api/src/services/equipo/auditores.py.
 */

import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Copy, Eye, KeyRound, Loader2, ShieldCheck } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@/lib/nawar/confirmar'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import {
  crearAuditoria,
  getAuditoria,
  nuevaClaveAuditoria,
  quitarAuditoria,
  type Auditoria,
  type ClaveAuditor,
} from '@services/panel/panel'
import { BotonVerComo } from '@components/Objects/VerComo/VerComo'
import { BOTON, BOTON_PELIGRO, BOTON_PRINCIPAL, filtro, META, Seccion, TARJETA } from './ui'

const CAMPO =
  'w-full rounded-lg border border-[#E6E8EE] bg-white px-3 py-2 text-[14px] text-[#0B1020] outline-none focus:border-[#1F3FD0] focus:ring-[3px] focus:ring-[#1F3FD0]/15'

async function copiar(texto: string, que = 'Copiado') {
  try {
    await navigator.clipboard.writeText(texto)
    toast.success(que)
  } catch {
    toast.error('No se pudo copiar')
  }
}

const LO_QUE_VE: [string, string][] = [
  ['La formación entera', 'Todos los módulos y lecciones, sin candados ni esperas, igual que los ve un alumno.'],
  ['Las clases en directo', 'La página de cada clase publicada: semanas, presentaciones, grabaciones y la sala.'],
  ['La comunidad', 'Todos los canales. La de auditoría solo lee; la de Apple y Google también publica y comenta.'],
  ['Recursos, consultas y su progreso', 'Lo mismo que cualquier alumno, con su propia cuenta.'],
]

const LO_QUE_NO: string[] = [
  'No entra al panel (ventas, dinero, alumnos).',
  'No sale en Progreso, en el Seguimiento ni en las estadísticas.',
  'No recibe los correos de los alumnos (avisos, recordatorios).',
  'No ve los mensajes ni las notas de nadie.',
]

export default function AuditoriaPanel() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [datos, setDatos] = useState<Auditoria | null>(null)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')
  const [nombre, setNombre] = useState('Auditor ARP')
  const [tienda, setTienda] = useState(false)
  const [haciendo, setHaciendo] = useState(false)
  const [clave, setClave] = useState<ClaveAuditor | null>(null)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await getAuditoria(org.id, token)
    if (r.ok) {
      setDatos(r.datos!)
      setEmail((e) => e || r.datos!.email_arp)
      setError('')
    } else setError(r.error || "No se ha podido")
  }, [org?.id, token])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function crear() {
    if (!email.trim()) return toast.error('Pon el correo con el que entra')
    setHaciendo(true)
    const r = await crearAuditoria(org.id, { email: email.trim(), nombre: nombre.trim(), revision: tienda }, token)
    setHaciendo(false)
    if (!r.ok) return toast.error(r.error || "No se ha podido")
    setClave(r.datos!)
    cargar()
  }

  async function otraClave(id: number, correo: string) {
    if (!(await confirmar(`¿Darle otra contraseña a ${correo}? La de antes deja de valer.`))) return
    const r = await nuevaClaveAuditoria(org.id, id, token)
    if (!r.ok) return toast.error(r.error || "No se ha podido")
    setClave(r.datos!)
  }

  async function quitar(id: number, correo: string) {
    if (!(await confirmar(`¿Quitarle el acceso a ${correo}? Ya no podrá entrar a la escuela.`, { boton: 'Sí, quitar' }))) return
    const r = await quitarAuditoria(org.id, id, token)
    if (!r.ok) return toast.error(r.error || "No se ha podido")
    toast.success('Acceso quitado')
    if (clave?.id === id) setClave(null)
    cargar()
  }

  if (error) return <p className="text-[14px] text-[#C8322B]">{error}</p>
  if (!datos)
    return (
      <p className="flex items-center gap-2 text-[14px] text-[#8A93A3]">
        <Loader2 size={16} className="animate-spin" /> Cargando…
      </p>
    )

  const paraFormulario = clave
    ? `Enlace: ${clave.login_url}\nUsuario: ${clave.email}\nContraseña: ${clave.contrasena}`
    : ''

  return (
    <div className="space-y-10 max-w-[880px]">
      {clave ? (
        <div className="rounded-[10px] border border-[#B9DFC9] bg-[#F3FAF6] p-5">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-[#0B1020]">
            <Check size={18} className="text-[#0E8A4F]" /> Cuenta lista. Copia la contraseña ahora: no se vuelve a enseñar.
          </p>
          <dl className="mt-4 grid grid-cols-[110px_1fr_auto] gap-x-3 gap-y-2 text-[14px] items-center">
            {[
              ['Enlace', clave.login_url],
              ['Usuario', clave.email],
              ['Contraseña', clave.contrasena],
            ].map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="text-[#6B7384]">{k}</dt>
                <dd className={`text-[#0B1020] break-all ${k === 'Contraseña' ? 'font-mono text-[15px] font-semibold' : ''}`}>{v}</dd>
                <button className={BOTON} onClick={() => copiar(v, `${k} copiado`)}>
                  <Copy size={14} /> Copiar
                </button>
              </React.Fragment>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={BOTON_PRINCIPAL} onClick={() => copiar(paraFormulario, 'Copiado para el formulario')}>
              <Copy size={14} /> Copiar las tres líneas
            </button>
            <button className={BOTON} onClick={() => setClave(null)}>
              Ya lo he copiado
            </button>
          </div>
          <p className={`${META} mt-3`}>
            {tienda
              ? 'En App Store Connect van en «Información de inicio de sesión»; en Google Play, en «Acceso a la app».'
              : 'En el formulario de ARP, en «Acceso del auditor», pega estas tres líneas.'}{' '}
            Si se pierde la contraseña, «Otra contraseña» hace una nueva.
          </p>
        </div>
      ) : null}

      <Seccion
        titulo="Cuentas de auditoría"
        nota="Entran a la escuela como un alumno, con todo abierto. La de auditoría solo mira; la de Apple y Google también escribe."
        filete
        junto
      >
        {datos.cuentas.length === 0 ? (
          <p className="py-4 text-[14px] text-[#8A93A3]">Aún no hay ninguna.</p>
        ) : (
          datos.cuentas.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-[#F0F1F5]">
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-[#0B1020] truncate">{c.nombre || c.email}</p>
                <p className={META}>
                  {c.revision ? 'Apple o Google' : 'Auditoría'} · {c.email} · creada {haceCuanto(c.creada)}
                  {c.ultima_vez ? ` · última vez ${haceCuanto(c.ultima_vez)}` : ' · aún no ha entrado'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <BotonVerComo orgId={org.id} userId={c.id} nombre={c.nombre || 'Auditor'} />
                <button className={BOTON} onClick={() => otraClave(c.id, c.email)}>
                  <KeyRound size={14} /> Otra contraseña
                </button>
                <button className={BOTON_PELIGRO} onClick={() => quitar(c.id, c.email)}>
                  Quitar el acceso
                </button>
              </div>
            </div>
          ))
        )}
      </Seccion>

      <Seccion
        titulo={datos.cuentas.length ? 'Crear otra cuenta' : 'Crear una cuenta'}
        nota="Si el correo ya tiene cuenta de alumno, se reaprovecha y se le pone una contraseña nueva."
      >
        <div className={`${TARJETA} p-4 grid gap-3 sm:grid-cols-2`}>
          <div className="sm:col-span-2">
            <span className="block text-[13px] font-medium text-[#4B5565] mb-1">Para quién</span>
            <div className="flex flex-wrap gap-2">
              {[
                { v: false, t: 'Auditoría (solo mira)' },
                { v: true, t: 'Apple o Google (puede escribir)' },
              ].map((o) => (
                <button
                  key={o.t}
                  type="button"
                  aria-pressed={tienda === o.v}
                  onClick={() => {
                    setTienda(o.v)
                    setNombre(o.v ? 'App Review' : 'Auditor ARP')
                    setEmail(o.v ? '' : datos.email_arp)
                  }}
                  className={filtro(tienda === o.v)}
                >
                  {o.t}
                </button>
              ))}
            </div>
            {tienda ? (
              <p className="mt-2 text-[13px] text-[#4B5565]">
                Haz una para Apple y otra para Google, con dos correos tuyos distintos: si uno la borra al probar, la otra sigue valiendo.
              </p>
            ) : null}
          </div>
          <label className="block">
            <span className="block text-[13px] font-medium text-[#4B5565] mb-1">Correo con el que entra</span>
            <input className={CAMPO} value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
          </label>
          <label className="block">
            <span className="block text-[13px] font-medium text-[#4B5565] mb-1">Nombre que se verá</span>
            <input className={CAMPO} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </label>
          <div className="sm:col-span-2">
            <button className={BOTON_PRINCIPAL} onClick={crear} disabled={haciendo}>
              {haciendo ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />} Crear la cuenta y darme la contraseña
            </button>
          </div>
        </div>
      </Seccion>

      <div className="grid gap-8 sm:grid-cols-2">
        <Seccion titulo="Lo que ve">
          <ul className="space-y-3">
            {LO_QUE_VE.map(([t, d]) => (
              <li key={t} className="flex gap-2.5">
                <Eye size={16} className="mt-0.5 shrink-0 text-[#1F3FD0]" />
                <span>
                  <span className="block text-[14px] font-medium text-[#0B1020]">{t}</span>
                  <span className={META}>{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </Seccion>
        <Seccion titulo="Lo que no">
          <ul className="space-y-2 text-[14px] text-[#4B5565] list-disc pl-5">
            {LO_QUE_NO.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className={META}>
            Para ver la escuela tal como la verá el auditor, pulsa «Ver como» en su cuenta (solo mirar).
          </p>
        </Seccion>
      </div>
    </div>
  )
}
