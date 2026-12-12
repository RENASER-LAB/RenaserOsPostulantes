/**
 * El recorrido de una vacante, tal como lo usa el panel (V95).
 *
 * Cada vacante tiene SUS etapas, en su orden: las pestañas del ranking, la ficha,
 * «Contratar», lo que exige publicar, el texto del pase automático y los pesos salen de
 * aquí. Una vacante que llega sin `etapas` —un backend anterior— recorre las cinco de
 * siempre, que es lo que hacían todas.
 *
 * Ver specs/Ready/etapas-por-vacante/spec.md.
 */

import type { Catalogos, EtapaCatalogo, EtapaDeLaVacante, VacantePanel } from '../api/tipos'
import { ETAPAS_PANEL } from './ranking'

/** La etapa que va siempre primera y no se quita ni se mueve. */
export const ETAPA_FIJA = 'PERFIL_INTEGRAL'
/** La prueba del puesto: sin ella en el recorrido, publicar no la exige. */
export const ETAPA_PRUEBA = 'PRUEBA_PUESTO'

/** Las cinco de siempre, en el orden del catálogo. */
export const RECORRIDO_DE_SIEMPRE: readonly string[] = ETAPAS_PANEL.map((e) => e.codigo)

type ConEtapas = Pick<VacantePanel, 'etapas'> | null | undefined

/** Los códigos del recorrido de la vacante, en su orden. */
export function recorridoDe(vacante: ConEtapas): readonly string[] {
  const etapas = vacante?.etapas
  return etapas && etapas.length > 0 ? etapas.map((e) => e.codigo) : RECORRIDO_DE_SIEMPRE
}

/** Si la vacante tiene esa etapa en su recorrido. */
export function tieneEtapa(vacante: ConEtapas, codigo: string): boolean {
  return recorridoDe(vacante).includes(codigo)
}

/**
 * Las pestañas del ranking: las etapas del recorrido que el panel sabe pintar, en el orden
 * de la vacante. Una etapa del recorrido sin pestaña (una nueva sin su entrada en
 * `ETAPAS_PANEL`) no se pinta, en vez de romper la tabla.
 */
export function etapasDelRanking(vacante: ConEtapas) {
  return recorridoDe(vacante).flatMap((codigo) => {
    const etapa = ETAPAS_PANEL.find((e) => e.codigo === codigo)
    return etapa ? [etapa] : []
  })
}

/** La etapa que sigue al Perfil Integral en el recorrido, o `null` si es la última. */
export function etapaTrasElPerfil(vacante: ConEtapas): string | null {
  const recorrido = recorridoDe(vacante)
  const donde = recorrido.indexOf(ETAPA_FIJA)
  return donde >= 0 && donde < recorrido.length - 1 ? recorrido[donde + 1]! : null
}

/** Cómo se nombra cada etapa en «pasa a la …». */
const A_LA_ETAPA: Record<string, string> = {
  PRUEBA_PUESTO: 'la prueba del puesto',
  SIMULACION: 'la simulación de trabajo',
  VALIDACION: 'la validación práctica',
  DECISION: 'la decisión',
}

/** «la prueba del puesto», «la simulación de trabajo»…: la etapa como va tras «pasa a». */
export function laEtapaParaElPase(vacante: ConEtapas, codigo: string): string {
  return (
    A_LA_ETAPA[codigo] ??
    `la ${(vacante?.etapas?.find((e) => e.codigo === codigo)?.nombre ?? codigo).toLowerCase()}`
  )
}

/** Lo que hace el pase automático en esta vacante, dicho como lo lee Talento. */
export function loQueHaceElPase(vacante: ConEtapas): string {
  const siguiente = etapaTrasElPerfil(vacante)
  if (siguiente === null) return 'queda lista para que la contrates o descartes desde su ficha'
  return `pasa a ${laEtapaParaElPase(vacante, siguiente)} sin que nadie intervenga`
}

/**
 * La ayuda de «Sin evaluación» en «De dónde salen sus preguntas»: nombra la etapa que sigue al
 * Perfil en ESTE recorrido, con el mismo criterio que el pase automático. Sin nada detrás del
 * Perfil, lo que queda es contratar o descartar desde la ficha.
 */
export function ayudaDeSinEvaluacion(vacante: ConEtapas): string {
  const siguiente = etapaTrasElPerfil(vacante)
  return siguiente === null
    ? 'Quien postule no responde preguntas: tras el Perfil Integral, la contratas o descartas desde su ficha.'
    : `Quien postule no responde preguntas: lo siguiente es ${laEtapaParaElPase(vacante, siguiente)}.`
}

/** El texto del interruptor «Calificar y avanzar sola», encendido o apagado. */
export function textoDelPase(vacante: ConEtapas & Pick<VacantePanel, 'calificacionAutomatica'>): string {
  return vacante?.calificacionAutomatica
    ? `Encendido: cada persona que postule se califica sola y, si llega a la nota mínima, ${loQueHaceElPase(vacante)}. Tú decides el resto, cuando ya tienes sus notas`
    : 'Apagado: cada paso lo pides tú desde esta pantalla'
}

/**
 * La etapa de un estado, por su prefijo: `SIMULACION_POR_CONFIRMAR` es de la Simulación.
 * `null` en los estados sin etapa (la entrada y los finales).
 */
export function etapaDelEstado(estado: string): string | null {
  return ETAPAS_PANEL.find((e) => e.prefijos.some((p) => p !== 'POSTULADA' && estado.startsWith(p)))
    ?.codigo ?? null
}

/**
 * Si desde este estado ya no hay a dónde avanzar: está en el «por confirmar» de la última
 * etapa del recorrido (o en la Decisión). Entonces se contrata o se descarta, no se avanza.
 */
export function sinEtapaSiguiente(recorrido: readonly string[], estado: string): boolean {
  const etapa = etapaDelEstado(estado)
  if (etapa === null || !estado.endsWith('_POR_CONFIRMAR')) return false
  return recorrido[recorrido.length - 1] === etapa
}

/**
 * Si «Contratar» no se salta ninguna etapa: la persona está en la Decisión o en el «por
 * confirmar» de la última etapa del recorrido.
 */
export function noLeFaltanEtapas(recorrido: readonly string[], estado: string): boolean {
  return etapaDelEstado(estado) === 'DECISION' || sinEtapaSiguiente(recorrido, estado)
}

/**
 * Si la postulación ya terminó su recorrido, de `esFinal` del catálogo.
 *
 * ⚠️ **Sin catálogo devuelve `undefined`, no `false`**: «todavía no se sabe» no es «sigue
 * abierta». Dándolo por abierta se ofrece descartar a alguien ya cerrado —se lee que le va a
 * salir un correo, se escribe el motivo y el backend contesta 409—. Ver `DescartarPostulacion`.
 */
export function terminoSuRecorrido(
  estado: string,
  catalogos: Pick<Catalogos, 'estados'> | undefined,
): boolean | undefined {
  if (!catalogos) return undefined
  return catalogos.estados.find((e) => e.codigo === estado)?.esFinal ?? false
}

/**
 * Las filas de «Etapas de esta vacante»: todas las del catálogo, las encendidas en el orden
 * del recorrido y las apagadas en su sitio del catálogo —justo antes de la primera
 * encendida que va después de ella en el catálogo—. Así, con el predeterminado, la lista es
 * Perfil, Prueba, Simulación, Validación, Decisión, y encender la Simulación la deja antes de
 * la Decisión.
 *
 * La etapa que va siempre la última (`ultima`, la Decisión desde la V98) queda abajo del todo,
 * encendida o no.
 */
export function filasDeLaLista(
  catalogo: readonly string[],
  recorrido: readonly string[],
  ultima: string | null = null,
): string[] {
  const filas = recorrido.filter((c) => catalogo.includes(c))
  catalogo.forEach((codigo, posicion) => {
    if (filas.includes(codigo)) return
    const despues = filas.findIndex(
      (otra) => recorrido.includes(otra) && catalogo.indexOf(otra) > posicion,
    )
    if (despues < 0) filas.push(codigo)
    else filas.splice(despues, 0, codigo)
  })
  return conLaUltimaAlFinal(filas, ultima)
}

/**
 * La lista con la etapa que va siempre la última abajo del todo (V98). Así, al encenderla o al
 * encender otra, el recorrido que se guarda termina en ella. Sin esa etapa, la lista tal cual.
 */
export function conLaUltimaAlFinal(orden: readonly string[], ultima: string | null): string[] {
  if (ultima === null || !orden.includes(ultima)) return [...orden]
  return [...orden.filter((c) => c !== ultima), ultima]
}

/** El código de la etapa que va siempre la última (la Decisión), o `null` si ninguna lo hace. */
export function etapaQueVaUltima(etapas: readonly FilaDeEtapa[]): string | null {
  return etapas.find((e) => e.fijaUltima)?.codigo ?? null
}

/** Una etapa con lo que la tuerca necesita para pintarla, encendida o no. */
export interface FilaDeEtapa {
  codigo: string
  nombre: string
  descripcion: string
  /** Va siempre primera y no se quita ni se mueve: el Perfil Integral. */
  fija: boolean
  /** Si el recorrido la tiene, va siempre la última: se quita, pero no se mueve (la Decisión, V98). */
  fijaUltima: boolean
}

/**
 * Las etapas que la tuerca ofrece: las del catálogo (con su explicación) y, si el catálogo
 * no llegó, las del recorrido. Lo que trae la vacante manda sobre el catálogo.
 */
export function etapasOfrecidas(
  catalogo: readonly EtapaCatalogo[] | undefined,
  delRecorrido: readonly EtapaDeLaVacante[] | undefined,
): FilaDeEtapa[] {
  const porCodigo = new Map<string, FilaDeEtapa>()
  for (const e of catalogo ?? []) {
    porCodigo.set(e.codigo, {
      codigo: e.codigo,
      nombre: e.nombre,
      descripcion: e.descripcion ?? '',
      fija: Boolean(e.fijaPrimera),
      fijaUltima: Boolean(e.fijaUltima),
    })
  }
  for (const e of delRecorrido ?? []) {
    porCodigo.set(e.codigo, {
      codigo: e.codigo,
      nombre: e.nombre,
      descripcion: e.descripcion,
      fija: e.fija,
      // Un backend anterior no la manda en el recorrido: entonces vale la del catálogo.
      fijaUltima: Boolean(e.fijaUltima ?? porCodigo.get(e.codigo)?.fijaUltima),
    })
  }
  return [...porCodigo.values()]
}
