'use client'
/**
 * La ficha del alumno para quien le hace el seguimiento (30/12/2026). Usuario: «que
 * no vea dinero ni precios ni lo que se cobró; todo lo demás sí: los botones de
 * WhatsApp, su actividad y todo esto».
 *
 * Sale de lo que el servidor ya le da al monitor, campo a campo y sin dinero
 * (apps/api/src/services/equipo/alumnos_monitor.py). `DetalleProgreso` y
 * `DetalleCamino` son los mismos que se despliegan en Progreso y en Camino.
 */
import React, { useEffect, useState } from 'react'
import { Marco, Sec } from '@components/Dashboard/Pages/Panel/FichaPiezas'
import { Barra, ModulosPorAvance, cuando, diaCorto, modulo } from '@components/Dashboard/Pages/Panel/AlumnoPiezas'
import { Cifra, Tira } from '@components/Dashboard/Pages/Panel/ui'
import { BotonVerComo } from '@components/Objects/VerComo/VerComo'
import { textoBienvenida } from '@/lib/nawar/bienvenida'
import { getCaminoMonitor, getProgresoMonitor, type CaminoMonitor, type ProgresoMonitor } from '@services/equipo/equipo'

const Dato = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-[12.5px] text-[#6B7393]">{titulo}</dt>
    <dd className="text-[13.5px] text-[#0B1033]">{children}</dd>
  </div>
)

export function DetalleProgreso({ a }: { a: ProgresoMonitor }) {
  const c = a.plan?.conocerte || {}
  return (
    <div className="mt-3 grid gap-5 rounded-xl bg-[#F7F9FD] p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <dl className="space-y-2.5">
        <Dato titulo="Estado">{a.estado.texto}</Dato>
        {a.pausa && (a.pausa.estado === 'activa' || a.pausa.estado === 'programada') ? (
          <Dato titulo="Formación en pausa">
            Del {diaCorto(a.pausa.desde)} al {diaCorto(a.pausa.hasta)}
            {a.pausa.estado === 'programada' ? ' (aún no ha empezado)' : ''}
          </Dato>
        ) : null}
        <Dato titulo="Le falta primero">
          {a.siguiente ? `${modulo(a.siguiente.modulo)} · ${a.siguiente.clase}` : a.total ? 'Nada: ha terminado la formación' : '—'}
        </Dato>
        <Dato titulo="Su objetivo">
          {a.plan ? (
            <>
              {a.plan.texto || a.plan.objetivo}
              {a.plan.dias ? (
                <span className="block text-[#6B7393]">
                  Quiere estudiar {a.plan.dias}
                  {a.plan.hora ? ` a las ${a.plan.hora}` : ''}
                  {a.plan.minutos ? `, ${a.plan.minutos} minutos` : ''}
                </span>
              ) : null}
            </>
          ) : (
            'Aún no lo ha dicho'
          )}
        </Dato>
        {c.de_donde || c.vive_en || c.problema || c.en_4_meses ? (
          <Dato titulo="Al empezar nos contó">
            {c.de_donde || c.vive_en ? (
              <span className="block">{[c.de_donde && `De ${c.de_donde}`, c.vive_en && `vive en ${c.vive_en}`].filter(Boolean).join(', ')}</span>
            ) : null}
            {c.problema ? (
              <span className="block">
                <span className="text-[#6B7393]">Lo que más le cuesta: </span>«{c.problema}»
              </span>
            ) : null}
            {c.en_4_meses ? (
              <span className="block">
                <span className="text-[#6B7393]">Cómo se ve en 4 meses: </span>«{c.en_4_meses}»
              </span>
            ) : null}
          </Dato>
        ) : null}
        <Dato titulo="Constancia">
          Ha entrado {a.dias_que_entro} {a.dias_que_entro === 1 ? 'día' : 'días'} en total
          {a.entradas_7d ? ` · ${a.entradas_7d} esta semana` : ''}
          {a.racha > 1 ? ` · racha de ${a.racha} días` : ''}
        </Dato>
        <Dato titulo="Lecturas de la semana">
          {a.lecturas?.length ? (
            <ul className="space-y-0.5">
              {a.lecturas.slice(0, 5).map((l) => (
                <li key={l.id}>
                  <span lang="nl">{l.titulo}</span>: {l.aciertos} de {l.total}
                </li>
              ))}
            </ul>
          ) : (
            'Aún no ha hecho los ejercicios de ninguna'
          )}
        </Dato>
        <Dato titulo="Vídeo de bienvenida">{textoBienvenida(a.bienvenida)}</Dato>
        <Dato titulo="Alumno desde">{a.alta ? diaCorto(`${a.alta}T12:00:00`) : '—'}</Dato>
      </dl>
      <div>
        <p className="mb-2 text-[12.5px] font-semibold text-[#6B7393]">Por módulo</p>
        {a.por_avance && a.aperturas?.length ? (
          // Sin «Abrir ya» ni «Deshacer»: abrir módulos es de administradores.
          <ModulosPorAvance a={a as any} />
        ) : a.modulos.length ? (
          <ul className="space-y-2">
            {a.modulos.map((m) => {
              const pct = m.total ? Math.round((m.hechas * 100) / m.total) : 0
              return (
                <li key={m.nombre} className="grid grid-cols-[minmax(0,1fr)_96px_44px] items-center gap-3 text-[12.5px]">
                  <span className="truncate text-[#0B1033]">{modulo(m.nombre)}</span>
                  <Barra pct={pct} llena={m.total > 0 && m.hechas === m.total} />
                  <span className="text-right tabular-nums text-[#6B7393]">
                    {m.hechas}/{m.total}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-[13px] text-[#9AA3B5]">El curso no tiene clases publicadas.</p>
        )}
      </div>
    </div>
  )
}

export function DetalleCamino({ a }: { a: CaminoMonitor }) {
  return (
    <div className="mt-3 rounded-xl bg-[#F7F9FD] p-4">
      <dl className="grid gap-3 sm:grid-cols-2">
        <Dato titulo="Clases en directo, por clase">
          {a.clases_por_curso.length ? (
            <ul className="space-y-0.5">
              {a.clases_por_curso.map((c) => (
                <li key={c.curso}>
                  {c.curso}: <span className="tabular-nums font-semibold">{c.n}</span>
                </li>
              ))}
            </ul>
          ) : (
            'Aún ninguna'
          )}
        </Dato>
        <Dato titulo="Le quedan">
          {a.dias_quedan != null && a.dias_quedan > 0 ? `${a.dias_quedan} días de camino` : a.estado === 'terminado' ? 'Ya terminó sus semanas' : '—'}
        </Dato>
        {a.pausa && (a.pausa.estado === 'activa' || a.pausa.estado === 'programada') ? (
          <Dato titulo="Formación en pausa">
            Del {diaCorto(a.pausa.desde)} al {diaCorto(a.pausa.hasta)}: las semanas no corren mientras dura.
          </Dato>
        ) : null}
      </dl>
    </div>
  )
}

export default function FichaInstructor({ orgId, token, userId, nombre, whatsapp, onClose }: { orgId: number; token: string; userId: number; nombre: string; whatsapp?: React.ReactNode; onClose: () => void }) {
  const [p, setP] = useState<ProgresoMonitor | null | undefined>(undefined)
  const [c, setC] = useState<CaminoMonitor | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vivo = true
    getProgresoMonitor(orgId, token)
      .then((d) => vivo && setP(d.alumnos.find((x) => x.user_id === userId) || null))
      .catch((e) => vivo && setError(e?.message || 'No se ha podido cargar la ficha'))
    // Un extra: si la sala de vídeo no contesta, la ficha sale igual.
    getCaminoMonitor(orgId, token)
      .then((d) => vivo && setC(d.alumnos.find((x) => x.user_id === userId) || null))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [orgId, token, userId])

  return (
    <Marco
      nombre={nombre}
      onClose={onClose}
      cargando={p === undefined && !error}
      error={error}
      aviso={p === null ? 'No sale en el progreso de los alumnos.' : ''}
      estado={p ? [p.grupos.join(' · '), c?.semana ? `semana ${Math.min(c.semana, 16)} de 16` : ''].filter(Boolean).join(' · ') : undefined}
      acciones={
        <>
          {whatsapp}
          <BotonVerComo orgId={orgId} userId={userId} nombre={nombre} />
        </>
      }
    >
      {p ? (
        <>
          <Tira>
            <Cifra pequena rotulo="Última vez" valor={cuando(p.ultima_entrada).split(' · ')[0]} nota={p.estado.texto} />
            <Cifra pequena rotulo="Formación" valor={`${p.pct} %`} nota={`${p.hechas} de ${p.total} clases`} />
            <Cifra pequena rotulo="Clases en directo" valor={c ? c.clases_directo : '—'} nota={c?.semana ? `en ${Math.min(c.semana, 16)} ${c.semana === 1 ? 'semana' : 'semanas'}` : ''} />
          </Tira>
          <Sec titulo="Su actividad">
            <DetalleProgreso a={p} />
          </Sec>
          {c ? (
            <Sec titulo="Su camino de 16 semanas">
              <DetalleCamino a={c} />
            </Sec>
          ) : null}
        </>
      ) : null}
    </Marco>
  )
}
