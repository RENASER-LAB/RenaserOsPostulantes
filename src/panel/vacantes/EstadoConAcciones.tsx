/**
 * El estado de la fila, pulsable: publicar un borrador o cerrar una publicada
 * sin entrar en la vacante, como en los portales de empleo grandes.
 *
 * La etiqueta («● Borrador», «● Publicada») se vuelve un botón con un menú
 * corto, y lo que se elige pasa por una confirmación de un clic: publicar se ve
 * al instante en el portal y cerrar hoy no se deshace.
 *
 * ⚠️ **Lo que le falta a un borrador NO se mira aquí.** La vacante lo calcula
 * con tres o cuatro consultas (banco, preguntas, cuestionario, prueba), y
 * hacerlo por cada fila sería multiplicarlas por la lista. Decide el backend: si
 * rechaza, el modal dice su motivo y lleva a la vacante a completarlo.
 *
 * ⚠️ **El cierre manda un motivo fijo.** El backend lo exige (`@NotBlank`), y
 * desde la lista se decidió no pedirlo: va dicho de dónde salió.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { cerrarVacante, publicarVacante } from '../api/panel'
import type { VacantePanel } from '../api/tipos'
import { rutas } from '@/rutas'
import { Modal } from '@/ui/Modal'
import estilosDeLaPagina from './Vacantes.module.css'
import estilos from './EstadoConAcciones.module.css'

/** Lo que guarda el backend como motivo de un cierre hecho desde la lista. */
export const MOTIVO_DESDE_LA_LISTA = 'Cerrada desde la lista de vacantes'

type Accion = 'publicar' | 'cerrar'

/** Si la fila ofrece cambiar su estado: solo borradores y publicadas que no estén archivadas. */
export const seCambiaDesdeLaLista = (v: VacantePanel) =>
  v.archivadaEn == null && (v.estado === 'BORRADOR' || v.estado === 'PUBLICADA')

export function EstadoConAcciones({
  vacante: v,
  etiqueta,
  alTerminar,
}: {
  vacante: VacantePanel
  /** El punto y el nombre del estado, como los pinta la lista. */
  etiqueta: ReactNode
  /** Lo que el panel anuncia arriba cuando sale bien. */
  alTerminar: (mensaje: string) => void
}) {
  const [abierto, setAbierto] = useState(false)
  /*
   * El menú va con `position: fixed` en el sitio de la etiqueta, y en un portal:
   * la lista recorta lo que sale de ella (`overflow: hidden`, por sus esquinas), y
   * en la última fila el menú quedaba cortado.
   */
  const [sitio, setSitio] = useState<{ top: number; left: number } | null>(null)
  const [accion, setAccion] = useState<Accion | null>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const idMenu = useId()

  // Fuera del menú o con Escape se cierra, y el foco vuelve a la etiqueta.
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node
      if (!menu.current?.contains(t) && !boton.current?.contains(t)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAbierto(false)
      boton.current?.focus()
    }
    // Al desplazar o cambiar el tamaño, el menú sigue a su etiqueta.
    const recolocar = () => {
      const r = boton.current?.getBoundingClientRect()
      if (r) setSitio({ top: r.bottom + 6, left: r.left })
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    window.addEventListener('scroll', recolocar, true)
    window.addEventListener('resize', recolocar)
    menu.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
      window.removeEventListener('scroll', recolocar, true)
      window.removeEventListener('resize', recolocar)
    }
  }, [abierto])

  const elegir = (a: Accion) => {
    setAbierto(false)
    setAccion(a)
  }
  const alCerrarModal = () => {
    setAccion(null)
    boton.current?.focus()
  }

  return (
    <span className={estilos.envoltura}>
      <button
        ref={boton}
        type="button"
        className={estilos.etiqueta}
        data-estado={v.estado}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        aria-label={`${v.estado === 'BORRADOR' ? 'Borrador' : 'Publicada'}: cambiar el estado de ${v.titulo}`}
        onClick={() => {
          const r = boton.current?.getBoundingClientRect()
          if (r) setSitio({ top: r.bottom + 6, left: r.left })
          setAbierto((a) => !a)
        }}
      >
        {etiqueta}
        <svg className={estilos.flecha} width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {/*
        En un portal: las filas entran con una animación (`transform`), y dentro de
        un elemento transformado `position: fixed` se mide desde él y no desde la
        ventana; además la fila siguiente lo tapaba.
      */}
      {abierto && createPortal(
        <div
          ref={menu}
          id={idMenu}
          role="menu"
          className={estilos.menu}
          style={sitio ?? undefined}
          aria-label={`Estado de ${v.titulo}`}
        >
          {v.estado === 'BORRADOR' ? (
            <button type="button" role="menuitem" className={estilos.opcion} onClick={() => elegir('publicar')}>
              Publicar en el portal
            </button>
          ) : (
            <>
              <button type="button" role="menuitem" className={estilos.opcion} onClick={() => elegir('cerrar')}>
                Cerrar vacante…
              </button>
              <a
                role="menuitem"
                className={estilos.opcion}
                href={rutas.vacante(v.id)}
                target="_blank"
                rel="noreferrer"
                onClick={() => setAbierto(false)}
              >
                Ver en el portal <span aria-hidden="true">↗</span>
              </a>
            </>
          )}
        </div>,
        document.body,
      )}

      {accion && (
        <ConfirmarCambio
          vacante={v}
          accion={accion}
          alCerrar={alCerrarModal}
          alTerminar={(mensaje) => {
            setAccion(null)
            alTerminar(mensaje)
          }}
        />
      )}
    </span>
  )
}

function ConfirmarCambio({
  vacante: v,
  accion,
  alCerrar,
  alTerminar,
}: {
  vacante: VacantePanel
  accion: Accion
  alCerrar: () => void
  alTerminar: (mensaje: string) => void
}) {
  const cache = useQueryClient()
  // Contra el doble clic, como en archivar: `disabled` llega un render tarde.
  const yaSeEnvio = useRef(false)
  const publicando = accion === 'publicar'

  const cambio = useMutation({
    mutationFn: () => (publicando ? publicarVacante(v.id) : cerrarVacante(v.id, MOTIVO_DESDE_LA_LISTA)),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['panel-vacantes'] }),
        cache.invalidateQueries({ queryKey: ['panel-vacante', v.id] }),
        cache.invalidateQueries({ queryKey: ['panel-embudo', v.id] }),
      ])
      alTerminar(
        publicando
          ? `«${v.titulo}» ya está publicada en el portal.`
          : `«${v.titulo}» quedó cerrada: ya no recibe postulaciones.`,
      )
    },
    onError: () => {
      yaSeEnvio.current = false
    },
  })

  const cerrarSiSePuede = () => {
    if (!cambio.isPending) alCerrar()
  }
  const enCarrera = v.postulantesEnCarrera

  return (
    <Modal
      abierto
      // Fuera de la fila: su animación de entrada encierra lo `fixed` y la fila de
      // abajo quedaba encima del modal.
      enElCuerpo
      titulo={publicando ? 'Publicar vacante' : 'Cerrar vacante'}
      onCerrar={cerrarSiSePuede}
      pie={
        <>
          <button
            className={estilosDeLaPagina.secundarioModal}
            type="button"
            onClick={cerrarSiSePuede}
            disabled={cambio.isPending}
          >
            Cancelar
          </button>
          <button
            className={
              publicando
                ? estilosDeLaPagina.guardar
                : `${estilosDeLaPagina.eliminarConfirmar} ${estilos.confirmarCierre}`
            }
            type="button"
            disabled={cambio.isPending}
            onClick={() => {
              if (yaSeEnvio.current) return
              yaSeEnvio.current = true
              cambio.mutate()
            }}
          >
            {publicando
              ? cambio.isPending
                ? 'Publicando…'
                : 'Publicar'
              : cambio.isPending
                ? 'Cerrando…'
                : 'Cerrar vacante'}
          </button>
        </>
      }
    >
      <p className={estilosDeLaPagina.descartarTexto}>
        Vas a {publicando ? 'publicar' : 'cerrar'} <strong>{v.titulo}</strong>.
      </p>
      {publicando ? (
        <ul className={estilosDeLaPagina.loQuePasa}>
          <li>Sale en el portal ahora mismo, a la vista de quien busca empleo.</li>
          <li>Desde ese momento recibe postulaciones.</li>
        </ul>
      ) : (
        <ul className={estilosDeLaPagina.loQuePasa}>
          <li>Deja de recibir postulaciones nuevas.</li>
          <li>Quien no terminó el Perfil Integral queda fuera del proceso.</li>
          {enCarrera > 0 && (
            <li>
              {enCarrera === 1
                ? 'La persona que sigue en proceso continúa: la decides desde la vacante.'
                : `Las ${enCarrera} personas que siguen en proceso continúan: las decides una a una desde la vacante.`}
            </li>
          )}
          <li>Por ahora no se puede volver a abrir.</li>
        </ul>
      )}

      {cambio.isError && (
        <p className={`${estilosDeLaPagina.aviso} ${estilosDeLaPagina.malo}`} role="alert">
          {cambio.error instanceof Error
            ? cambio.error.message
            : publicando
              ? 'No se pudo publicar la vacante.'
              : 'No se pudo cerrar la vacante.'}{' '}
          <Link to={rutas.adminVacante(v.id)}>
            {publicando ? 'Completar en la vacante →' : `Ir a ${v.titulo} →`}
          </Link>
        </p>
      )}
    </Modal>
  )
}
