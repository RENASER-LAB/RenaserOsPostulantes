/**
 * El rótulo «Etapa N / …» de las pantallas de cada etapa (V95).
 *
 * El número es la posición de la etapa en el recorrido de SU vacante: en Perfil → Simulación →
 * Prueba, la prueba es la etapa 3. Mientras el recorrido no ha llegado —o si la etapa no está en
 * él— el rótulo va sin número («Prueba del puesto»), nunca con uno equivocado.
 *
 * El recorrido sale de lo que el portal ya tiene: el detalle del proceso, si está en la caché
 * (se llega desde «Mis procesos» o su detalle), o la lista de «Mis procesos», que se pide si
 * hace falta. **No pregunta por el detalle del proceso** (`verPostulacion`): esa consulta es la
 * que decide si la vacante se retiró (`useVacanteRetirada`), y pedirla de rebote la confundiría.
 */

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { misPostulaciones } from '@/api/portal'
import type { MiPostulacionDetalle } from '@/api/tipos'
import { numeroDeEtapa, rotuloDeEtapa, type Etapa } from '@/dominio/estados'

export function useRotuloDeEtapa(uuid: string, etapa: Etapa, nombre: string): string {
  const cache = useQueryClient()
  const delDetalle =
    uuid === '' ? undefined : cache.getQueryData<MiPostulacionDetalle>(['postulacion', uuid])?.resumen?.etapas
  const lista = useQuery({
    queryKey: ['postulaciones'],
    queryFn: () => misPostulaciones(),
    enabled: uuid !== '' && delDetalle === undefined,
    staleTime: 60_000,
    retry: false,
  })
  const etapas = delDetalle ?? lista.data?.find((p) => p.uuid === uuid)?.etapas
  return rotuloDeEtapa(numeroDeEtapa(etapa, etapas), nombre)
}
