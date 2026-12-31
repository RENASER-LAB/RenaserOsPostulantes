import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { verEntradaAlInformeGeneral } from '@/panel/api/informeGeneral'
import { rutas } from '@/rutas'
import piezas from '@/estilos/piezas.module.css'
import e from './BotonInformeGeneral.module.css'

/**
 * La entrada al informe general, en el ranking y en el visor de Informes.
 *
 * Quien no puede verlo no la ve: lo dice el backend, no la sesión. La consulta cuelga de
 * `panel-ranking` para que lo que refresca el ranking —calificar, descartar— refresque también
 * cuántos calificados hay.
 */
export function BotonInformeGeneral({ vacanteId }: { vacanteId: number }) {
  const entrada = useQuery({
    queryKey: ['panel-ranking', vacanteId, 'informe-general'],
    queryFn: () => verEntradaAlInformeGeneral(vacanteId),
    enabled: Number.isFinite(vacanteId),
  })
  if (!entrada.data?.puedeVerlo) return null
  if (entrada.data.calificados >= 2) {
    return (
      <Link className={`${piezas.acentoMenor} ${e.boton}`} to={rutas.adminInformeGeneral(vacanteId)}>
        Informe general
      </Link>
    )
  }
  return (
    <span className={e.falta}>
      <button type="button" disabled className={`${piezas.acentoMenor} ${e.boton}`} aria-describedby="sin-informe-general">
        Informe general
      </button>
      <small id="sin-informe-general">Hacen falta al menos dos postulantes calificados</small>
    </span>
  )
}
