'use client'
/**
 * «Traer de Meta» en el cierre de una campaña (29/12/2026): lo que gastó cada campaña de
 * Meta en esos días, para marcar cuáles son de esta. Sirve también para lo de antes de
 * conectar Meta (Black Friday). Servidor: `meta_ads.con_campana` y `posibles`.
 */
import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { cambiarCampana, eur, type Campana, type Cierre } from '@services/stats/campanas'
import { leerMeta } from '@services/stats/cuadro'
import { ConectarMeta } from './KpisAjustes'
import { BOTON, BOTON_PRINCIPAL, ENLACE } from './ui'

export default function CampanaMeta({ c, meta, onCambio }: { c: Campana; meta: Cierre['meta']; onCambio: () => void }) {
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const org = useOrg() as any
  const elegidas = meta.posibles.filter((p) => p.elegida)
  const [abierto, setAbierto] = useState(false)
  const [marcadas, setMarcadas] = useState<string[]>([])
  const [conectar, setConectar] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  const abrir = () => {
    setMarcadas(meta.posibles.filter((p) => p.elegida || (!elegidas.length && p.sugerida && !p.cuenta)).map((p) => p.id))
    setAbierto(true)
  }
  const leer = async () => {
    setOcupado(true)
    try {
      await leerMeta(org.id, token)
      toast.success('Gasto de Meta leído')
    } catch (e: any) {
      toast.error(e?.message || 'Meta no contesta ahora')
    } finally {
      setOcupado(false)
      onCambio()
    }
  }
  const guardar = async () => {
    setOcupado(true)
    const r = await cambiarCampana(org.id, c.id, { meta: marcadas.length ? marcadas : ['0'] }, token)
    setOcupado(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success(marcadas.length ? 'Contado. Sale también en Gastos y en KPIs.' : 'Ya no cuenta en esta campaña')
    setAbierto(false)
    onCambio()
  }

  const suma = meta.posibles.filter((p) => marcadas.includes(p.id)).reduce((s, p) => s + p.gasto_cents, 0)
  const total = elegidas.reduce((s, p) => s + p.gasto_cents, 0)
  const sinContar = meta.posibles.filter((p) => !p.cuenta)
  const doble = meta.a_mano.length > 0 && (abierto ? marcadas.length > 0 : meta.posibles.some((p) => p.cuenta))

  let linea: React.ReactNode
  let boton: React.ReactNode = null
  if (!meta.configurado) {
    linea = 'Lo gastado en Meta se puede traer solo. Falta una clave.'
    boton = <button onClick={() => setConectar(true)} className={BOTON}>Cómo ponerla</button>
  } else if (meta.error || !meta.leido_at) {
    linea = meta.error ? `Meta no se ha podido leer: ${meta.error}` : 'Meta está conectada, pero aún no se ha leído lo gastado.'
    boton = <button onClick={leer} disabled={ocupado} className={BOTON}>{ocupado ? 'Leyendo…' : 'Leer ahora'}</button>
  } else if (elegidas.length) {
    linea = `De Meta cuentan ${eur(total)}.`
    boton = <button onClick={abrir} className={ENLACE}>Cambiar</button>
  } else if (sinContar.length) {
    linea = `En estas fechas Meta gastó ${eur(sinContar.reduce((s, p) => s + p.gasto_cents, 0))} que no cuentan aquí${meta.a_mano.length ? ', porque ya lo tienes apuntado a mano' : ''}.`
    boton = <button onClick={abrir} className={BOTON_PRINCIPAL}>Traer de Meta</button>
  } else return null

  return (
    <div className="rounded-[10px] border border-[#E6E8EE] p-4 text-[13.5px] text-[#0B1020]">
      {abierto ? (
        <>
          <p className="font-semibold">¿Cuáles son de «{c.nombre}»?</p>
          <ul className="mt-2">
            {meta.posibles.map((p) => {
              const sola = p.cuenta && !p.elegida
              return (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-1.5">
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0 accent-[#1D0084]"
                      disabled={sola}
                      checked={sola || marcadas.includes(p.id)}
                      onChange={(e) => setMarcadas((m) => (e.target.checked ? [...m, p.id] : m.filter((x) => x !== p.id)))}
                    />
                    <span className="min-w-0 flex-1 truncate">{p.nombre || 'Campaña sin nombre'}</span>
                    <b className="shrink-0 font-semibold tabular-nums">{eur(p.gasto_cents, true)}</b>
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={guardar} disabled={ocupado || (!marcadas.length && !elegidas.length)} className={BOTON_PRINCIPAL}>
              {ocupado ? 'Guardando…' : marcadas.length ? `Contar ${eur(suma, true)}` : 'No contar ninguna'}
            </button>
            <button onClick={() => setAbierto(false)} className={BOTON}>Cancelar</button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 flex-1">{linea}</p>
          {boton}
        </div>
      )}
      {doble ? (
        <p className="mt-3 text-[#9A5B00]">
          Tienes apuntado a mano {meta.a_mano.map((g) => `«${g.concepto}» (${eur(g.importe_cents)})`).join(' y ')}. Si es de Meta, bórralo abajo o contará dos veces.
        </p>
      ) : null}
      {conectar ? <ConectarMeta onCerrar={() => setConectar(false)} /> : null}
    </div>
  )
}
