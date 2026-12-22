import { Link } from 'react-router-dom'
import type { VacantePublica } from '@/api/tipos'
import { Insignia } from './Insignia'
import { rutas } from '@/rutas'
import { IconoBillete, IconoFlechaDerecha, IconoEdificio, IconoReloj, IconoUbicacion } from '@/ui/Iconos'
import { TarjetaQueResponde, TituloQueViaja } from '@/ui/movimiento'
import { datosDeLaTarjeta, lineaDeLaTarjeta, recortado, resumenDe } from './busqueda'
import { Panorama } from './Ilustraciones'
import estilos from './Tarjeta.module.css'

export function Tarjeta({
  vacante,
  publicada,
  desdeLaLista,
  alAbrir,
  forma = 'dePie',
  vista = 0,
}: {
  vacante: VacantePublica
  /** «Publicada hace 3 días», ya escrito, o nada. */
  publicada?: string | null
  /**
   * Si se abre desde `/vacantes`: la ficha lo lee para que «← Volver a las
   * vacantes» vuelva a la lista tal como estaba, y no a una lista limpia.
   */
  desdeLaLista?: boolean
  alAbrir?: () => void
  /** `dePie` en la portada. La lista de `/vacantes` usa `FilaDeVacante`. */
  forma?: 'dePie' | 'aLoAncho'
  /** El fondo ilustrado depende de la posición en portada, no del lugar del puesto. */
  vista?: number
}) {
  // Casi todos los campos de la vacante pueden venir vacios —o con solo
  // espacios, que cuenta igual—, asi que se elige el primero que traiga algo en
  // vez de dar por hecho ninguno. El resumen sale de la misma regla que cuenta
  // la completitud en `busqueda.ts`: la tarjeta y el orden no discrepan.
  const resumen = resumenDe(vacante)
  const empresa = recortado(vacante.nombreEmpresa)
  const idTitulo = `vacante-${vacante.id}-titulo`
  const enlace = {
    to: rutas.vacante(vacante.id),
    'aria-labelledby': idTitulo,
    state: desdeLaLista ? { desdeLaLista: true } : undefined,
    onClick: alAbrir,
  }
  // B · este titulo viaja hasta el titular de la ficha.
  const titulo = (
    <TituloQueViaja id={vacante.id} idDom={idTitulo} className={estilos.tituloVacante}>
      {vacante.titulo}
    </TituloQueViaja>
  )

  if (forma === 'aLoAncho') {
    const datos = datosDeLaTarjeta(vacante)
    return (
      <TarjetaQueResponde className={`${estilos.vacante} ${estilos.aLoAncho}`}>
        <Link className={estilos.enlaceALoAncho} {...enlace}>
          <div className={estilos.cuerpo}>
            {publicada && <span className={estilos.cuando}>{publicada}</span>}
            {titulo}
            {empresa && <span className={estilos.empresa}>{empresa}</span>}
            {resumen && <p className={estilos.resumenCorto}>{resumen}</p>}
          </div>
          <div className={estilos.datos}>
            {datos.donde && (
              <span className={estilos.dato}>
                <IconoUbicacion tamano={16} className={estilos.iconoDato} />
                {datos.donde}
              </span>
            )}
            {datos.modalidad && (
              <span className={estilos.dato}>
                <IconoEdificio tamano={16} className={estilos.iconoDato} />
                {datos.modalidad}
              </span>
            )}
            {datos.horario && (
              <span className={estilos.dato}>
                <IconoReloj tamano={16} className={estilos.iconoDato} />
                {datos.horario}
              </span>
            )}
            {/* El sueldo publicado pesa: es lo que el ojo busca al bajar por la lista. */}
            <span className={`${estilos.dato} ${datos.sueldo.publicado ? estilos.sueldoPublicado : ''}`}>
              <IconoBillete tamano={16} className={estilos.iconoDato} />
              {datos.sueldo.texto}
            </span>
          </div>
        </Link>
      </TarjetaQueResponde>
    )
  }

  const donde = lineaDeLaTarjeta(vacante)
  const { horario, sueldo } = datosDeLaTarjeta(vacante)
  return (
    <TarjetaQueResponde className={estilos.portada}>
      <Link className={estilos.enlaceVacante} {...enlace} data-vista={vista}>
        <div className={estilos.panorama}>
          <Panorama vista={vista} />
          <span className={estilos.flecha}><IconoFlechaDerecha tamano={19} /></span>
        </div>
        <div className={estilos.contenido}>
          <div className={estilos.autor}>
            <Insignia empresa={empresa} logo={vacante.empresa?.logo} />
            {empresa && <span>{empresa}</span>}
          </div>
          {titulo}
          {donde && <span className={estilos.donde}><IconoUbicacion tamano={17} />{donde}</span>}
          {resumen && <p className={estilos.queSeHace}>{resumen}</p>}
          <div className={estilos.pieVacante}>
            <span className={sueldo.publicado ? estilos.sueldoPublicado : undefined}>
              <IconoBillete tamano={17} />{sueldo.texto}
            </span>
            {horario && <span><IconoReloj tamano={17} />{horario}</span>}
          </div>
          {publicada && <span className={estilos.fecha}>{publicada}</span>}
        </div>
      </Link>
    </TarjetaQueResponde>
  )
}

/** El nombre de la empresa ya aparece en texto junto al logo. */
