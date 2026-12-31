/// <reference types="vite/client" />
/**
 * El terreno de los E2E del informe general de la vacante (V101, spec informe-del-grupo).
 *
 * La IA del preview está apagada y pedir el informe contesta «La IA está apagada». Así que
 * `conLaIaSimulada` cambia solo ese POST: deja en la base la fila que abriría el backend
 * (`pedirElInforme`) y después «llega» o «falla» (`llegaElInforme`, `fallaElInforme`). Lo demás —el
 * orden, la comparación, qué cambió, los dos PDF— sale siempre del backend.
 *
 * Los datos guardados se copian de la comparación que enseña el backend en ese momento, con las
 * notas y los pesos leídos de la base: sin ningún cambio, el informe no puede salir desactualizado.
 *
 * Todo lleva la marca `QA-IG-101`; `retirarElTerreno` lo quita sin tocar nada ajeno.
 */

import type { Page } from '@playwright/test'
import type { InformeGeneral } from '../../src/panel/api/informeGeneral'
import { EQUIPO } from './ayuda'
import { literal, sql } from './base-de-datos'
import { persona } from './ayuda-informes-qa'
import { pesosDeRenaser, retirarLoSembrado, vacanteConPreguntasYPrueba } from './ayuda-pesos-con-candidatos'
import { consultar, exigir, uno } from './ayuda-preguntas-propias'
import { crearVacante, lugarDe } from './ayuda-prueba-propia'

export const MARCA = 'QA-IG-101'

const LETRAS = 'ABCDE'

export interface Postulante {
  nombre: string
  postulacion: number
}

export interface Terreno {
  /** Perfil Integral y prueba, con seis calificados. */
  vacante: number
  ana: Postulante
  bruno: Postulante
  carla: Postulante
  diego: Postulante
  elena: Postulante
  fabio: Postulante
  /** Solo el currículum, con dos calificadas. */
  soloCv: number
}

/** Lo que deja la calificación de una persona: su currículum leído y sus notas de cada etapa. */
function calificar(postulacion: number, perfil: number, prueba: number | null): void {
  const nota = (etapa: string, puntaje: number) => `
    insert into nota_etapa (postulacion_id, etapa_codigo, puntaje, version_pesos_id, calculada_en)
    select p.id, ${literal(etapa)}, ${puntaje}, v.version_pesos_id, now()
      from postulacion p join vacante v on v.id = p.vacante_id where p.id = ${postulacion};`
  sql(`begin;
    insert into nota_criterio (postulacion_id, criterio_id, puntaje, explicacion, origen)
    select ${postulacion}, id, ${perfil}, 'QAIG lo demuestra con cifras propias.', 'AGENTE' from criterio
     where etapa_codigo = 'PERFIL_INTEGRAL' and version_plantilla_prueba_id is null;
    insert into dato_cv (postulacion_id, nombre, experiencia_meses_total, ultimo_puesto, ultima_empresa, educacion_maxima)
    values (${postulacion}, 'QAIG', 50, 'Analista de Selección', 'Retail Sur S.A.C.', 'Licenciada en Psicología');
    ${nota('PERFIL_INTEGRAL', perfil)}
    ${prueba === null ? '' : nota('PRUEBA_PUESTO', prueba)}
    update postulacion set estado_codigo = ${literal(prueba === null ? 'PERFIL_POR_CONFIRMAR' : 'PRUEBA_POR_CONFIRMAR')},
           movido_en = now() where id = ${postulacion};
    commit;`)
}

/** Siembra las dos vacantes. `correos` recoge las cuentas para la limpieza. */
export async function sembrarElTerreno(equipo: string, correos: string[]): Promise<Terreno> {
  const alguien = async (vacante: number, nombre: string, apellidos: string, perfil: number, prueba: number | null) => {
    const p = await persona(vacante, nombre, apellidos, correos)
    calificar(p.postulacion, perfil, prueba)
    return { nombre: p.nombre, postulacion: p.postulacion }
  }
  const vacante = await vacanteConPreguntasYPrueba(equipo, MARCA, 'Analista de Recursos Humanos', pesosDeRenaser())
  const soloCv = await crearVacante(equipo, 'Asistente de selección', await lugarDe(equipo), undefined, MARCA)
  await exigir(`/panel/vacantes/${soloCv}/etapas`, equipo, 'PUT', { etapas: ['PERFIL_INTEGRAL'] })
  await exigir(`/panel/vacantes/${soloCv}/aplicacion-evaluacion`, equipo, 'POST', { aplica: false })
  await exigir(`/panel/vacantes/${soloCv}/publicacion`, equipo, 'POST')
  await alguien(soloCv, 'Gina', 'Vela Soto', 82, null)
  await alguien(soloCv, 'Hilda', 'Paz Lara', 64, null)
  return {
    vacante,
    soloCv,
    ana: await alguien(vacante, 'Ana', 'Torres Quispe', 90, 88),
    bruno: await alguien(vacante, 'Bruno', 'Salas Medina', 80, 82),
    carla: await alguien(vacante, 'Carla', 'Huamán Ríos', 76, 78),
    diego: await alguien(vacante, 'Diego', 'Paredes León', 72, 74),
    elena: await alguien(vacante, 'Elena', 'Rojas Vidal', 68, 70),
    fabio: await alguien(vacante, 'Fabio', 'Ruiz Luna', 60, 62),
  }
}

export const cambiarNota = (postulacion: number, etapa: string, puntaje: number): string =>
  sql(`update nota_etapa set puntaje = ${puntaje} where postulacion_id = ${postulacion} and etapa_codigo = ${literal(etapa)};`)

export const verElInforme = (equipo: string, vacante: number, personas: number[] | null): Promise<InformeGeneral> =>
  exigir(`/panel/vacantes/${vacante}/informe-general${personas ? `?personas=${personas.join(',')}` : ''}`, equipo)

/** Cuántas veces se le pidió algo a la IA para esas vacantes: ver y cambiar de personas no la usan. */
export const generaciones = (vacante: number): number =>
  Number(uno(`select count(*) as n from informe_general where vacante_id = ${vacante}`).n)

// ---------------------------------------------------------------- Lo que haría la IA

/** Lo que pesa cada etapa del recorrido, sobre 100: la última absorbe el redondeo, como en el backend. */
function pesos(vacante: number): Record<string, number> {
  const filas = consultar(`select e.etapa_codigo as etapa, w.peso from vacante_etapa e
                             join vacante v on v.id = e.vacante_id
                             join peso_etapa w on w.version_pesos_id = v.version_pesos_id and w.etapa_codigo = e.etapa_codigo
                            where e.vacante_id = ${vacante} and w.peso > 0 order by e.orden`)
  const total = filas.reduce((suma, f) => suma + Number(f.peso), 0)
  const salida: Record<string, number> = {}
  let queda = 100
  filas.forEach((f, i) => {
    const peso = i === filas.length - 1 ? queda : Number(((Number(f.peso) * 100) / total).toFixed(2))
    salida[String(f.etapa)] = Number(peso.toFixed(2))
    queda -= peso
  })
  return salida
}

/** La comparación que se ve, como la guarda el backend: por letras y sin nombres. */
function comoSeGuarda(v: InformeGeneral): object {
  const pesa = pesos(v.vacanteId)
  const porLetra = <T>(lista: (T | null)[]) =>
    Object.fromEntries(lista.flatMap((x, i) => (x === null ? [] : [[LETRAS[i]!, x]])))
  return {
    soloCv: v.soloCv,
    calificados: v.calificados,
    etapas: v.etapas.map((e) => ({ codigo: e.codigo, nombre: e.nombre, peso: e.pesa ? (pesa[e.codigo] ?? 100) : null })),
    personas: v.personas.map((p, i) => {
      const enLaBase = consultar(`select etapa_codigo as etapa, puntaje from nota_etapa where postulacion_id = ${p.postulacionId}`)
      const notas = Object.fromEntries(v.etapas.flatMap((e, cual) => {
        const suya = enLaBase.find((n) => n.etapa === e.codigo)
        const nota = suya ? Number(suya.puntaje) : p.notas[cual]
        return nota === null || nota === undefined ? [] : [[e.codigo, nota]]
      }))
      const cuentan = v.etapas.filter((e) => e.pesa).map((e) => e.codigo)
      const faltan = cuentan.filter((codigo) => !(codigo in notas))
      return {
        letra: LETRAS[i], postulacionId: p.postulacionId, lugar: p.lugar, ponderada: p.ponderadaValor,
        hechas: cuentan.length - faltan.length, total: cuentan.length, faltan, notas,
        experiencia: { total: p.experiencia, ultimoPuesto: p.ultimoPuesto, ultimoDetalle: p.ultimoDetalle, formacion: p.formacion },
        fuertes: p.fuertes, fortalecer: p.fortalecer, criticos: p.criticos, porVerificar: p.porVerificar,
        requisitos: p.requisitos, logros: [], masFuerte: p.masFuerte, masRiesgoso: p.masRiesgoso,
      }
    }),
    criterios: v.criterios.map(({ etapa, clave, nombre, version, diferencia, notas }) => ({
      etapa, clave, nombre, version, diferencia, notas: porLetra(notas),
    })),
    // En este terreno nadie respondió la evaluación ni la prueba: no hay respuestas en común.
    preguntas: [],
  }
}

/** Lo que habría escrito la IA para esas personas, ya comprobado. */
function textos(cuantas: number): object {
  const letras = [...LETRAS].slice(0, cuantas)
  const porLetra = <T>(que: (letra: string) => T) => Object.fromEntries(letras.map((l) => [l, que(l)]))
  const pregunta = (que: string) => ({ pregunta: que, aclara: 'QAIG qué aclara.', buenaRespuesta: 'QAIG un ejemplo concreto.' })
  return {
    porQueVaPrimero: 'QAIG Postulante A va antes por su prueba.',
    lineas: porLetra((l) => `QAIG línea de Postulante ${l}.`),
    duelos: letras.slice(1).map((sigue, i) => ({
      va: letras[i], sigue, porque: `QAIG Postulante ${letras[i]} resolvió mejor el caso que Postulante ${sigue}.`,
      mejorDelOtro: `QAIG Postulante ${sigue} ordena mejor sus ideas.`, cambiaria: 'QAIG que muestre un presupuesto propio.',
    })),
    prioridades: [
      { necesitas: 'QAIG que arranque sin acompañamiento', quien: 'A', motivo: 'QAIG su plan trae el primer mes.' },
      { necesitas: 'QAIG que ordene la información', quien: 'B', motivo: 'QAIG sus pasos se siguen solos.' },
    ],
    paraTodos: [pregunta('QAIG ¿Qué contratación te salió mal?'), pregunta('QAIG ¿Cómo mides una campaña?')],
    porPersona: porLetra((l) => [pregunta(`QAIG ¿Cómo llegaste a tu presupuesto, Postulante ${l}?`)]),
    descartados: 0,
  }
}

/** Abre una generación como la dejaría el backend con la IA encendida: escribiéndose. */
export async function pedirElInforme(equipo: string, vacante: number, personas: number[] | null): Promise<void> {
  const visto = await verElInforme(equipo, vacante, personas)
  if (visto.estado === 'ESCRIBIENDO') return
  const ids = visto.paraGenerar
  // Con uno ya escrito se enseñan sus datos: los de hoy se leen como si nunca se hubiera escrito.
  const hoy = visto.textos === null ? visto : await comoSiNoHubieraNinguno(equipo, vacante, personas)
  const clave = [...ids].sort((a, b) => a - b).join('-')
  sql(`begin;
    with informe as (
      insert into informe_general (organizacion_id, vacante_id, clave_personas, eran_los_primeros, estado, huella, datos,
                                   pedido_por_usuario_id)
      select v.organizacion_id, v.id, ${literal(clave)}, ${visto.sonLosPrimeros}, 'ESCRIBIENDO', ${literal(`qa-${Date.now()}`)},
             ${literal(JSON.stringify(comoSeGuarda(hoy)))}, u.id
        from vacante v, usuario u where v.id = ${vacante} and u.usuario_renaser_os_id = ${literal(EQUIPO)}
      returning id, organizacion_id),
    gente as (
      insert into informe_general_postulacion (informe_general_id, postulacion_id, lugar)
      select informe.id, x.id, x.lugar from informe,
             (values ${hoy.personas.map((p) => `(${p.postulacionId}, ${p.lugar})`).join(', ')}) as x(id, lugar))
    insert into trabajo_ia (organizacion_id, agente_codigo, referencia_tabla, referencia_id, estado, modo)
    select organizacion_id, 'INFORME_GENERAL', 'informe_general', id, 'EN_CURSO', 'FINA' from informe;
    commit;`)
}

/** Los datos de hoy de ese grupo, apartando un momento lo ya escrito. */
async function comoSiNoHubieraNinguno(equipo: string, vacante: number, personas: number[] | null): Promise<InformeGeneral> {
  const suyos = `from informe_general where vacante_id = ${vacante} and estado = 'GENERADO'`
  const ids = consultar(`select id ${suyos}`).map((f) => Number(f.id))
  sql(`update informe_general set estado = 'FALLIDO' where id in (${ids.join(',')});`)
  try {
    return await verElInforme(equipo, vacante, personas)
  } finally {
    sql(`update informe_general set estado = 'GENERADO' where id in (${ids.join(',')});`)
  }
}

/** Cierra la generación en curso de la vacante y su trabajo. */
function cerrar(vacante: number, cambios: string, trabajo: 'TERMINADO' | 'FALLIDO'): void {
  const id = Number(uno(`select id from informe_general where vacante_id = ${vacante} and estado = 'ESCRIBIENDO'`).id)
  sql(`begin;
    update informe_general set ${cambios} where id = ${id};
    update trabajo_ia set estado = '${trabajo}', terminado_en = now()
     where referencia_tabla = 'informe_general' and referencia_id = ${id};
    commit;`)
}

/** «Llegan» los textos. */
export function llegaElInforme(vacante: number): void {
  const cuantas = Number(uno(`select count(*) as n from informe_general_postulacion p join informe_general i
                                on i.id = p.informe_general_id where i.vacante_id = ${vacante} and i.estado = 'ESCRIBIENDO'`).n)
  cerrar(vacante, `estado = 'GENERADO', generado_en = now(), textos = ${literal(JSON.stringify(textos(cuantas)))}`, 'TERMINADO')
}

/** La IA no pudo terminar. */
export const fallaElInforme = (vacante: number): void =>
  cerrar(vacante, "estado = 'FALLIDO', motivo = 'La IA no pudo terminar.'", 'FALLIDO')

/** Cambia el POST de «Generar informe» por lo que haría el backend con la IA encendida. */
export async function conLaIaSimulada(page: Page, equipo: string, vacante: number): Promise<void> {
  await page.route(`**/api/v1/panel/vacantes/${vacante}/informe-general`, async (ruta) => {
    if (ruta.request().method() !== 'POST') return ruta.fallback()
    const { personas } = ruta.request().postDataJSON() as { personas: number[] | null }
    await pedirElInforme(equipo, vacante, personas)
    return ruta.fulfill({ json: await verElInforme(equipo, vacante, personas) })
  })
}

// ---------------------------------------------------------------- La limpieza

/** Borra los informes generales de esas vacantes, con sus trabajos. */
export function sinInformes(...vacantes: number[]): void {
  const ids = vacantes.join(',')
  sql(`begin;
    delete from trabajo_ia where referencia_tabla = 'informe_general'
       and referencia_id in (select id from informe_general where vacante_id in (${ids}));
    delete from informe_general where vacante_id in (${ids});
    commit;`)
}

export function retirarElTerreno(correos: readonly string[]): void {
  const vacantes = consultar(`select id from vacante where titulo like ${literal(`${MARCA} %`)}`).map((f) => Number(f.id))
  if (vacantes.length) sinInformes(...vacantes)
  retirarLoSembrado(MARCA, correos)
}
