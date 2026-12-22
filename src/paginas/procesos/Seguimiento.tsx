/** Un hito por etapa de la vacante, en el orden del servidor. Solo el detalle conoce
 * las fechas de entrada y el punto de cierre. La lista usa etiquetas breves. */
import { Link } from 'react-router-dom'
import type { MiPostulacion } from '@/api/tipos'
import {
  esFinal,
  leTocaAlCandidatoEn,
  momentoDeLaEtapa,
  recorridoDe,
  type Etapa,
  type Hito,
} from '@/dominio/estados'
import { describirAntiguedad, formatearFechaCorta } from '@/dominio/reloj'
import { rutas } from '@/rutas'
import { IconoFlechaDerecha, IconoReloj, IconoSello, IconoVisto, IconoInformacion } from '@/ui/Iconos'
import estilos from './Seguimiento.module.css'

/** Como suena cada estado de tramo para quien no ve la pantalla. */
function comoSeOye(paso: Hito['paso'], leToca: boolean): string {
  if (paso === 'cumplida') return 'Etapa superada.'
  if (paso === 'cortada') return 'El proceso terminó en esta etapa.'
  if (paso === 'pendiente') return 'Etapa pendiente.'
  return leToca ? 'Etapa en curso: te toca a ti.' : 'Etapa en curso: en revisión del equipo.'
}

/** El nombre del tramo. Es lo que el candidato hace, no como se llama la etapa. */
const QUE_PASA_EN: Record<string, string> = {
  PERFIL: 'Tu perfil',
  PRUEBA: 'La prueba del puesto',
  SIMULACION: 'La simulación de trabajo',
  VALIDACION: 'El periodo de validación',
  DECISION: 'La decisión final',
}

/** Lo que le espera en las etapas que todavia no ha alcanzado. */
const QUE_LE_ESPERA: Record<string, string> = {
  PERFIL: 'Tu currículum y una evaluación escrita.',
  PRUEBA: 'Un encargo real del puesto, con tiempo medido.',
  SIMULACION: 'Una sesión de trabajo, con fecha a elegir.',
  VALIDACION: 'Un periodo corto trabajando de verdad.',
  DECISION: 'Una persona decide, mirando todo el recorrido.',
}

interface Props {
  postulacion: MiPostulacion
  /**
   * Cuando se alcanzo cada etapa. Solo la pantalla de detalle las tiene: la
   * lista de postulaciones no trae historial, y una fecha inventada seria peor
   * que ninguna.
   */
  fechas?: Partial<Record<Etapa, string>>
  /** Donde se detuvo una postulacion terminada, si se sabe. */
  etapaDeCorte?: Etapa
  compacto?: boolean
}

export function Seguimiento({ postulacion, fechas, etapaDeCorte, compacto = false }: Props) {
  const hitos = recorridoDe(postulacion.estado, postulacion.etapas, etapaDeCorte)
  const momento = momentoDeLaEtapa(
    postulacion.estado,
    postulacion.instrumentoEtapaTecnica,
    postulacion.pruebaSinCompletar,
  )
  const leToca = leTocaAlCandidatoEn(postulacion)
  const final = esFinal(postulacion.estado)

  // Solo la etapa que viene ahora explica en que consiste. Explicarlas todas
  // repetia el mismo parrafo en cada postulacion y enterraba lo unico que hay
  // que leer: lo que toca hoy.
  const siguiente = hitos.find((h) => h.paso === 'pendiente')?.clave
  const enCurso = hitos.find((h) => h.paso === 'en_curso')

  return (
    <div className={estilos.recorrido} data-compacto={compacto}>
      {/* Tantos tramos como etapas tiene su vacante: llenan el ancho entre todos. */}
      <ol
        className={estilos.banda}
        role="list"
        aria-label="Etapas de la postulación"
        style={{ ['--tramos' as string]: Math.max(hitos.length, 1) }}
      >
        {hitos.map((hito) => (
          <Tramo
            key={hito.clave}
            hito={hito}
            compacto={compacto}
            esSiguiente={hito.clave === siguiente}
            fecha={fechas?.[hito.clave]}
            leToca={leToca}
            final={final}
          />
        ))}
      </ol>

      {/*
        El panel del tramo abierto. Fuera de la lista y no dentro de un `<li>`:
        una lista de cinco etapas cuyo tercer elemento pesa diez veces mas que
        los otros deja de leerse como una secuencia de cinco.
      */}
      {enCurso && !final && leToca && momento.accion && (
        <div className={estilos.abierto}>
          <div>
            <h3>{momento.titulo}</h3>
            <p>{momento.ayuda}</p>
          </div>
          <div className={estilos.abiertoPie}>
            <Link className={estilos.accion} to={momento.accion.destino(postulacion.uuid)}>
              {momento.accion.etiqueta} <IconoFlechaDerecha tamano={18} />
            </Link>
            <span className={estilos.plazo}>
              <IconoReloj tamano={14} /> {describirAntiguedad(postulacion.diasSinCambio)}
            </span>
          </div>
        </div>
      )}
      {!compacto && !final && !leToca && <Espera postulacion={postulacion} />}
    </div>
  )
}

function Tramo({ hito, esSiguiente, fecha, leToca, final, compacto }: {
  hito: Hito
  esSiguiente: boolean
  fecha?: string
  leToca: boolean
  final: boolean
  compacto: boolean
}) {
  const enCurso = hito.paso === 'en_curso'
  return (
    <li className={estilos.tramo} data-paso={hito.paso} aria-current={enCurso ? 'step' : undefined}>
      <span className={estilos.punto} aria-hidden="true">
        {hito.paso === 'cumplida' && <IconoVisto tamano={16} />}
        {enCurso && !leToca && <IconoReloj tamano={16} />}
      </span>
      <div>
        <p className={estilos.nombre}>{compacto ? hito.etiqueta : QUE_PASA_EN[hito.clave] ?? hito.etiqueta}</p>
        <span className="solo-lectores">{comoSeOye(hito.paso, leToca)}</span>
        {!compacto && (
          <>
            {fecha && (
              <p className={estilos.detalle}>
                <time dateTime={fecha}>{formatearFechaCorta(fecha)}</time>
              </p>
            )}
            {hito.paso === 'pendiente' && !final && esSiguiente && (
              <p className={estilos.detalle}>{QUE_LE_ESPERA[hito.clave]}</p>
            )}
            {hito.paso === 'cortada' && <p className={estilos.detalle}>El proceso terminó aquí.</p>}
          </>
        )}
      </div>
    </li>
  )
}

export function Espera({ postulacion }: { postulacion: MiPostulacion }) {
  const momento = momentoDeLaEtapa(
    postulacion.estado, postulacion.instrumentoEtapaTecnica, postulacion.pruebaSinCompletar,
  )
  return (
    <div className={estilos.espera}>
      <IconoReloj tamano={22} />
      <div>
        <h3>{momento.titulo}</h3>
        <p>{momento.ayuda} <b>No tienes que hacer nada.</b></p>
      </div>
    </div>
  )
}

const COMO_TERMINO: Record<string, { titulo: string; texto: string; bien?: true }> = {
  CONTRATADO: {
    titulo: 'Te damos la bienvenida',
    texto: 'La empresa te contrató. Abre el detalle para ver el resultado y tu recorrido.',
    bien: true,
  },
  NO_CONTINUA: {
    titulo: 'Gracias por participar',
    texto:
      'Tu postulación no continúa en esta ocasión. En el detalle puedes revisar tu recorrido y explorar otras vacantes.',
  },
  CERRADA: {
    titulo: 'Esta postulación está cerrada',
    texto:
      'Terminó sin llegar a una decisión y ya no recibirás avisos de esta vacante. Cerrarla no elimina tus datos: eso se pide por separado.',
  },
}

export function Cierre({ estado }: { estado: string }) {
  const termino = COMO_TERMINO[estado]
  if (!termino) return null
  return (
    <div className={estilos.cierre} data-bienvenida={termino.bien}>
      {termino.bien ? <IconoSello tamano={26} /> : <IconoInformacion tamano={22} />}
      <div>
        <h3>{termino.titulo}</h3>
        <p>{termino.texto}</p>
        {!termino.bien && <Link to={rutas.vacantes()}>Ver las vacantes abiertas</Link>}
      </div>
    </div>
  )
}
