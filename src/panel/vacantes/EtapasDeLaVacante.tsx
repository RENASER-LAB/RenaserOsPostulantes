/**
 * «Etapas de esta vacante» (V95): el primer bloque de la tuerca.
 *
 * Arriba, la barra del recorrido con las etapas encendidas en su orden. Debajo, una fila por
 * etapa del catálogo: su casilla, su nombre, su ⓘ con la explicación y, si se puede mover, las
 * flechas Subir y Bajar. El Perfil Integral va marcado y desactivado, con «Siempre primera». La
 * Decisión (V98) va abajo del todo, sin flechas y con «Siempre última»: se apaga y se enciende,
 * pero no se mueve, y la etapa de encima no se puede bajar por debajo de ella.
 *
 * **Cada cambio se guarda en el acto**, como los demás ajustes de la tuerca, en el mismo turno
 * (`turnoDeLaVacante`): dos cambios seguidos se aplican en orden. Se pinta en el momento y, si
 * el servidor dice que no —llegó un postulante entretanto—, vuelve a lo guardado y el error sale
 * al pie de la configuración.
 *
 * Con el primer postulante las casillas y las flechas se desactivan con «Fijo desde el primer
 * postulante». Sin el permiso de configurarla, el bloque se ve en lectura.
 *
 * Mover una etapa apagada no cambia el recorrido —solo dónde quedaría si se enciende— y por eso
 * no se guarda: es lo que muestra la maqueta aprobada.
 */

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { cambiarEtapas, verCatalogos } from '../api/panel'
import type { VacantePanel } from '../api/tipos'
import { Guia } from '../ui/Guia'
import { IconoAbajo, IconoArriba } from '@/ui/Iconos'
import { BotonIcono } from './preguntas/piezas'
import {
  conLaUltimaAlFinal,
  etapaQueVaUltima,
  etapasOfrecidas,
  filasDeLaLista,
  recorridoDe,
  type FilaDeEtapa,
} from './etapasDeLaVacante'
import { turnoDeLaVacante } from './turnoDeLaVacante'
import estilos from './EtapasDeLaVacante.module.css'

/** Cómo se nombra cada etapa en la tuerca, si no vale el nombre largo del catálogo. */
const NOMBRE_EN_LA_TUERCA: Record<string, string> = {
  PERFIL_INTEGRAL: 'Perfil Integral',
}

const nombreDe = (etapa: FilaDeEtapa) => NOMBRE_EN_LA_TUERCA[etapa.codigo] ?? etapa.nombre

/** El rótulo de una etapa con sitio fijo, en lugar de sus flechas; `null` si se puede mover. */
function rotuloDelSitioFijo(etapa: FilaDeEtapa): string | null {
  if (etapa.fija) return 'Siempre primera'
  if (etapa.fijaUltima) return 'Siempre última'
  return null
}

export const FIJO_DESDE_EL_PRIMERO = 'Fijo desde el primer postulante'

interface Props {
  vacante: VacantePanel
  /**
   * Releer la vacante: lo que se ve al final es lo que el servidor guardó. Si devuelve una
   * promesa, el guardado no termina hasta que el refresco llega, y la barra no parpadea.
   */
  alGuardar: () => unknown
  alFallar: (causa: unknown) => void
}

/** Lo que se pinta: el orden de todas las filas y cuáles van encendidas. */
interface Lista {
  orden: string[]
  encendidas: string[]
}

export function EtapasDeLaVacante({ vacante, alGuardar, alFallar }: Props) {
  const catalogos = useQuery({ queryKey: ['panel-catalogos'], queryFn: verCatalogos })
  const guardado = recorridoDe(vacante)
  const ofrecidas = useMemo(
    () => etapasOfrecidas(catalogos.data?.etapas, vacante.etapas),
    [catalogos.data, vacante.etapas],
  )
  const porCodigo = useMemo(() => new Map(ofrecidas.map((e) => [e.codigo, e])), [ofrecidas])
  const ultima = etapaQueVaUltima(ofrecidas)

  // Lo pintado ahora: lo guardado, o lo último que se tocó mientras se guarda.
  const [tocada, setTocada] = useState<Lista | null>(null)
  const desdeElServidor: Lista = {
    orden: filasDeLaLista(ofrecidas.map((e) => e.codigo), guardado, ultima),
    encendidas: [...guardado],
  }
  /*
    Lo tocado sigue mandando solo mientras diga lo mismo que el servidor sobre qué va
    encendido —o mientras se guarda—: así un movimiento de una etapa apagada se queda donde se
    dejó, y cualquier otra cosa (otro usuario, un 409) vuelve a lo guardado.
  */
  const lista =
    tocada && tocada.orden.length === desdeElServidor.orden.length ? tocada : desdeElServidor

  const guardar = useMutation({
    mutationFn: (etapas: string[]) => cambiarEtapas(vacante.id, etapas),
    scope: turnoDeLaVacante(vacante.id),
    onSuccess: alGuardar,
    onError: (causa) => {
      // Vuelve a lo guardado y relee: si llegó un postulante, el bloque pasa a fijo.
      setTocada(null)
      alFallar(causa)
      alGuardar()
    },
  })

  // Cuando lo guardado ya dice lo mismo que lo tocado, lo tocado sobra… salvo el orden de las
  // apagadas, que solo vive aquí.
  useEffect(() => {
    if (tocada && !guardar.isPending && !igual(tocada.encendidas, guardado)) setTocada(null)
  }, [tocada, guardar.isPending, guardado])

  const fijo = vacante.etapasEditables === false
  const editable = !fijo && Boolean(vacante.puedeConfigurarElPase) && vacante.etapas !== undefined

  const enLaBarra = lista.orden.filter((c) => lista.encendidas.includes(c))

  /**
   * Pinta la lista nueva y, si cambió qué va encendido o su orden, la guarda. La etapa que va
   * siempre la última sigue abajo del todo: el recorrido guardado termina en ella si la tiene.
   */
  const aplicar = (nueva: Lista) => {
    const orden = conLaUltimaAlFinal(nueva.orden, ultima)
    const encendidas = orden.filter((c) => nueva.encendidas.includes(c))
    setTocada({ orden, encendidas })
    if (!igual(encendidas, enLaBarra)) guardar.mutate(encendidas)
  }

  const alternar = (codigo: string, encender: boolean) =>
    aplicar({
      orden: lista.orden,
      encendidas: encender
        ? [...lista.encendidas, codigo]
        : lista.encendidas.filter((c) => c !== codigo),
    })

  const mover = (indice: number, paso: -1 | 1) => {
    const destino = indice + paso
    const orden = [...lista.orden]
    ;[orden[indice], orden[destino]] = [orden[destino]!, orden[indice]!]
    aplicar({ orden, encendidas: lista.encendidas })
    // El foco se queda en la flecha pulsada si sigue activa; si no, en la otra.
    requestAnimationFrame(() => {
      const codigo = orden[destino]!
      const misma = document.getElementById(idFlecha(vacante.id, codigo, paso))
      const otra = document.getElementById(idFlecha(vacante.id, codigo, paso === -1 ? 1 : -1))
      if (misma instanceof HTMLButtonElement && !misma.disabled) misma.focus()
      else if (otra instanceof HTMLButtonElement) otra.focus()
    })
  }

  return (
    <fieldset className={estilos.grupo}>
      <legend>Etapas de esta vacante</legend>

      <ol
        className={estilos.banda}
        role="list"
        aria-label="Recorrido de la vacante"
        style={{ ['--tramos' as string]: Math.max(enLaBarra.length, 1) }}
      >
        {enLaBarra.map((codigo) => {
          const etapa = porCodigo.get(codigo)
          return (
            <li key={codigo} className={estilos.tramo}>
              <span className={estilos.franja} aria-hidden="true" />
              <span className={estilos.nombreTramo}>{etapa ? nombreDe(etapa) : codigo}</span>
            </li>
          )
        })}
      </ol>

      <div className={estilos.lista}>
        {lista.orden.map((codigo, indice) => {
          const etapa = porCodigo.get(codigo)
          if (!etapa) return null
          const nombre = nombreDe(etapa)
          const encendida = lista.encendidas.includes(codigo)
          const anterior = indice > 0 ? porCodigo.get(lista.orden[indice - 1]!) : undefined
          const siguiente =
            indice < lista.orden.length - 1 ? porCodigo.get(lista.orden[indice + 1]!) : undefined
          const rotulo = rotuloDelSitioFijo(etapa)
          return (
            <div key={codigo} className={estilos.fila} data-etapa={codigo}>
              <label
                className={[
                  estilos.casilla,
                  etapa.fija ? estilos.casillaFija : '',
                  !editable && !etapa.fija ? estilos.casillaBloqueada : '',
                ].filter(Boolean).join(' ')}
              >
                <input
                  type="checkbox"
                  checked={etapa.fija || encendida}
                  disabled={etapa.fija || !editable}
                  onChange={(e) => alternar(codigo, e.target.checked)}
                />
                <span className={encendida || etapa.fija ? undefined : estilos.apagada}>{nombre}</span>
              </label>
              {etapa.descripcion && (
                <Guia
                  de={nombre}
                  etiqueta={`Qué se hace en ${nombre}`}
                  texto={etapa.descripcion}
                  icono="informacion"
                />
              )}
              <span className={estilos.espacio} />
              {rotulo ? (
                <span className={estilos.siempre}>{rotulo}</span>
              ) : (
                <span className={estilos.flechas}>
                  <BotonIcono
                    id={idFlecha(vacante.id, codigo, -1)}
                    etiqueta={`Subir ${nombre}`}
                    onClick={() => mover(indice, -1)}
                    disabled={!editable || indice === 0 || Boolean(anterior?.fija)}
                  >
                    <IconoArriba />
                  </BotonIcono>
                  <BotonIcono
                    id={idFlecha(vacante.id, codigo, 1)}
                    etiqueta={`Bajar ${nombre}`}
                    onClick={() => mover(indice, 1)}
                    disabled={!editable || indice === lista.orden.length - 1 || Boolean(siguiente?.fijaUltima)}
                  >
                    <IconoAbajo />
                  </BotonIcono>
                </span>
              )}
            </div>
          )
        })}
      </div>

      {fijo && <p className={estilos.fijo}>{FIJO_DESDE_EL_PRIMERO}</p>}
    </fieldset>
  )
}

const idFlecha = (vacanteId: number, codigo: string, paso: -1 | 1) =>
  `etapa-${vacanteId}-${codigo}-${paso === -1 ? 'subir' : 'bajar'}`

function igual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((c, i) => c === b[i])
}
