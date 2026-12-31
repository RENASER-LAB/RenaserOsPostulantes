/**
 * El terreno de la QA del informe general de la vacante (V101, spec informe-del-grupo).
 *
 * Una vacante con las cuatro etapas que llevan nota y gente en cada punto del camino, con lo que un
 * informe de verdad lleva dentro: respuestas de la evaluación y de la prueba dadas por el portal,
 * entregables, currículum leído, hallazgos, un riesgo crítico, un requisito que alguien no marcó y
 * una nota ajustada a mano. Las notas que pondría la IA (apagada en el preview) van por SQL.
 *
 *   - **Ana** y **Bruno**: las cuatro etapas. Bruno, casi empatado con Ana según `notas`.
 *   - **Carla**: hasta la Simulación; no marcó un requisito y el equipo la reabrió.
 *   - **Diego**: hasta la prueba, con un riesgo crítico.
 *   - **Elena**, **Fabián** y **Gabriela**: solo el Perfil Integral.
 *
 * Todo lleva la marca `QA-IG-102`; `retirarLaVacanteEntera` lo quita sin tocar nada ajeno.
 */

import { execFileSync } from 'node:child_process'
import { API } from './ayuda'
import { literal, sql } from './base-de-datos'
import { llegaElInforme, pedirElInforme, sinInformes, verElInforme } from './ayuda-informe-general'
import { persona, type Persona } from './ayuda-informes-qa'
import { equipoSin, pesosDeRenaser, retirarLoSembrado } from './ayuda-pesos-con-candidatos'
import {
  consultar,
  empezarEvaluacion,
  entregar,
  escribirBorrador,
  exigir,
  publicarPreguntas,
  responder,
  uno,
} from './ayuda-preguntas-propias'
import { crearVacante, criterioDe, escribirPrueba, lugarDe, publicarPrueba } from './ayuda-prueba-propia'

export const MARCA = 'QA-IG-102'
/** Lo que alguien pidió ganar: sale en la página de quien puede verlo y nunca en un PDF. */
export const PRETENSION = 4175
export const REQUISITO = 'Disponibilidad para viajar a provincias'
export const RIESGO = 'Las fechas de su último empleo no coinciden entre el CV y la evaluación'
export const MOTIVO_DEL_AJUSTE = 'El comité revisó la hoja de costos y la encontró completa'
/** Lo que está dentro del archivo entregado: ningún informe lo lee. */
export const DENTRO_DEL_ENTREGABLE = 'CONTENIDO-SECRETO-QA-IG-102'

/** Las preguntas de la evaluación y de la prueba, cada una de su criterio. */
const EVALUACION = [
  { criterio: 'Trabajo con datos', enunciado: 'Cuéntanos una decisión que cambiaste al mirar un reporte.' },
  { criterio: 'Criterio para decidir', enunciado: '¿Qué dejaste de hacer cuando no alcanzó el tiempo?' },
  { criterio: 'Comunicación', enunciado: 'Un jefe de tienda está molesto con tu respuesta. ¿Qué le dices?' },
] as const
const PRUEBA = [
  { criterio: 'Indicadores de seguimiento', enunciado: '¿Cómo sabrías, a los 30 días, que tu plan está funcionando?' },
  { criterio: 'Plan de reclutamiento', enunciado: 'Solo puedes cubrir dos de las seis tiendas este mes. ¿Cuáles y por qué?' },
  { criterio: 'Presupuesto y costos', enunciado: '¿Cuánto cuesta tu plan y de dónde sale cada costo?' },
  { criterio: 'Diagnóstico del problema', enunciado: '¿Por qué se va la gente de las tiendas?' },
] as const
export const PREGUNTAS_DE_LA_PRUEBA = PRUEBA.map((p) => p.enunciado)
const ENTREGABLES = ['Plan por tienda', 'Hoja de costos'] as const

export type Clave = 'ana' | 'bruno' | 'carla' | 'diego' | 'elena' | 'fabian' | 'gabriela'

interface Ficha {
  nombre: string
  apellidos: string
  perfil: number
  prueba?: number
  simulacion?: number
  validacion?: number
  cv: { nota: number; meses: number; puesto: string; empresa: string; formacion: string }
  fuertes: string[]
  mejorar: string[]
  /** Por criterio, sobre 100: los de la evaluación y, si llegó, los de la prueba. */
  criterios: Record<string, number>
  respuestas: Record<string, string>
}

const respuesta = (quien: string, criterio: string) =>
  `Respuesta de ${quien} sobre ${criterio.toLowerCase()}: miré las salidas de las seis tiendas, separé los tres primeros meses del resto y acordé una fecha con cada jefe. Con eso cubrimos 45 puestos y el costo por persona bajó de S/ 390 a S/ 310.`

const ficha = (f: Omit<Ficha, 'respuestas'> & { respuestas?: Record<string, string> }): Ficha => ({
  ...f,
  respuestas: { ...Object.fromEntries(Object.keys(f.criterios).map((c) => [c, respuesta(f.nombre, c)])), ...f.respuestas },
})

export const FICHAS: Record<Clave, Ficha> = {
  ana: ficha({
    nombre: 'Ana', apellidos: 'Torres Quispe', perfil: 84, prueba: 89, simulacion: 86, validacion: 88,
    cv: { nota: 82, meses: 60, puesto: 'Analista de selección', empresa: 'Cadena de tiendas Sur', formacion: 'Administración, titulada' },
    fuertes: ['Convierte datos sueltos en un plan con fechas y responsables', 'Sostuvo una decisión impopular con argumentos'],
    mejorar: ['Explica poco de dónde salen los costos'],
    criterios: { 'Trabajo con datos': 90, 'Criterio para decidir': 82, Comunicación: 80,
      'Indicadores de seguimiento': 88, 'Plan de reclutamiento': 96, 'Presupuesto y costos': 80, 'Diagnóstico del problema': 92 },
    respuestas: { 'Indicadores de seguimiento': 'Revisaría tres cosas cada semana: cuántas vacantes siguen abiertas por tienda, cuántas personas contratadas siguen con nosotros y qué fuente las trajo. Si a los 30 días se fue más del 10 % de los nuevos, cambio la fuente de esa tienda.' },
  }),
  bruno: ficha({
    nombre: 'Bruno', apellidos: 'Salas Medina', perfil: 88, prueba: 80, simulacion: 84, validacion: 82,
    cv: { nota: 91, meses: 96, puesto: 'Coordinador de RR. HH.', empresa: 'Logística del Pacífico', formacion: 'Psicología, titulado' },
    fuertes: ['Ha dirigido procesos completos y lo demuestra con resultados'],
    mejorar: ['Su plan no dice qué tienda cubrir primero'],
    criterios: { 'Trabajo con datos': 78, 'Criterio para decidir': 90, Comunicación: 92,
      'Indicadores de seguimiento': 80, 'Plan de reclutamiento': 88, 'Presupuesto y costos': 68, 'Diagnóstico del problema': 84 },
    respuestas: { 'Plan de reclutamiento': 'Depende de lo que pida gerencia. Conversaría con los seis jefes de tienda, vería la urgencia de cada uno y presentaría una propuesta para decidir en conjunto.' },
  }),
  carla: ficha({
    nombre: 'Carla', apellidos: 'Huamán Ríos', perfil: 78, prueba: 81, simulacion: 80,
    cv: { nota: 74, meses: 36, puesto: 'Asistente de planillas', empresa: 'Clínica Norte', formacion: 'Contabilidad, bachiller' },
    fuertes: ['Nadie más armó el presupuesto partida por partida'],
    mejorar: ['Poca experiencia entrevistando candidatos'],
    criterios: { 'Trabajo con datos': 91, 'Criterio para decidir': 74, Comunicación: 72,
      'Indicadores de seguimiento': 76, 'Plan de reclutamiento': 68, 'Presupuesto y costos': 92, 'Diagnóstico del problema': 88 },
  }),
  diego: ficha({
    nombre: 'Diego', apellidos: 'Paredes León', perfil: 81, prueba: 72,
    cv: { nota: 85, meses: 72, puesto: 'Generalista de RR. HH.', empresa: 'Retail Centro', formacion: 'Relaciones Industriales, titulado' },
    fuertes: ['Conoce el rubro y sus temporadas altas'],
    mejorar: ['Definir cómo medirá si el plan funciona'],
    criterios: { 'Trabajo con datos': 70, 'Criterio para decidir': 83, Comunicación: 86,
      'Indicadores de seguimiento': 48, 'Plan de reclutamiento': 80, 'Presupuesto y costos': 84, 'Diagnóstico del problema': 76 },
  }),
  elena: ficha({
    nombre: 'Elena', apellidos: 'Rojas Vidal', perfil: 90,
    cv: { nota: 88, meses: 84, puesto: 'Especialista en selección', empresa: 'Banco Austral', formacion: 'Psicología, maestría en curso' },
    fuertes: ['La mejor evaluación del grupo en criterio y comunicación'],
    mejorar: [],
    criterios: { 'Trabajo con datos': 84, 'Criterio para decidir': 94, Comunicación: 92 },
  }),
  fabian: ficha({
    nombre: 'Fabián', apellidos: 'Núñez Soto', perfil: 76,
    cv: { nota: 72, meses: 48, puesto: 'Asistente de RR. HH.', empresa: 'Constructora Andes', formacion: 'Administración, bachiller' },
    fuertes: ['Buen manejo de reportes para gerencia'], mejorar: ['Ha cambiado de empleo cada año'],
    criterios: { 'Trabajo con datos': 80, 'Criterio para decidir': 74, Comunicación: 75 },
  }),
  gabriela: ficha({
    nombre: 'Gabriela', apellidos: 'Campos Luna', perfil: 74,
    cv: { nota: 70, meses: 24, puesto: 'Asistente de bienestar', empresa: 'Colegio Los Andes', formacion: 'Trabajo Social, titulada' },
    fuertes: ['Cercanía con las personas y buena escucha'], mejorar: ['Poca experiencia con indicadores'],
    criterios: { 'Trabajo con datos': 58, 'Criterio para decidir': 76, Comunicación: 84 },
  }),
}

export interface VacanteEntera {
  id: number
  titulo: string
  gente: Record<Clave, Persona>
}

const insertarId = (consulta: string): number =>
  Number((JSON.parse(sql(`with f as (${consulta}) select json_agg(f) from f;`)) as { id: number }[])[0]!.id)

const notaDeLaEtapa = (postulacion: number, etapa: string, puntaje: number) => `
  insert into nota_etapa (postulacion_id, etapa_codigo, puntaje, version_pesos_id, calculada_en)
  select p.id, ${literal(etapa)}, ${puntaje}, v.version_pesos_id, now()
    from postulacion p join vacante v on v.id = p.vacante_id where p.id = ${postulacion};`

/**
 * Lo que la IA habría leído del currículum y escrito en el retrato. Las notas por criterio se
 * compensan con lo que pesa cada uno: la del CV sale redonda, igual que como se enseña.
 */
function loLeido(p: number, f: Ficha, critico: string | null): void {
  sql(`insert into nota_criterio (postulacion_id, criterio_id, puntaje, explicacion, origen)
       select ${p}, id, ${f.cv.nota} + case orden when 1 then 3 when 2 then -6 when 3 then -3 when 4 then 9
                                         when 5 then -4 when 6 then 6 else 0 end,
              'En «' || nombre || '», ' || ${literal(`${f.cv.empresa} aparece con cifra, fecha y alcance; falta separar su trabajo del de su equipo.`)}, 'AGENTE'
         from criterio where etapa_codigo = 'PERFIL_INTEGRAL' and version_plantilla_prueba_id is null;
       insert into dato_cv (postulacion_id, nombre, email, telefono, experiencia_meses_total, ultimo_puesto,
                            ultima_empresa, ultima_meses_duracion, educacion_maxima)
       values (${p}, 'QAIG', 'qaig@example.com', '987654321', ${f.cv.meses}, ${literal(f.cv.puesto)},
               ${literal(f.cv.empresa)}, ${Math.round(f.cv.meses / 2)}, ${literal(f.cv.formacion)});`)
  const cv = Number(uno(`select id from cv where postulacion_id = ${p}`).id)
  sql(`insert into afirmacion_cv (cv_id, texto, clasificacion, pregunta_validacion) values
       (${cv}, 'Redujo el tiempo de contratación de 30 a 18 días', 'DEMOSTRADA', null),
       (${cv}, 'Manejo de planillas y nómina', 'DECLARADA', '¿Cuántos colaboradores tenía tu última planilla?');`)
  const perfil = insertarId(`insert into perfil_talento (postulacion_id, confianza_evidencia, resumen, version_pesos_id,
                                                         actualizado_en, creado_en)
                             select p.id, 70, 'QAIG retrato.', v.version_pesos_id, now(), now()
                               from postulacion p join vacante v on v.id = p.vacante_id where p.id = ${p} returning id`)
  const hallazgos = [
    ...f.fuertes.map((t) => `(${perfil}, 'FORTALEZA', ${literal(t)}, null)`),
    ...f.mejorar.map((t) => `(${perfil}, 'RIESGO_DESARROLLABLE', ${literal(t)}, 'Acordarlo en el primer mes.')`),
    ...(critico ? [`(${perfil}, 'RIESGO_CRITICO', ${literal(critico)}, null)`] : []),
  ]
  sql(`insert into hallazgo_perfil (perfil_talento_id, tipo, descripcion, sugerencia) values ${hallazgos.join(', ')};`)
}

/** Responde la evaluación por el portal; las notas de cada respuesta las pondría la IA. */
async function rendirLaEvaluacion(c: Persona, f: Ficha): Promise<void> {
  await empezarEvaluacion(c.token, c.uuid)
  const suyas = consultar(`select q.id, q.enunciado from orden_pregunta o join postulacion p on p.evaluacion_id = o.evaluacion_id
                             join pregunta q on q.id = o.pregunta_id where p.id = ${c.postulacion} order by o.posicion`)
  for (const q of suyas) {
    const criterio = EVALUACION.find((e) => e.enunciado === q.enunciado)!.criterio
    await responder(c.token, c.uuid, Number(q.id), { texto: f.respuestas[criterio]! })
  }
  await entregar(c.token, c.uuid)
  for (const e of EVALUACION) {
    sql(`insert into nota_respuesta (respuesta_id, puntaje, explicacion, evidencia_citada, version_guia)
         select r.id, round(q.puntos * ${f.criterios[e.criterio]!} / 100.0),
                ${literal(`${e.criterio}: da un caso propio con cifras y dice qué parte hizo.`)}, 'cubrimos 45 puestos', 1
           from respuesta r join postulacion p on p.evaluacion_id = r.evaluacion_id join pregunta q on q.id = r.pregunta_id
          where p.id = ${c.postulacion} and q.enunciado = ${literal(e.enunciado)};`)
  }
}

/** Rinde la prueba por el portal, con un archivo entregado y otro sin entregar. */
async function rendirLaPrueba(equipo: string, c: Persona, f: Ficha, criterios: Record<string, number>, ajustada: boolean): Promise<void> {
  await exigir(`/panel/postulaciones/${c.postulacion}/confirmacion-avance`, equipo, 'POST', { motivo: `${MARCA}: pasa a la prueba` })
  const prueba = await exigir<any>(`/portal/prueba/${c.uuid}/inicio`, c.token, 'POST')
  for (const q of prueba.preguntas as { id: number; enunciado: string }[]) {
    const criterio = PRUEBA.find((e) => e.enunciado === q.enunciado)!.criterio
    await exigir(`/portal/prueba/${c.uuid}/respuestas/${q.id}`, c.token, 'PUT', { texto: f.respuestas[criterio]! })
  }
  const entregable = (prueba.entregables as { id: number; nombre: string }[]).find((e) => e.nombre === ENTREGABLES[0])!
  const formulario = new FormData()
  formulario.append('archivo', new Blob([`%PDF-1.4 ${DENTRO_DEL_ENTREGABLE}`], { type: 'application/pdf' }), 'plan-por-tienda.pdf')
  const subida = await fetch(`${API}/portal/prueba/${c.uuid}/entregables/${entregable.id}/archivo`, {
    method: 'POST', headers: { Authorization: `Bearer ${c.token}` }, body: formulario,
  })
  if (!subida.ok) throw new Error(`subir el entregable contestó ${subida.status}`)
  await exigir(`/portal/prueba/${c.uuid}/entrega`, c.token, 'POST')
  const intento = Number(uno(`select id from intento_prueba where postulacion_id = ${c.postulacion}`).id)
  const quien = Number(uno("select id from usuario where usuario_renaser_os_id = 'dev-equipo'").id)
  sql(PRUEBA.map((e) => {
    const ajuste = ajustada && e.criterio === 'Presupuesto y costos'
    return `insert into nota_criterio_prueba (intento_prueba_id, criterio_banco_id, puntaje, explicacion, evidencia, origen, version_guia
                                              ${ajuste ? ', ajustada_por_usuario_id, motivo_ajuste, ajustada_en' : ''})
            values (${intento}, ${criterios[e.criterio]}, ${f.criterios[e.criterio]! / 4},
                    ${literal(`${e.criterio}: usa las cifras del caso y dice qué haría primero.`)}, 'cifras del caso', 'IA', 1
                    ${ajuste ? `, ${quien}, ${literal(MOTIVO_DEL_AJUSTE)}, now()` : ''});`
  }).join('\n'))
}

/**
 * Las notas por criterio de una etapa que califica una persona, en la escala del peso de cada
 * criterio —como las guarda el facilitador—, y la de la etapa.
 */
const calificarConRubrica = (p: number, etapa: 'SIMULACION' | 'VALIDACION', nota: number): string =>
  `insert into nota_criterio (postulacion_id, criterio_id, puntaje, explicacion, origen)
   select ${p}, c.id, least(w.peso, round(w.peso * (${nota} + (c.orden % 5) * 4 - 8) / 100.0, 1)),
          'QAIG ' || c.nombre || ': lo hizo delante del equipo y explicó su porqué.', 'PERSONA'
     from criterio c join postulacion x on x.id = ${p} join vacante v on v.id = x.vacante_id
     join puesto t on t.id = v.puesto_id
     join peso_criterio w on w.criterio_id = c.id and w.version_pesos_id = v.version_pesos_id
                         and w.nivel_puesto_codigo = t.nivel_puesto_codigo
    where c.etapa_codigo = '${etapa}' and c.version_plantilla_prueba_id is null;
   ${notaDeLaEtapa(p, etapa, nota)}`

/** Siembra la vacante entera. `correos` recoge las cuentas; `marca`, por si se deja para revisarla a mano. */
export async function sembrarLaVacanteEntera(equipo: string, correos: string[], marca: string = MARCA): Promise<VacanteEntera> {
  const id = await crearVacante(equipo, 'Analista de Recursos Humanos', await lugarDe(equipo), undefined, marca)
  await exigir(`/panel/vacantes/${id}/etapas`, equipo, 'PUT', {
    etapas: ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'SIMULACION', 'VALIDACION', 'DECISION'],
  })
  await escribirBorrador(equipo, id, EVALUACION.map((e, i) => ({
    nombre: e.criterio,
    preguntas: [{ tipo: 'ABIERTA' as const, enunciado: e.enunciado, puntos: i === 0 ? 40 : 30, queDebeTener: 'Un caso propio con cifras.' }],
  })))
  await publicarPreguntas(equipo, id)
  await escribirPrueba(equipo, id, {
    criterios: PRUEBA.map((e) => ({
      nombre: e.criterio, puntosCalificados: 25, calificador: 'IA' as const,
      preguntas: [{ tipo: 'ABIERTA' as const, enunciado: e.enunciado, queDebeTener: 'Cifras del caso.' }],
    })),
    entregables: [
      { nombre: ENTREGABLES[0], formato: 'ARCHIVO', obligatorio: true, todaLaPrueba: true },
      { nombre: ENTREGABLES[1], formato: 'CUALQUIERA', obligatorio: false, todaLaPrueba: true },
    ],
    datos: { enunciado: 'Seis tiendas necesitan 45 personas en seis semanas; la rotación es del 32 %.', modalidad: 'CRONOMETRADA',
      duracionMinutos: 120, guiaCalificacion: 'Mira las cifras.' },
  })
  const publicada = await publicarPrueba(equipo, id)
  if (publicada.estado !== 200) throw new Error(`publicar la prueba contestó ${publicada.estado}`)
  const criterios = Object.fromEntries(PRUEBA.map((e) =>
    [e.criterio, Number(criterioDe((publicada.cuerpo as any).publicada, e.criterio).id)]))
  await exigir(`/panel/vacantes/${id}/version-pesos`, equipo, 'POST', { versionPesosId: pesosDeRenaser() })
  await exigir(`/panel/vacantes/${id}/publicacion`, equipo, 'POST')
  await exigir(`/panel/vacantes/${id}/calificacion-automatica`, equipo, 'POST', { activa: false })

  const gente = {} as Record<Clave, Persona>
  for (const [clave, f] of Object.entries(FICHAS) as [Clave, Ficha][]) {
    const c = await persona(id, f.nombre, f.apellidos, correos)
    gente[clave] = c
    await rendirLaEvaluacion(c, f)
    loLeido(c.postulacion, f, clave === 'diego' ? RIESGO : null)
    sql(`begin; ${notaDeLaEtapa(c.postulacion, 'PERFIL_INTEGRAL', f.perfil)}
         insert into transicion_estado (postulacion_id, estado_anterior_codigo, estado_nuevo_codigo, es_sistema, aviso_al_candidato, ocurrida_en)
         values (${c.postulacion}, 'PERFIL_CALIFICANDO', 'PERFIL_POR_CONFIRMAR', true, 'CORREO', now());
         update postulacion set estado_codigo = 'PERFIL_POR_CONFIRMAR', movido_en = now(),
                pretension_monto = ${PRETENSION}, pretension_moneda = 'PEN', pretension_declarada_en = now() where id = ${c.postulacion};
         commit;`)
    if (f.prueba === undefined) continue
    await rendirLaPrueba(equipo, c, f, criterios, clave === 'carla')
    sql(`begin; ${notaDeLaEtapa(c.postulacion, 'PRUEBA_PUESTO', f.prueba)}
         ${f.simulacion === undefined ? '' : calificarConRubrica(c.postulacion, 'SIMULACION', f.simulacion)}
         ${f.validacion === undefined ? '' : calificarConRubrica(c.postulacion, 'VALIDACION', f.validacion)}
         update postulacion set movido_en = now(), estado_codigo = ${literal(
           f.validacion !== undefined ? 'VALIDACION_POR_CONFIRMAR' : f.simulacion !== undefined ? 'SIMULACION_POR_CONFIRMAR' : 'PRUEBA_POR_CONFIRMAR')}
          where id = ${c.postulacion};
         commit;`)
  }
  sql(`insert into transicion_estado (postulacion_id, estado_anterior_codigo, estado_nuevo_codigo, es_sistema, aviso_al_candidato, motivo, ocurrida_en)
       values (${gente.carla.postulacion}, null, 'CERRADA', true, 'CORREO', ${literal(`Requisito objetivo no cumplido: ${REQUISITO}`)}, now() - interval '3 days');`)
  return { id, titulo: String(uno(`select titulo from vacante where id = ${id}`).titulo), gente }
}

// ---------------------------------------------------------------- Lo que escribiría la IA

/** Los textos de la maqueta para los 5 primeros de esta vacante, por letras como los guarda el backend. */
export const TEXTOS_DE_LA_MAQUETA = {
  porQueVaPrimero: 'Postulante A mantuvo el nivel en todas las etapas: hizo la mejor prueba y, en los días de validación, ya llevaba vacantes por su cuenta. Postulante B tiene más trayectoria y entrevista mejor, pero le cuesta moverse sin consultar. Nadie más terminó todas las etapas, y la diferencia entre ambos es corta.',
  lineas: {
    A: 'Constante en todas las etapas. Le falta explicar los costos.',
    B: 'Tiene más experiencia y entrevista mejor que nadie. Consulta demasiado antes de decidir.',
    C: 'Muy buen manejo de números. Ha entrevistado poco.',
    D: 'Conoce el rubro y sus temporadas altas. Su plan no dice cómo medir si funciona.',
    E: 'La mejor evaluación del grupo: decide bien y lo explica con ejemplos propios.',
  },
  duelos: [
    { va: 'A', sigue: 'B', porque: 'Postulante A resolvió sin ayuda lo que se movió en la simulación y lo repitió en la validación. Postulante B llegó a buenas respuestas, pero más tarde.', mejorDelOtro: 'Postulante B entrevista mejor y se ganó rápido a los jefes de tienda. Si el puesto va a tener equipo a cargo, eso pesa.', cambiaria: 'Que Postulante B muestre en la entrevista una decisión difícil que tomó sin consultar.' },
    { va: 'B', sigue: 'C', porque: 'Postulante B ya terminó la validación y Postulante C todavía no. Además entrevista mejor, que es el centro del puesto.', mejorDelOtro: 'Postulante C escribió el informe de cierre más ordenado y armó mejor el presupuesto.', cambiaria: 'La validación de Postulante C.' },
    { va: 'C', sigue: 'D', porque: 'Postulante C ya pasó por la simulación y Postulante D no. En la prueba, Postulante C dijo qué mediría y Postulante D no.', mejorDelOtro: 'Postulante D conoce las tiendas y sus campañas; arrancaría con menos explicación.', cambiaria: 'La simulación de Postulante D, y que aclare las fechas de su último empleo.' },
    { va: 'D', sigue: 'E', porque: 'Postulante D ya rindió la prueba y Postulante E no. Por eso va antes, aunque su evaluación sea más baja.', mejorDelOtro: 'Postulante E tiene la evaluación más alta de los cinco, con mejores ejemplos propios.', cambiaria: 'La prueba de Postulante E. Con una nota parecida a la de su evaluación pasaría a los primeros lugares.' },
  ],
  prioridades: [
    { necesitas: 'que arranque sin acompañamiento', quien: 'A', motivo: 'Su plan ya trae el primer mes resuelto, tienda por tienda.' },
    { necesitas: 'que dirija a otras personas', quien: 'B', motivo: 'Tiene la mejor comunicación y ha dirigido procesos completos.' },
    { necesitas: 'orden en los costos', quien: 'C', motivo: 'Nadie más escribió los supuestos detrás de cada monto.' },
    { necesitas: 'que conozca el rubro', quien: 'D', motivo: 'Conoce el rubro y sus temporadas altas.' },
  ],
  paraTodos: [
    { pregunta: 'Cuéntame de una contratación que salió mal. ¿Qué cambiaste después?', aclara: 'Si aprende de sus errores o los explica por causas ajenas.', buenaRespuesta: 'Un caso real, su parte de responsabilidad y un cambio que mantuvo.' },
    { pregunta: 'Un jefe de tienda quiere contratar a alguien que no cumple el perfil. ¿Qué haces?', aclara: 'Cómo sostiene una decisión ante alguien con más cargo.', buenaRespuesta: 'Escucha el motivo, muestra el riesgo y propone otra salida.' },
  ],
  porPersona: {
    A: [
      { pregunta: '¿Cómo llegaste al monto de tu presupuesto?', aclara: 'En la prueba dio un total sin explicar los costos.', buenaRespuesta: 'Reconstruye las partidas y dice qué supuso.' },
      { pregunta: 'Dices que bajaste el tiempo de contratación. ¿De cuántos días a cuántos?', aclara: 'El logro de su CV no trae la cifra de partida.', buenaRespuesta: 'Las dos cifras, el periodo y qué parte hizo Postulante A.' },
      { pregunta: 'Si solo pudieras hacer la mitad de tu plan, ¿qué quitarías?', aclara: 'Duda en qué dejar para después.', buenaRespuesta: 'Elige rápido y explica el costo de lo que deja fuera.' },
    ],
    B: [
      { pregunta: '¿Qué dos tiendas cubrirías primero? Elige ahora.', aclara: 'En la prueba dejó la decisión a gerencia.', buenaRespuesta: 'Nombra dos y da un criterio claro.' },
      { pregunta: '¿Qué hacías tú y qué hacía tu equipo?', aclara: 'Cuánto de sus resultados es trabajo propio.', buenaRespuesta: 'Separa su aporte sin restarle mérito al equipo.' },
    ],
    C: [{ pregunta: 'Entrevístame durante cinco minutos para este puesto.', aclara: 'Su CV casi no muestra experiencia entrevistando.', buenaRespuesta: 'Pide ejemplos concretos y repregunta.' }],
    D: [{ pregunta: '¿En qué fecha terminó tu último empleo y qué hiciste después?', aclara: 'Su CV dice marzo y en la evaluación dijo enero.', buenaRespuesta: 'Una fecha clara que se pueda confirmar con un documento.' }],
    E: [{ pregunta: '¿Cuándo puedes rendir la prueba del puesto?', aclara: 'Sin esa nota la comparación queda incompleta.', buenaRespuesta: 'Una fecha concreta esta semana.' }],
  },
  descartados: 0,
}

/** Las respuestas en común que enseña el backend hoy, por letras: `pedirElInforme` no las copia. */
async function preguntasDeHoy(equipo: string, vacante: number, personas: number[] | null): Promise<object[]> {
  const visto = await verElInforme(equipo, vacante, personas)
  return visto.preguntas.map((q) => ({
    clave: q.clave,
    etapa: q.deQue === 'la prueba' ? 'PRUEBA_PUESTO' : 'PERFIL_INTEGRAL',
    criterio: q.criterio,
    enunciado: q.enunciado,
    respuestas: Object.fromEntries(q.respuestas.flatMap((r, i) => (r ? [['ABCDE'[i], r]] : []))),
  }))
}

type Textos = Omit<typeof TEXTOS_DE_LA_MAQUETA, 'lineas' | 'porPersona'> & {
  lineas: Record<string, string>
  porPersona: Record<string, object[]>
}

/** Los textos solo hablan de quienes están en el grupo, como los deja el backend. */
function soloDe(textos: Textos, cuantos: number): Textos {
  const esta = (letra: string) => 'ABCDE'.slice(0, cuantos).includes(letra)
  const deEllos = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([l]) => esta(l)))
  return {
    ...textos,
    lineas: deEllos(textos.lineas),
    porPersona: deEllos(textos.porPersona),
    duelos: textos.duelos.filter((d) => esta(d.va) && esta(d.sigue)),
    prioridades: textos.prioridades.filter((p) => esta(p.quien)),
  }
}

/** Deja escrito el informe de ese grupo, con esos textos y las respuestas en común de hoy. */
export async function dejarEscrito(equipo: string, vacante: number, personas: number[] | null, propuestos: Textos): Promise<void> {
  const textos = soloDe(propuestos, (await verElInforme(equipo, vacante, personas)).personas.length)
  const preguntas = await preguntasDeHoy(equipo, vacante, personas)
  await pedirElInforme(equipo, vacante, personas)
  sql(`update informe_general set datos = jsonb_set(datos::jsonb, '{preguntas}', ${literal(JSON.stringify(preguntas))}::jsonb)
        where vacante_id = ${vacante} and estado = 'ESCRIBIENDO';`)
  llegaElInforme(vacante)
  sql(`update informe_general set textos = ${literal(JSON.stringify(textos))}
        where id = (select max(id) from informe_general where vacante_id = ${vacante} and estado = 'GENERADO');`)
}

// ---------------------------------------------------------------- La limpieza

export function retirarLaVacanteEntera(correos: readonly string[], marca: string = MARCA): void {
  const vacantes = consultar(`select id from vacante where titulo like ${literal(`${marca} %`)}`).map((f) => Number(f.id))
  if (vacantes.length) {
    const ids = vacantes.join(',')
    sinInformes(...vacantes)
    sql(`begin;
         delete from texto_informe where postulacion_id in (select id from postulacion where vacante_id in (${ids}));
         delete from nota_criterio_prueba where intento_prueba_id in (
           select i.id from intento_prueba i join postulacion p on p.id = i.postulacion_id where p.vacante_id in (${ids}));
         commit;`)
  }
  retirarLoSembrado(marca, correos)
}

/** Alguien del equipo que además puede ver lo que cada persona pidió ganar, como Dirección. */
export function quienVeLaPretension(marca: string = MARCA): string {
  const quien = equipoSin(marca, 've-pretension', ['ver_pretension'])
  sql(`insert into rol_permiso (rol_id, permiso_id, alcance)
       select ur.rol_id, p.id, 'TODO' from usuario u join usuario_rol ur on ur.usuario_id = u.id, permiso p
        where u.usuario_renaser_os_id = ${literal(quien)} and p.codigo = 'ver_pretension'
       on conflict do nothing;`)
  return quien
}

/** Mueve una postulación sin pasar por la pantalla: aquí importa cómo queda el informe, no el paso. */
export const mover = (postulacion: number, estado: string): string =>
  sql(`update postulacion set estado_codigo = ${literal(estado)}, movido_en = now() where id = ${postulacion};`)

/**
 * Deja a esa persona como si hubiera rendido una versión anterior de la prueba, con sus propios
 * criterios: se llaman igual, pero no son la misma vara. Hoy el editor no deja publicar una segunda
 * versión cuando alguien ya empezó; las vacantes de antes sí las tienen.
 */
export function rindioOtraVersion(postulacion: number): void {
  const intento = uno(`select id, version_banco_id as v from intento_prueba where postulacion_id = ${postulacion}`)
  sql(`begin;
       create temporary table qa_ig_version on commit drop as select * from version_banco where id = ${intento.v};
       update qa_ig_version set id = nextval(pg_get_serial_sequence('version_banco', 'id')), estado = 'ARCHIVADA',
              etiqueta = left('Anterior · ' || etiqueta, 120);
       insert into version_banco select * from qa_ig_version;
       insert into criterio_banco (version_banco_id, nombre, que_evalua, orden, creado_en, puntos_calificados, calificador, puntos_del_criterio)
         select q.id, c.nombre, c.que_evalua, c.orden, now(), c.puntos_calificados, c.calificador, c.puntos_del_criterio
           from criterio_banco c, qa_ig_version q where c.version_banco_id = ${intento.v};
       update nota_criterio_prueba n set criterio_banco_id = nuevo.id
         from criterio_banco viejo, criterio_banco nuevo, qa_ig_version q
        where n.intento_prueba_id = ${intento.id} and viejo.id = n.criterio_banco_id
          and nuevo.version_banco_id = q.id and nuevo.nombre = viejo.nombre;
       update intento_prueba set version_banco_id = (select id from qa_ig_version) where id = ${intento.id};
       commit;`)
}

/** Alguien que solo llega a sus propias vacantes: la de la prueba no es suya. */
export function deOtraArea(marca: string = MARCA): string {
  const quien = equipoSin(marca, 'otra-area', ['ver_pretension'])
  sql(`update rol_permiso set alcance = 'SUS_VACANTES' where rol_id in (
         select ur.rol_id from usuario u join usuario_rol ur on ur.usuario_id = u.id
          where u.usuario_renaser_os_id = ${literal(quien)});`)
  return quien
}

/** La vacante dice cuánto paga: solo así se pregunta, y se enseña a quien puede, lo que cada uno pide. */
export const publicarElSueldo = (vacante: number): string =>
  sql(`update vacante set remuneracion_tipo = 'RANGO', remuneracion_min = 3500, remuneracion_max = 4500,
              remuneracion_moneda = 'PEN' where id = ${vacante};`)

// ---------------------------------------------------------------- Leer un PDF como lo lee un lector

export interface Hoja {
  numero: number
  texto: string
  enlaces: { dice: string; hoja: number }[]
}

export interface Pdf {
  hojas: Hoja[]
  marcadores: { dice: string; hoja: number }[]
}

const deXml = (s: string) =>
  s.replace(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'").replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim()

/** El texto de cada hoja, adónde lleva cada enlace interno y los marcadores (poppler-utils). */
export function leerPdf(ruta: string): Pdf {
  const lee = (programa: string, ...args: string[]) =>
    execFileSync(programa, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const textos = lee('pdftotext', ruta, '-').split('\f')
  const xml = lee('pdftohtml', '-xml', '-i', '-stdout', ruta)
  const hojas = [...xml.matchAll(/<page number="(\d+)"[\s\S]*?<\/page>/g)].map((m) => ({
    numero: Number(m[1]),
    texto: (textos[Number(m[1]) - 1] ?? '').replace(/\s+/g, ' '),
    enlaces: [...m[0].matchAll(/<a href="[^"]*#(\d+)">([\s\S]*?)<\/a>/g)].map((a) => ({ dice: deXml(a[2]!), hoja: Number(a[1]) })),
  }))
  const marcadores = [...xml.matchAll(/<item page="(\d+)">([\s\S]*?)<\/item>/g)].map((m) => ({ dice: deXml(m[2]!), hoja: Number(m[1]) }))
  return { hojas, marcadores }
}
