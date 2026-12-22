import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import type { VacantePublica } from '@/api/tipos'
import { rutas } from '@/rutas'
import { IconoBillete, IconoFlechaDerecha, IconoReloj, IconoUbicacion } from '@/ui/Iconos'
import { TituloQueViaja } from '@/ui/movimiento'
import { Insignia } from './Insignia'
import e from './FilaDeVacante.module.css'
import { cn } from '@/ui/shadcn/utils'
import { datosDeLaTarjeta, inicialesDe, recortado, resumenDe } from './busqueda'

export function FilaDeVacante({
  vacante,
  publicada,
  nueva = false,
  alAbrir,
  alElegir,
  elegida = false,
  sinEmpresa = false,
}: {
  vacante: VacantePublica
  /** «Publicada hace 3 días», ya escrito, o nada. */
  publicada?: string | null
  /** Publicada en los últimos tres días: lleva «Nueva». */
  nueva?: boolean
  /** Al abrir la ficha: la lista apunta a qué tarjeta volver. */
  alAbrir?: () => void
  /**
   * Con la pantalla partida: el clic elige en vez de navegar. `porTeclado` es
   * `true` si se pulsó con Intro, para llevar el foco al panel. Con Ctrl, Cmd o
   * Mayús el enlace se abre como siempre: por eso sigue siendo un enlace.
   */
  alElegir?: (porTeclado: boolean) => void
  /** La que se lee en el panel. */
  elegida?: boolean
  /**
   * En el perfil público de la empresa (V85): no repite su nombre, que ya está
   * arriba, y abrir la ficha no cuenta como venir de la lista de `/vacantes`.
   */
  sinEmpresa?: boolean
}) {
  const empresa = recortado(vacante.nombreEmpresa)
  const resumen = resumenDe(vacante)
  const datos = datosDeLaTarjeta(vacante)
  const idTitulo = `vacante-${vacante.id}-titulo`

  function alPulsar(evento: MouseEvent<HTMLAnchorElement>) {
    const conModificador = evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey
    if (alElegir && evento.button === 0 && !conModificador) {
      evento.preventDefault()
      // Intro sobre un enlace dispara un clic con `detail` 0: no hubo puntero.
      alElegir(evento.detail === 0)
      return
    }
    alAbrir?.()
  }

  return (
    <Link
      to={rutas.vacante(vacante.id)}
      aria-labelledby={idTitulo}
      aria-current={elegida ? 'true' : undefined}
      state={alElegir || sinEmpresa ? undefined : { desdeLaLista: true }}
      onClick={alPulsar}
      className={cn(e.fila, alElegir && e.compacta)}
    >
      <Insignia empresa={empresa} logo={vacante.empresa?.logo} />
      <div className={e.nombre}>
        <TituloQueViaja id={vacante.id} idDom={idTitulo} className={e.titulo}>
          {vacante.titulo}
        </TituloQueViaja>
        <div className={e.autor}>
          {empresa && !sinEmpresa && <span>{empresa}</span>}
          {publicada && <span className={e.fecha}>{publicada}</span>}
        </div>
      </div>
      <div className={e.extremo}>
        {nueva && <span className={e.nueva}>Nueva</span>}
        {!alElegir && <IconoFlechaDerecha tamano={19} className={e.flecha} />}
      </div>
      {!alElegir && resumen && <p className={e.resumen}>{resumen}</p>}
      <DatosDeLaVacante datos={datos} />
    </Link>
  )
}

export function DatosDeLaVacante({ datos, conHorario }: {
  datos: ReturnType<typeof datosDeLaTarjeta>
  conHorario?: boolean
}) {
  return (
    <div className={e.datos}>
      {datos.modalidad && <span className={e.modalidad}>{datos.modalidad}</span>}
      {datos.donde && <span><IconoUbicacion tamano={16} />{datos.donde}</span>}
      {conHorario && datos.horario && <span><IconoReloj tamano={16} />{datos.horario}</span>}
      <span className={datos.sueldo.publicado ? e.sueldo : undefined}>
        <IconoBillete tamano={17} />{datos.sueldo.texto}
      </span>
    </div>
  )
}

/** Tonos del mundo para el avatar: índigo, verde, ámbar y gris. */
const TONOS_DE_EMPRESA = [
  'bg-primary/12 text-primary-hover',
  'bg-bien-bruma text-bien',
  'bg-duda-bruma text-duda-tinta',
  'bg-nube-honda text-tinta2',
]

/** El mismo tono para la misma empresa, en la lista y en el panel. */
function tonoDe(empresa: string | null): string {
  let h = 0
  for (const c of empresa ?? '') h = (h * 31 + c.charCodeAt(0)) >>> 0
  return TONOS_DE_EMPRESA[h % TONOS_DE_EMPRESA.length]!
}

/**
 * El avatar de la empresa: redondo y con su tono. Decorativo: el nombre ya va
 * escrito al lado.
 */
export function Iniciales({
  empresa,
  grande = false,
  className,
}: {
  empresa: string | null
  grande?: boolean
  /** Para ocupar otro hueco: el disco del perfil público de la empresa (V85). */
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-semibold',
        tonoDe(empresa),
        grande ? 'size-14 text-lg' : 'size-11 text-sm',
        className,
      )}
    >
      {inicialesDe(empresa) || '·'}
    </span>
  )
}
