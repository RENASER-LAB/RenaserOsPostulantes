import { pedir, pedirArchivo } from './cliente'
import type { Archivo } from '@/api/puerta'

/**
 * El informe general de una vacante: de 2 a 5 postulantes comparados (spec
 * informe-del-grupo).
 *
 * Todo llega hecho del backend —el orden, las ventajas, los avisos y qué cambió desde que se
 * escribió—, que es lo mismo que lee el PDF: la página no calcula notas ni puestos. Las listas
 * de cada etapa, criterio, pregunta y texto van en el orden de `personas`.
 */

export type EstadoDelInforme = 'SIN_GENERAR' | 'ESCRIBIENDO' | 'GENERADO' | 'ERROR'

/** Lo que decide si el botón de entrada sale y si se puede pulsar. */
export interface EntradaAlInforme {
  puedeVerlo: boolean
  calificados: number
}

export interface EtapaComparada {
  codigo: string
  nombre: string
  /** Para la barra de cada etapa: «Prueba», «Simul.». */
  corto: string
  /** «pesa 40 %», «ya cuenta en Perfil Integral»…; nulo si la vacante no tiene pesos. */
  peso: string | null
  /** Si cuenta en la nota ponderada: son las que llevan barra en «Para decidir». */
  pesa: boolean
}

export interface PuntoComparado {
  texto: string
  detalle: string | null
  estado: string | null
}

export interface PersonaComparada {
  postulacionId: number
  nombre: string
  corto: string
  /** Su puesto real en la vacante, aunque no esté entre los primeros. */
  lugar: number
  /** Con un decimal: «86,1»; nula si la vacante no tiene pesos. */
  ponderada: string | null
  ponderadaValor: number | null
  /** «3 de 4 etapas»; nulo si las tiene todas. */
  etapasHechas: string | null
  completa: boolean
  /** Respecto a quien va justo antes: «Casi empata con Ana, a 2,3 puntos». */
  frente: string | null
  parejos: boolean
  notas: (number | null)[]
  experiencia: string
  ultimoPuesto: string
  ultimoDetalle: string | null
  formacion: string
  masFuerte: string | null
  masRiesgoso: string | null
  fuertes: PuntoComparado[]
  fortalecer: PuntoComparado[]
  criticos: PuntoComparado[]
  porVerificar: PuntoComparado[]
  /** Los requisitos indispensables que no cumple. */
  requisitos: string[]
  /** Solo llega a quien puede verla, y solo para la página: nunca va en el PDF. */
  pretension: string | null
  sigue: boolean
}

export interface NotaDeCriterio {
  /** Como se escribe: «23». */
  nota: string
  /** «/ 25» cuando no es sobre 100. */
  sobre: string | null
  porcentaje: number
  ajustada: boolean
  motivoAjuste: string | null
  porque: string | null
}

export interface CriterioComparado {
  etapa: string
  clave: string
  nombre: string
  /** «Versión 2», cuando en el grupo se rindió más de una. */
  version: string | null
  diferencia: number
  notas: (NotaDeCriterio | null)[]
  /** Por qué falta cada nota: «Aún sin nota», «Otra versión»…; nulo donde sí la hay. */
  sinNota: (string | null)[]
}

export interface PreguntaComun {
  clave: string
  /** «la prueba» o «la evaluación». */
  deQue: string
  criterio: string | null
  enunciado: string
  respuestas: ({ respuesta: string; demostro: string | null } | null)[]
}

export interface Duelo {
  va: number
  sigue: number
  nombreVa: string
  nombreSigue: string
  ventaja: string
  porque: string
  mejorDelOtro: string | null
  cambiaria: string | null
}

export interface Prioridad {
  necesitas: string
  quien: number
  nombre: string
  lugar: number
  motivo: string
}

export interface PreguntaDeEntrevista {
  pregunta: string
  aclara: string
  buenaRespuesta: string
}

export interface TextosDelInforme {
  porQueVaPrimero: string | null
  lineas: (string | null)[]
  duelos: Duelo[]
  prioridades: Prioridad[]
  paraTodos: PreguntaDeEntrevista[]
  porPersona: PreguntaDeEntrevista[][]
}

export interface Candidato {
  postulacionId: number
  nombre: string
  lugar: number
  ponderada: string | null
  /** «Le falta la prueba»; nulo si tiene todas las etapas. */
  falta: string | null
}

export interface InformeGeneral {
  vacanteId: number
  vacante: string
  empresa: string | null
  estado: EstadoDelInforme
  /** Qué pasó en la última generación, si falló. */
  motivo: string | null
  generadoEn: string | null
  generadoPor: string | null
  /** Qué cambió desde que se escribió; vacío si está al día. */
  cambios: string[]
  sonLosPrimeros: boolean
  primeros: number[]
  /** Con quiénes se genera al pulsar el botón. */
  paraGenerar: number[]
  calificados: number
  vePretension: boolean
  soloCv: boolean
  titular: string
  avisos: string[]
  etapas: EtapaComparada[]
  personas: PersonaComparada[]
  criterios: CriterioComparado[]
  preguntas: PreguntaComun[]
  textos: TextosDelInforme | null
  /** Todos los calificados de la vacante, para cambiar a alguien. */
  candidatos: Candidato[]
}

export type ContenidoDelPdf = 'completo' | 'comparacion'

const ruta = (vacanteId: number) => `/vacantes/${vacanteId}/informe-general`

/** Sin personas, el backend toma las primeras de la vacante. */
const cola = (personas: number[] | null, resto: Record<string, string> = {}) => {
  const query = new URLSearchParams(personas ? { personas: personas.join(','), ...resto } : resto).toString()
  return query ? `?${query}` : ''
}

export const verEntradaAlInformeGeneral = (vacanteId: number) =>
  pedir<EntradaAlInforme>(`${ruta(vacanteId)}/entrada`)

/** Solo lee: abrir la página o cambiar de personas no usa la IA. */
export const verInformeGeneral = (vacanteId: number, personas: number[] | null) =>
  pedir<InformeGeneral>(`${ruta(vacanteId)}${cola(personas)}`)

/**
 * Pide los textos. Con las mismas personas y los mismos datos devuelve los que ya hay; si ya
 * se está escribiendo uno de la vacante —aunque sea de otras personas—, devuelve ese.
 */
export const generarInformeGeneral = (vacanteId: number, personas: number[] | null) =>
  pedir<InformeGeneral>(ruta(vacanteId), { metodo: 'POST', cuerpo: { personas } })

export const descargarInformeGeneral = (
  vacanteId: number,
  personas: number[] | null,
  contenido: ContenidoDelPdf,
): Promise<Archivo> => pedirArchivo(`${ruta(vacanteId)}/pdf${cola(personas, { contenido })}`)
