/**
 * «Ajustes de avisos»: la ventana que abre la tuerca de la campana (V92; desde el 25/11/2026).
 *
 * Un solo ajuste por cuenta para los tres canales —WhatsApp, correo y la campana del
 * portal— en una ventana (`<dialog>`). El interruptor de WhatsApp vale para todos sus
 * procesos, los de hoy y los que vengan. Hasta el 25/11/2026 se abría con un botón
 * «Notificaciones» junto al título de «Mis procesos», con una línea de estado y un mensaje
 * flotante que invitaba a activar WhatsApp; los tres se quitaron: la entrada es la tuerca
 * (ver `Campana.tsx`) y la invitación es el paso 3 de la guía de la primera vez (`Guia.tsx`).
 *
 * Lo que se pinta lo decide el backend (`GET /notificaciones`); aquí solo vive lo que dura
 * un clic: «Activando…», el fallo del bot y la confirmación recién llegada.
 *
 * WhatsApp se enciende **siempre con un clic** (09/12/2026, spec whatsapp-con-un-interruptor),
 * haya escrito o no alguna vez al bot desde ese número: queda encendido y, si el bot lo
 * confirma, le llega un WhatsApp. **Activar no abre ningún chat**: el camino por mensaje
 * («Envía el mensaje…», «No nos llegó tu mensaje») desapareció. Los seis estados de la fila:
 *
 *   - apagado: el interruptor gris y el texto del consentimiento (o el de la BAJA);
 *   - activando: encendido, atenuado y quieto, con «Activando…»;
 *   - recién activado: verde, «Te mandamos un WhatsApp para confirmarlo.» y el recuadro
 *     «Te llegan al +51 … · Cambiar número»;
 *   - encendido: lo mismo sin la línea de la confirmación;
 *   - error del bot: apagado y «No pudimos activarlo…» en rojo;
 *   - sin celular: el campo y «Guardar», sin interruptor.
 *
 * «¿Tienes dudas?» es un bloque aparte, bajo los tres canales, y solo sale con WhatsApp
 * encendido: abre el chat del bot con «Hola, tengo una duda sobre mi postulación» ya escrito.
 * Escribir ahí no cambia el interruptor. En la aplicación de Android se navega y el sistema se
 * lo da a WhatsApp.
 *
 * En el teléfono la ventana se pinta como la hoja inferior de la campana, con una flecha
 * «Volver a tus avisos» en vez de la ×: es la misma hoja que cambia de contenido.
 */

import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { esLaAplicacion } from '@/api/almacenNativo'
import { ErrorApi } from '@/api/cliente'
import {
  activarWhatsapp,
  apagarWhatsapp,
  cambiarCelular,
  cambiarNotificaciones,
  misNotificaciones,
} from '@/api/portal'
import type { Notificaciones, WhatsappDeLaCuenta } from '@/api/tipos'
import { comoE164, MENSAJE_CELULAR, MENSAJE_TELEFONO_EN_USO } from '@/dominio/celular'
import { rutas } from '@/rutas'
import { CampoCelular } from '@/ui/campos/CampoCelular'
import { IconoAnterior, IconoCruz, IconoPantalla, IconoSobre, IconoWhatsapp } from '@/ui/Iconos'
import estilos from './Ajustes.module.css'

export const CLAVE_NOTIFICACIONES = ['notificaciones'] as const

/** Lo que firma al encenderlo: el texto WHATSAPP_CUENTA 1.0 del backend, palabra por palabra. */
export const CONSENTIMIENTO_WHATSAPP_CUENTA =
  'Al activarlo aceptas recibir por WhatsApp las novedades de tus procesos. Escribe BAJA cuando quieras dejarlo.'

export const NO_SE_PUDO_ACTIVAR = 'No pudimos activarlo. Vuelve a intentarlo en un momento.'

/** Los tres canales de la cuenta. Lo comparten la campana, la ventana y la guía. */
export function useNotificaciones(activa = true) {
  return useQuery({ queryKey: CLAVE_NOTIFICACIONES, queryFn: misNotificaciones, enabled: activa })
}

export const CONFIRMACION_ENVIADA = 'Te mandamos un WhatsApp para confirmarlo.'

/**
 * El puntito verde de la tuerca: WhatsApp se puede activar y no está encendido (apagado, sin
 * número, por BAJA o con un número nuevo). Nunca un texto.
 */
export function whatsappPorActivar(datos: Notificaciones | undefined): boolean {
  if (!datos?.whatsapp.disponible) return false
  return datos.whatsapp.estado !== 'ACTIVO'
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic']

/**
 * «2026-11-12» → «12 nov». Por partes y no con `new Date`: un día suelto se lee como medianoche
 * UTC, y en Lima eso cae en el día anterior.
 */
export function diaCorto(dia: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia ?? '')
  if (!m) return null
  const mes = MESES[Number(m[2]) - 1]
  return mes ? `${Number(m[3])} ${mes}` : null
}

/** El código de un error del backend (`TELEFONO_EN_USO`, `SIN_CELULAR`…), si lo trae. */
function codigoDe(causa: unknown): string | undefined {
  return causa instanceof ErrorApi && typeof causa.cuerpo === 'object' && causa.cuerpo !== null
    ? (causa.cuerpo as { codigo?: string }).codigo
    : undefined
}

/**
 * Lo que dura un clic en la fila de WhatsApp. `fallo` es el de activar (el interruptor vuelve
 * a apagado); `falloAlApagar`, el de apagar (sigue encendido).
 */
type Fase = 'reposo' | 'activando' | 'apagando' | 'fallo' | 'falloAlApagar' | 'confirmado'

/** Lo que la campana y la guía le piden a la ventana. */
export interface ManejoDeAjustes {
  abrir: () => void
  /** Abre y enciende WhatsApp: el «Activar WhatsApp» de la guía, como el interruptor. */
  abrirYActivar: () => void
  /** Abre con el foco en el campo del celular: activar sin número empieza por ahí. */
  abrirEnElNumero: () => void
}

interface PropsVentana {
  ref?: Ref<ManejoDeAjustes>
  /** La flecha del teléfono: la ventana se cierra y vuelve la hoja de los avisos. */
  alVolverALosAvisos: () => void
  /** Se cerró por cualquier camino: la ×, Esc, el velo o la flecha. */
  alCerrar?: () => void
}

export function VentanaDeAjustes({ ref, alVolverALosAvisos, alCerrar }: PropsVentana) {
  const cache = useQueryClient()
  const [abierta, setAbierta] = useState(false)
  const consulta = useNotificaciones(abierta)
  const datos = consulta.data
  const ventana = useRef<HTMLDialogElement>(null)
  const campoNumero = useRef<HTMLInputElement>(null)
  const idTitulo = useId()
  const [fase, setFase] = useState<Fase>('reposo')
  const [alNumero, setAlNumero] = useState(false)
  const { key: laRuta } = useLocation()

  /*
    La ventana vive en la cabecera y no se va con la pantalla: si se cambia de ruta con ella
    abierta, se cierra. Si no, se quedaría encima del destino con todo lo de debajo inerte, y
    «Cambiar número» llegaría al celular sin poder ponerle el foco.
  */
  useEffect(() => {
    if (ventana.current?.open) ventana.current.close()
  }, [laRuta])

  // Sin número: el foco al campo en cuanto la fila está pintada.
  useEffect(() => {
    if (!abierta || !alNumero || !campoNumero.current) return
    campoNumero.current.focus()
    setAlNumero(false)
  }, [abierta, alNumero, datos])

  /*
    Lo que devuelve el servidor tras un cambio manda sobre una lectura que siguiera en
    camino: al abrir la ventana se vuelve a pedir el estado, y si esa respuesta (anterior al
    cambio) llegara después, pintaría lo de antes. Se cancela y luego se guarda.
  */
  async function guardar(nuevos: Notificaciones) {
    await cache.cancelQueries({ queryKey: CLAVE_NOTIFICACIONES })
    cache.setQueryData(CLAVE_NOTIFICACIONES, nuevos)
  }

  function mostrar() {
    setAbierta(true)
    const dialogo = ventana.current
    if (dialogo && !dialogo.open) dialogo.showModal()
  }

  function cerrar() {
    ventana.current?.close()
  }

  /** Un clic, sin abrir ningún chat: lo enciende y dice si el bot le mandó la confirmación. */
  async function activar() {
    if (fase === 'activando' || fase === 'apagando') return
    setFase('activando')
    try {
      const hecho = await activarWhatsapp()
      await guardar(hecho.notificaciones)
      setFase(hecho.confirmacionEnviada ? 'confirmado' : 'reposo')
    } catch (causa) {
      const codigo = codigoDe(causa)
      if (codigo === 'SIN_CELULAR' || codigo === 'NO_DISPONIBLE') {
        // El servidor sabe algo que esta pantalla no: se vuelve a pedir y la fila cambia sola.
        setFase('reposo')
        void cache.invalidateQueries({ queryKey: CLAVE_NOTIFICACIONES })
      } else {
        setFase('fallo')
      }
    }
  }

  async function apagar() {
    if (fase === 'activando' || fase === 'apagando') return
    setFase('apagando')
    try {
      await guardar(await apagarWhatsapp())
      setFase('reposo')
    } catch {
      setFase('falloAlApagar')
    }
  }

  useImperativeHandle(ref, () => ({
    abrir: mostrar,
    abrirYActivar: () => {
      mostrar()
      void activar()
    },
    abrirEnElNumero: () => {
      setAlNumero(true)
      mostrar()
    },
  }))

  return (
    <dialog
      ref={ventana}
      className={estilos.ventana}
      aria-labelledby={idTitulo}
      onClose={() => {
        setAbierta(false)
        setAlNumero(false)
        if (fase !== 'activando' && fase !== 'apagando') setFase('reposo')
        alCerrar?.()
      }}
      onClick={(e) => {
        // Tocar el velo (el propio <dialog>, fuera de su caja) la cierra.
        if (e.target === e.currentTarget) {
          cerrar()
          return
        }
        /*
          Un enlace a otra pantalla del portal también, en el mismo clic: antes de que el
          destino se pinte y quiera el foco (el celular de «Mi cuenta» lo pide al montarse).
          El chat de WhatsApp se abre en otra pestaña y la ventana se queda.
        */
        const enlace = (e.target as Element).closest('a[href]')
        if (enlace && enlace.getAttribute('target') !== '_blank') cerrar()
      }}
    >
      <span className={estilos.asa} aria-hidden="true" />
      <div className={estilos.cabeza}>
        <button
          type="button"
          className={estilos.volver}
          onClick={() => {
            cerrar()
            alVolverALosAvisos()
          }}
          aria-label="Volver a tus avisos"
        >
          <IconoAnterior tamano={20} />
        </button>
        <div className={estilos.cabezaTextos}>
          <h2 id={idTitulo} className={estilos.titulo}>
            Ajustes de avisos
          </h2>
          <p className={estilos.subtitulo}>Para todos tus procesos.</p>
        </div>
        <button type="button" className={estilos.cerrar} onClick={cerrar} aria-label="Cerrar">
          <IconoCruz tamano={18} />
        </button>
      </div>

      {!datos && consulta.isError && (
        <p className={`${estilos.cargando} ${estilos.notaFallo}`} role="alert">
          No pudimos cargar tus ajustes. Vuelve a intentarlo en un momento.
        </p>
      )}
      {!datos && !consulta.isError && (
        <p className={estilos.cargando} aria-busy="true">
          Cargando…
        </p>
      )}

      {datos && (
        <>
          <div className={estilos.canales}>
            {datos.whatsapp.disponible && (
              <FilaWhatsapp
                whatsapp={datos.whatsapp}
                fase={fase}
                campoNumero={campoNumero}
                alActivar={() => void activar()}
                alApagar={() => void apagar()}
                alGuardarNumero={() => void cache.invalidateQueries({ queryKey: CLAVE_NOTIFICACIONES })}
              />
            )}
            <FilaInterruptor
              canal="correo"
              nombre="Correo"
              detalle={datos.correo.destino ?? ''}
              icono={<IconoSobre tamano={18} />}
              activo={datos.correo.activo}
              aviso="No te llegarán por correo los plazos de tus pruebas. Los verás aquí, en el portal."
              alGuardar={guardar}
            />
            <FilaInterruptor
              canal="portal"
              nombre="En el portal"
              detalle="La campana de arriba"
              icono={<IconoPantalla tamano={18} />}
              activo={datos.portal.activo}
              aviso="La campana dejará de marcar novedades. Tus procesos siguen mostrando su estado."
              alGuardar={guardar}
            />
          </div>

          {datos.whatsapp.disponible && <TienesDudas whatsapp={datos.whatsapp} fase={fase} />}
        </>
      )}
    </dialog>
  )
}

// ---------- WhatsApp ----------

interface PropsFilaWhatsapp {
  whatsapp: WhatsappDeLaCuenta
  fase: Fase
  /** El campo del celular, para llevarle el foco cuando la guía abre la ventana sin número. */
  campoNumero: RefObject<HTMLInputElement | null>
  alActivar: () => void
  alApagar: () => void
  alGuardarNumero: () => void
}

function FilaWhatsapp({ whatsapp, fase, campoNumero, alActivar, alApagar, alGuardarNumero }: PropsFilaWhatsapp) {
  const { estado, numero } = whatsapp
  const sinNumero = estado === 'SIN_NUMERO'
  const ocupado = fase === 'activando' || fase === 'apagando'
  // Mientras se activa, el interruptor ya se ve encendido; mientras se apaga, ya apagado.
  const encendido = fase === 'activando' || (estado === 'ACTIVO' && fase !== 'apagando')
  // Encendido de verdad: lo que dice el servidor, no lo que se está pidiendo.
  const activo = estado === 'ACTIVO' && !ocupado

  let nota: ReactNode
  if (fase === 'activando') {
    nota = <p className={estilos.nota}>Activando…</p>
  } else if (fase === 'fallo') {
    nota = (
      <p className={`${estilos.nota} ${estilos.notaFallo}`} role="alert">
        {NO_SE_PUDO_ACTIVAR}
      </p>
    )
  } else if (fase === 'apagando') {
    nota = null
  } else if (sinNumero) {
    nota = <AltaDeNumero campo={campoNumero} alGuardar={alGuardarNumero} />
  } else if (activo) {
    nota = (
      <>
        {fase === 'confirmado' && (
          <p className={`${estilos.nota} ${estilos.notaBien}`} role="status">
            {CONFIRMACION_ENVIADA}
          </p>
        )}
        {fase === 'falloAlApagar' && (
          <p className={`${estilos.nota} ${estilos.notaFallo}`} role="alert">
            No pudimos apagarlo. Vuelve a intentarlo en un momento.
          </p>
        )}
        <p className={estilos.destino}>
          <span>
            Te llegan al <strong className={estilos.numero}>{numero}</strong>
          </span>
          <Link to={rutas.celularDeLaCuenta()} className={estilos.cambiarNumero}>
            Cambiar número
          </Link>
        </p>
      </>
    )
  } else if (whatsapp.porBaja) {
    const dia = diaCorto(whatsapp.bajaEn)
    nota = (
      <p className={estilos.nota}>
        Lo apagaste escribiendo BAJA{dia ? ` el ${dia}` : ''}. Actívalo y vuelves a recibir por aquí las
        novedades de tus procesos; te llegará un mensaje para confirmarlo. Escribe BAJA cuando quieras dejarlo.
      </p>
    )
  } else {
    nota = <p className={estilos.nota}>{CONSENTIMIENTO_WHATSAPP_CUENTA}</p>
  }

  return (
    <div className={`${estilos.canal} ${estilos.canalWhatsapp}`} data-encendido={activo || undefined}>
      <span className={estilos.sello}>
        <IconoWhatsapp tamano={18} />
      </span>
      <div>
        <p className={estilos.nombre}>
          WhatsApp <span className={estilos.recomendado}>Recomendado</span>
        </p>
        {/* Encendido, el número va en su recuadro («Te llegan al…»): aquí no se repite. */}
        {!activo && <p className={`${estilos.detalle} ${estilos.numero}`}>{sinNumero ? 'Sin número' : numero}</p>}
      </div>
      {sinNumero ? (
        <span />
      ) : (
        <button
          type="button"
          role="switch"
          className={`${estilos.interruptor} ${estilos.interruptorVerde}`}
          aria-checked={encendido}
          aria-label="Notificaciones por WhatsApp"
          aria-busy={ocupado || undefined}
          disabled={ocupado}
          onClick={estado === 'ACTIVO' ? alApagar : alActivar}
        />
      )}
      {nota}
    </div>
  )
}

/**
 * «¿Tienes dudas?»: aparte del interruptor y solo con WhatsApp encendido —ni apagado, ni
 * activando, ni con el error, ni sin celular—. Abre el chat del bot con el mensaje ya escrito;
 * escribir ahí no enciende ni apaga nada.
 */
function TienesDudas({ whatsapp, fase }: { whatsapp: WhatsappDeLaCuenta; fase: Fase }) {
  const idTitulo = useId()
  const chat = whatsapp.chatDeDudas
  if (whatsapp.estado !== 'ACTIVO' || !chat || fase === 'activando' || fase === 'apagando') return null
  return (
    <section className={estilos.dudas} aria-labelledby={idTitulo}>
      <div>
        <h3 id={idTitulo} className={estilos.dudasTitulo}>
          ¿Tienes dudas?
        </h3>
        <p className={estilos.dudasTexto}>Escríbenos por WhatsApp.</p>
      </div>
      <a
        className={estilos.abrirChat}
        href={chat}
        target="_blank"
        rel="noreferrer"
        onClick={(evento) => {
          // En la aplicación de Android se navega y el sistema se lo da a WhatsApp.
          if (!esLaAplicacion()) return
          evento.preventDefault()
          window.location.href = chat
        }}
      >
        Abrir chat <span aria-hidden="true">↗</span>
      </a>
    </section>
  )
}

/** Sin número: el campo y «Guardar», con el mismo guardado que «Mi cuenta». */
function AltaDeNumero({ campo, alGuardar }: { campo: RefObject<HTMLInputElement | null>; alGuardar: () => void }) {
  const cache = useQueryClient()
  const [escrito, setEscrito] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!escrito.trim()) {
      setError('Escribe tu celular.')
      return
    }
    if (comoE164(escrito) === null) {
      setError(MENSAJE_CELULAR)
      return
    }
    setError(null)
    setGuardando(true)
    try {
      await cambiarCelular(escrito)
      await cache.invalidateQueries({ queryKey: ['mi-celular'] })
      alGuardar()
    } catch (causa) {
      if (codigoDe(causa) === 'TELEFONO_EN_USO') {
        setError(MENSAJE_TELEFONO_EN_USO)
      } else {
        setError(causa instanceof Error && causa.message ? causa.message : MENSAJE_CELULAR)
      }
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className={`${estilos.nota} ${estilos.altaNumero}`} onSubmit={(e) => void enviar(e)} noValidate>
      <div className={estilos.filaNumero}>
        <CampoCelular
          ref={campo}
          etiqueta="Agrega tu celular para recibir avisos por WhatsApp."
          autoComplete="tel-national"
          valor={escrito}
          alCambiar={(valor) => {
            setEscrito(valor)
            setError(null)
          }}
          error={error ?? undefined}
        />
        <button type="submit" className={estilos.guardar} disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

// ---------- Correo y portal ----------

interface PropsFilaInterruptor {
  canal: 'correo' | 'portal'
  nombre: string
  detalle: string
  icono: ReactNode
  activo: boolean
  /** Lo que se dice debajo del interruptor cuando está apagado. */
  aviso: string
  alGuardar: (nuevos: Notificaciones) => Promise<void>
}

function FilaInterruptor({ canal, nombre, detalle, icono, activo, aviso, alGuardar }: PropsFilaInterruptor) {
  const [guardando, setGuardando] = useState(false)
  const [fallo, setFallo] = useState(false)

  async function cambiar() {
    setGuardando(true)
    setFallo(false)
    try {
      await alGuardar(await cambiarNotificaciones({ [canal]: !activo }))
    } catch {
      setFallo(true)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className={estilos.canal} data-encendido={activo || undefined}>
      <span className={estilos.sello}>{icono}</span>
      <div>
        <p className={estilos.nombre}>{nombre}</p>
        <p className={estilos.detalle}>{detalle}</p>
      </div>
      <button
        type="button"
        role="switch"
        className={estilos.interruptor}
        aria-checked={activo}
        aria-label={`Notificaciones ${canal === 'correo' ? 'por correo' : 'en el portal'}`}
        aria-busy={guardando || undefined}
        disabled={guardando}
        onClick={() => void cambiar()}
      />
      {fallo && (
        <p className={`${estilos.nota} ${estilos.notaFallo}`} role="alert">
          No pudimos guardar el cambio. Vuelve a intentarlo en un momento.
        </p>
      )}
      {!activo && !fallo && <p className={`${estilos.nota} ${estilos.notaAviso}`}>{aviso}</p>}
    </div>
  )
}
