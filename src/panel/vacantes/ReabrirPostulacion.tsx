/**
 * Reabrir desde la ficha a quien quedó fuera por no marcar un requisito
 * indispensable al postular (diciembre de 2026).
 *
 * El portal pide confirmar cada requisito, y quien no marca uno queda en «no
 * continúa» sin que nadie lo mire. Hay gente que cumple y se equivoca de
 * casilla; como solo hay una postulación por persona y vacante, tampoco puede
 * volver a postular. Esto la devuelve al proceso, como si hubiera marcado bien:
 * entra al Perfil Integral y el backend le manda el correo de que sigue.
 *
 * ⚠️ **`puedeReabrir` decide si se ve, no si se puede.** Lo calcula el servidor
 * con la misma regla del endpoint —ese cierre, la vacante publicada, el permiso
 * y su alcance—, porque el panel no sabe sus permisos. Los 404 y 409 se siguen
 * traduciendo por si algo cambia entre que se abre la ficha y se pulsa.
 *
 * Sin textos de ayuda bajo el campo: es regla del proyecto. Lo que pasa al
 * reabrir se dice una vez, arriba del campo, porque sale un correo.
 */

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { ErrorApi } from '../api/cliente'
import { reabrirPorRequisito } from '../api/panel'
import { Modal } from '@/ui/Modal'
import { AreaTexto } from '@/ui/campos/Campo'
import { enfocarSinTapar } from '@/ui/campos/enfocarSinTapar'
import estilos from './ReabrirPostulacion.module.css'

const Motivo = z.string().trim().min(1, 'Escribe por qué se reabre.')

/** El foco al error, acotado al modal: la ficha monta otros campos con la misma pieza. */
function enfocarElError() {
  requestAnimationFrame(() => {
    enfocarSinTapar(document.querySelector<HTMLElement>('[role="dialog"] [aria-invalid="true"]'))
  })
}

/** Cada rechazo del backend dicho con lo que significa aquí, no con su código. */
export function explicarFallo(causa: unknown): string {
  if (causa instanceof ErrorApi && causa.estado === 403) {
    return 'Tu rol no puede reabrir postulaciones: hace falta el permiso «mover_postulacion».'
  }
  // El alcance va por permiso: se puede abrir la ficha y no poder mover las de
  // esta vacante. El backend contesta 404 a propósito, no 403.
  if (causa instanceof ErrorApi && causa.estado === 404) {
    return 'Esta postulación queda fuera de lo que tu rol puede mover, o su vacante ya no existe.'
  }
  // El 409 trae su porqué escrito por el servidor: otro motivo de cierre, la
  // vacante cerrada o que alguien la reabrió mientras tanto.
  if (causa instanceof ErrorApi && causa.estado === 409) {
    return causa.message || 'Esta postulación ya no se puede reabrir. Vuelve a cargar la ficha.'
  }
  if (causa instanceof ErrorApi && causa.estado >= 500) {
    return 'El servidor falló, así que la postulación sigue como estaba y al candidato no le llegó nada. Vuelve a intentarlo en un momento.'
  }
  return causa instanceof Error ? causa.message : 'No se pudo reabrir la postulación.'
}

interface Props {
  postulacionId: number
  /** Para nombrar a quien se reabre: un modal que dice «este candidato» no confirma nada. */
  candidato: string
  /** De la ficha: el servidor ya miró el cierre, la vacante, el permiso y el alcance. */
  puedeReabrir: boolean
  /** Refrescar la ficha, el historial y el ranking: el estado cambia en los tres. */
  alReabrir: () => void
}

export function ReabrirPostulacion({ postulacionId, candidato, puedeReabrir, alReabrir }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [fallo, setFallo] = useState<string | null>(null)
  const [hecho, setHecho] = useState<string | null>(null)

  const reabrir = useMutation({
    mutationFn: (porQue: string) => reabrirPorRequisito(postulacionId, porQue),
    onMutate: () => setFallo(null),
    onSuccess: (reabierta) => {
      cerrar()
      setHecho(`Reabierta: está en «${reabierta.estadoNombre}». A ${candidato} ya le salió el correo.`)
      alReabrir()
    },
    onError: (causa) => setFallo(explicarFallo(causa)),
  })

  function cerrar() {
    setAbierto(false)
    setMotivo('')
    setError(undefined)
    setFallo(null)
  }

  // Mientras la petición vuela no se cierra: un fallo que llega a un modal ya
  // desmontado se pierde, y una reapertura que rebotó se vería igual que una que salió.
  function cerrarSiSePuede() {
    if (reabrir.isPending) return
    cerrar()
  }

  function abrir() {
    setFallo(null)
    setError(undefined)
    setHecho(null)
    setAbierto(true)
  }

  function intentarReabrir() {
    const revision = Motivo.safeParse(motivo)
    if (!revision.success) {
      setError(revision.error.issues[0]?.message)
      enfocarElError()
      return
    }
    setError(undefined)
    reabrir.mutate(revision.data)
  }

  // Tras reabrir, la ficha vuelve sin `puedeReabrir`: lo que queda es decir lo que se hizo.
  if (!puedeReabrir) {
    return hecho ? (
      <p className={estilos.hecho} role="status">
        {hecho}
      </p>
    ) : null
  }

  return (
    <div className={estilos.bloque}>
      <button type="button" className={estilos.reabrir} onClick={abrir}>
        Reabrir
      </button>

      {hecho && (
        <p className={estilos.hecho} role="status">
          {hecho}
        </p>
      )}

      <Modal
        abierto={abierto}
        titulo={`Reabrir la postulación de ${candidato}`}
        onCerrar={cerrarSiSePuede}
        pie={
          <>
            <button
              type="button"
              className={estilos.cancelar}
              onClick={cerrarSiSePuede}
              disabled={reabrir.isPending}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={estilos.confirmar}
              onClick={intentarReabrir}
              disabled={reabrir.isPending}
              aria-busy={reabrir.isPending}
            >
              {reabrir.isPending ? 'Reabriendo…' : 'Reabrir y avisarle'}
            </button>
          </>
        }
      >
        <p className={estilos.consecuencia}>
          Quedó fuera por no marcar un requisito indispensable al postular. Al reabrir, sigue como
          si lo hubiera marcado y <b>a {candidato} le llega un correo</b> diciéndole que su
          postulación continúa.
        </p>

        <AreaTexto
          etiqueta="Por qué se reabre"
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value)
            if (error) setError(undefined)
          }}
          error={error}
          rows={4}
        />

        {fallo && (
          <p className={estilos.fallo} role="alert">
            {fallo}
          </p>
        )}
      </Modal>
    </div>
  )
}
