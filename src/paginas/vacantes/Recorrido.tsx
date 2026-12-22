import { useState } from 'react'
import { Link } from 'react-router-dom'
import { comoOcurrio, momentoDe, type EstadoPostulacion } from '@/dominio/estados'
import { rutas } from '@/rutas'
import { IconoFlechaDerecha, IconoLapiz, IconoVisto } from '@/ui/Iconos'
import { FranjaQueSeLlena } from '@/ui/movimiento'
import { Hormiga } from './Hormiga'
import e from './Vacantes.module.css'

// Un ejemplo público. Los textos de los cambios y la tarea salen de Mis procesos.
const ESTADO_ACTUAL = 'PRUEBA_TURNO_CANDIDATO'
const CAMBIOS = [
  { fecha: '8 may', estado: 'POSTULADA' },
  { fecha: '9 may', estado: 'PERFIL_CALIFICANDO' },
  { fecha: '9 may', estado: 'PERFIL_POR_CONFIRMAR' },
  { fecha: '12 may', estado: ESTADO_ACTUAL },
] as const satisfies readonly { fecha: string; estado: EstadoPostulacion }[]

const actual = momentoDe(ESTADO_ACTUAL)

function CabeceraDelEjemplo() {
  return (
    <div className={e.cielo}>
      <svg aria-hidden="true" viewBox="0 0 560 158" className={e.paisajeGuia}>
        <circle fill="#fff9e3" cx="433" cy="107" r="78" />
        <g fill="#fff" opacity=".8">
          <use href="#br-nube" transform="translate(220 14) scale(.28)" />
          <use href="#br-nube" transform="translate(474 25) scale(.42)" />
        </g>
        <use href="#br-nevado" transform="translate(303 105) scale(.45 .54)" />
        <use href="#br-nevado" transform="translate(529 84) scale(-.67 .71)" />
        <path fill="#9dafe1" d="M-5 120 46 141 100 125 215 156 277 135 342 160 416 139 454 146 515 112 560 122V161H-5Z" />
        <path fill="#566fbc" d="M0 131 87 150 125 140 222 162H0ZM560 112 520 135 489 136 443 162H560Z" />
        <g fill="white" opacity=".88">
          <use href="#br-nube" transform="translate(-54 120) scale(.42)" />
          <use href="#br-nube" transform="translate(433 122) scale(.45)" />
        </g>
        <path d="M220 160 473 99Q498 92 521 100L560 112V160Z" fill="#6c83ce" />
        <path d="M224 160 486 109 560 118V160Z" fill="#3352a5" />
        <path d="M326 160 505 122 560 134V160Z" fill="var(--profundo)" />
        <path d="M293 146 479 100" stroke="#fff4c8" strokeLinecap="round" strokeWidth="2.5" strokeDasharray="2 7" />
        <path d="M487 102V35" stroke="var(--activo)" strokeWidth="4" strokeLinecap="round" />
        <path d="M489 37Q500 32 516 38T546 37L534 50 545 63Q531 69 516 63T489 63Z" fill="#ff9354"/>
        <g className={e.hormigaGuia}>
          <g transform="translate(335 84) rotate(-13.55 0 47.4) scale(.6)"><Hormiga /></g>
        </g>
      </svg>
      <span>Ejemplo de postulación</span>
      <h3>Analista de datos</h3>
    </div>
  )
}

function EjemploDeSeguimiento() {
  const [pendientes, verPendientes] = useState(false)
  return (
    <div className={e.ejemplo} data-pendientes={pendientes}>
      <CabeceraDelEjemplo />
      <div role="group" aria-label="Explorar el ejemplo" className={e.vistas}>
        <button type="button" aria-pressed={!pendientes} aria-controls="detalle-ejemplo"
          onClick={() => verPendientes(false)}>
          Historial
        </button>
        <button type="button" aria-pressed={pendientes} aria-controls="detalle-ejemplo"
          onClick={() => verPendientes(true)}>
          Pendientes <span>1</span>
        </button>
        <div className={e.indicador}>
          <FranjaQueSeLlena orden={0} className={e.linea} />
        </div>
      </div>
      <div className={e.detalle} id="detalle-ejemplo" aria-live="polite" aria-atomic="true">
        {/* Las dos vistas comparten espacio para evitar saltos al cambiar. */}
        <ol role="list" aria-label="Historial del ejemplo" className={e.cambios} aria-hidden={pendientes}>
          {CAMBIOS.map(({ estado, fecha }, i) => (
            <li key={estado}>
              <span aria-hidden="true">{i < CAMBIOS.length - 1 && <IconoVisto tamano={15} />}</span>
              {comoOcurrio(estado)}
              <small>{fecha}</small>
            </li>
          ))}
        </ol>
        <div className={e.pendiente} aria-hidden={!pendientes}>
          <span><IconoLapiz tamano={24} /></span>
          <div>
            <h4>{actual.titulo}</h4>
            <p>{actual.ayuda}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Recorrido() {
  return (
    <section className={e.recorrido} aria-labelledby="titulo-recorrido">
      <div className={`${e.ancho} ${e.guia}`}>
        <div>
          <h2 id="titulo-recorrido">Sigue de cerca <span>tu postulación</span></h2>
          <p className={e.entradilla}>
            Cada vacante tiene su propio recorrido. En <strong>Mis procesos</strong> puedes ver
            en qué etapa estás, qué cambió y si tienes algo pendiente.
          </p>
          <Link to={rutas.procesos()} className={e.primario}>
            Ver mis procesos <IconoFlechaDerecha />
          </Link>
        </div>
        <EjemploDeSeguimiento />
      </div>
    </section>
  )
}
