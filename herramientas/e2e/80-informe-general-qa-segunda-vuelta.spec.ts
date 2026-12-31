/**
 * QA del informe general, segunda vuelta (spec informe-del-grupo): lo que faltaba comprobar tras corregir
 * QA-01 a QA-07, sobre los dos PDF y sobre lo que no tenía que cambiar.
 *
 *   - QA-04: también en los dos PDF, un lugar o una empresa sale como se escribió.
 *   - QA-05: en el PDF completo la respuesta se cambia por un aviso, y el informe suelto de la prueba y
 *     el visor de Informes siguen enseñándola; los montos del trabajo no se tapan.
 *   - QA-05b: otras maneras corrientes de decir lo que se pide ganar. La decisión D-1 deja el filtro como
 *     estaba: se comprueba que siga tapando lo que ya tapaba, no las formas que nunca reconoció.
 *   - AC-16: el celular que alguien escribió en una respuesta tampoco sale en la cita con que se calificó.
 *   - QA-07: una pregunta larga y sus respuestas largas se entienden en cada hoja, y ningún texto lleva «…».
 *     D-1: la pregunta sale entera una vez y, si las respuestas siguen, el título es «Respuestas a la pregunta N».
 *   - QA-12: el celular tampoco va en la dirección de un enlace del PDF completo.
 */

import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { expect } from '@playwright/test'
import { API } from './ayuda'
import { test } from './ayuda-candidato'
import { sinInformes } from './ayuda-informe-general'
import {
  PREGUNTAS_DE_LA_PRUEBA,
  TEXTOS_DE_LA_MAQUETA,
  dejarEscrito,
  leerPdf,
  retirarLaVacanteEntera,
  sembrarLaVacanteEntera,
  type VacanteEntera,
} from './ayuda-informe-general-qa'
import { exigir, tokenDePanel } from './ayuda-preguntas-propias'
import { limpiarSiempre, literal, sql } from './base-de-datos'

const MARCA_SEGUNDA = 'QA-IG-105'
const AVISO = 'Lo que pide ganar no se muestra en este archivo.'
const correos: string[] = []
let equipo = ''
let v: VacanteEntera
const api = (resto = '') => `/panel/vacantes/${v.id}/informe-general${resto}`
const [INDICADORES, PLAN] = PREGUNTAS_DE_LA_PRUEBA as [string, string]
const DEL_PRESUPUESTO = "(select id from criterio_banco where nombre = 'Presupuesto y costos')"

async function bajar(ruta: string, donde: string) {
  const r = await fetch(`${API}${ruta}`, { headers: { Authorization: `Bearer ${equipo}` } })
  expect(r.status, ruta).toBe(200)
  writeFileSync(donde, Buffer.from(await r.arrayBuffer()))
  const pdf = leerPdf(donde)
  return { ...pdf, todo: pdf.hojas.map((h) => h.texto).join(' ') }
}

const quienesRindieron = () => [v.gente.ana, v.gente.bruno, v.gente.carla, v.gente.diego].map((p) => p.postulacion).join(',')

/** Cambia la pregunta de presupuesto de la prueba y lo que respondió cada uno. */
const preguntar = (enunciado: string, respuesta: string) => sql(`begin;
  update pregunta set enunciado = ${literal(enunciado)} where id in (
    select r.pregunta_id from respuesta_prueba r join intento_prueba i on i.id = r.intento_prueba_id
      join pregunta q on q.id = r.pregunta_id
     where i.postulacion_id in (${quienesRindieron()}) and q.criterio_banco_id in ${DEL_PRESUPUESTO});
  update respuesta_prueba r set texto = ${literal(respuesta)} from intento_prueba i, pregunta q
   where i.id = r.intento_prueba_id and i.postulacion_id in (${quienesRindieron()}) and q.id = r.pregunta_id
     and q.criterio_banco_id in ${DEL_PRESUPUESTO};
  commit;`)

const responder = (postulacion: number, enunciado: string, texto: string) =>
  sql(`update respuesta_prueba r set texto = ${literal(texto)} from intento_prueba i, pregunta q
        where i.id = r.intento_prueba_id and i.postulacion_id = ${postulacion} and q.id = r.pregunta_id and q.enunciado = ${literal(enunciado)};`)

test.describe('QA · segunda vuelta del informe general', () => {
  test.beforeAll(async () => {
    test.setTimeout(180_000)
    equipo = await tokenDePanel()
    v = await sembrarLaVacanteEntera(equipo, correos, MARCA_SEGUNDA)
  })
  test.beforeEach(() => sinInformes(v.id))
  test.afterAll(async () => {
    await limpiarSiempre([() => retirarLaVacanteEntera(correos, MARCA_SEGUNDA)])
  })

  test('QA-04 · en los dos PDF, un lugar o una empresa sale como se escribió', async ({}, info) => {
    const { ana, bruno, carla, diego } = v.gente
    const llamarse = (postulacion: number, nombre: string, apellidos: string) =>
      sql(`update persona set nombre = ${literal(nombre)}, apellidos = ${literal(apellidos)}
            where id = (select u.persona_id from usuario u join postulacion p on p.usuario_id = u.id where p.id = ${postulacion});`)
    llamarse(ana.postulacion, 'Juan Miguel', 'Torres Quispe')
    llamarse(bruno.postulacion, 'Rosa María', 'Mercado Lima')
    sql(`update dato_cv set ultimo_puesto = 'Jefa de tienda en San Miguel', ultima_empresa = 'Mercado Libre' where postulacion_id = ${carla.postulacion};`)
    responder(diego.postulacion, PLAN, 'Primero la de San Miguel y después la de Jesús María, en LIMA; Rosa Náutica puede esperar.')
    try {
      await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
      for (const cual of ['completo', 'comparacion']) {
        const { todo } = await bajar(api(`/pdf?contenido=${cual}`), info.outputPath(`${cual}.pdf`))
        // La respuesta va en una columna estrecha: al extraer el texto, sus renglones se mezclan con los de al lado.
        for (const dicho of ['Jefa de tienda en San Miguel', 'Mercado Libre', 'Primero la de San Miguel', 'Jesús María, en LIMA; Rosa Náutica', 'puede esperar.']) {
          expect.soft(todo, `«${dicho}» en el ${cual}`).toContain(dicho)
        }
        expect.soft(todo).not.toMatch(/[⟦⟧]|\[nombre\]/)
      }
    } finally {
      llamarse(ana.postulacion, 'Ana', 'Torres Quispe')
      llamarse(bruno.postulacion, 'Bruno', 'Salas Medina')
    }
  })

  test('QA-05 · el PDF completo cambia la respuesta por un aviso; el informe suelto y el visor no cambian', async ({}, info) => {
    preguntar('¿Qué remuneración esperas para este puesto?', 'Me gustaría ganar S/ 4175 al mes, más movilidad.')
    responder(v.gente.ana.postulacion, INDICADORES, 'Mi plan cuesta S/ 2350 al mes en avisos y subió las ventas a S/ 42 000 mensuales.')
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    const completo = await bajar(api('/pdf?contenido=completo'), info.outputPath('completo.pdf'))
    expect.soft(completo.todo).not.toMatch(/4[ .,]?175/)
    expect.soft(completo.todo).toContain('¿Qué remuneración esperas para este puesto?')
    expect.soft(completo.todo.split(AVISO).length - 1, 'una por cada quien rindió la prueba').toBeGreaterThanOrEqual(4)
    // El dinero del trabajo se queda.
    expect.soft(completo.todo).toContain('S/ 2350 al mes en avisos y subió las ventas a S/ 42 000 mensuales')

    const suelto = `/panel/postulaciones/${v.gente.ana.postulacion}/informes/PRUEBA`
    expect.soft((await bajar(`${suelto}/pdf`, info.outputPath('suelto.pdf'))).todo).toContain('Me gustaría ganar S/ 4175 al mes, más movilidad.')
    const enElVisor = JSON.stringify(await exigir<any>(suelto, equipo))
    expect.soft(enElVisor).toContain('Me gustaría ganar S/ 4175 al mes, más movilidad.')
    expect.soft(enElVisor).not.toContain(AVISO)
  })

  for (const [enunciado, respuesta] of [
    ['¿Tienes alguna condición para aceptar la oferta?', 'Que el sueldo sea de 4175 soles y me den movilidad.'],
    ['¿Qué esperas de este trabajo?', 'Aprender, crecer y ganar 4175 soles al mes.'],
    ['¿Algo más que quieras contarnos?', 'Para mí 4175 líquidos sería lo justo.'],
  ] as const) {
    test(`QA-05b · D-1 · «${enunciado}» · «${respuesta}» sigue sin salir en la página ni en el PDF`, async ({}, info) => {
      preguntar(enunciado, respuesta)
      expect.soft(JSON.stringify((await exigir<any>(api(), equipo)).preguntas), 'en la página').not.toMatch(/4[ .,]?175/)
      await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
      const { todo } = await bajar(api('/pdf?contenido=completo'), info.outputPath('completo.pdf'))
      expect.soft(todo, 'en el PDF completo').not.toMatch(/4[ .,]?175/)
      expect.soft(todo, 'la pregunta se queda').toContain(enunciado)
      expect.soft(todo).toContain(AVISO)
    })
  }

  test('AC-16 · un celular escrito en una respuesta tampoco sale en la cita con que se calificó', async ({}, info) => {
    const dicho = 'Armé el tablero yo misma, me pueden llamar al 987 654 321.'
    const suyas = `(select r.id from respuesta r join postulacion p on p.evaluacion_id = r.evaluacion_id where p.id = ${v.gente.ana.postulacion})`
    sql(`begin;
      update respuesta set texto = ${literal(dicho)} where id in ${suyas};
      update nota_respuesta set evidencia_citada = ${literal(dicho)} where respuesta_id in ${suyas};
      commit;`)
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    const { todo } = await bajar(api('/pdf?contenido=completo'), info.outputPath('completo.pdf'))
    expect.soft(todo, 'la cita sí sale').toContain('Armé el tablero yo misma')
    expect.soft(todo).not.toMatch(/987[ .-]?654[ .-]?321/)
  })

  test('QA-07 · QA-11 · D-1 · con un caso y respuestas largas, donde siguen dice «Respuestas a la pregunta N» y nada lleva «…»', async ({}, info) => {
    const caso = `Caso de las seis tiendas. ${'Una cadena perdió a un tercio de su gente en tres meses y cada jefe pide cubrir primero la suya. '.repeat(14)}¿Qué harías?`
    preguntar(caso, `Empiezo por mirar las salidas. ${'Ordeno las vacantes por tienda, acuerdo una fecha con cada jefe y reviso cada semana. '.repeat(30)}Termino con un cierre.`)
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    const numero = (await exigir<any>(api(), equipo)).preguntas.findIndex((p: any) => p.enunciado.startsWith('Caso de las seis tiendas.')) + 1
    expect(numero, 'el caso está entre las preguntas en común').toBeGreaterThan(0)
    const pdf = await bajar(api('/pdf?contenido=comparacion'), info.outputPath('comparacion.pdf'))
    expect.soft(pdf.todo).toContain('Termino con un cierre.')
    expect.soft(pdf.todo.split('Caso de las seis tiendas.').length - 1, 'el caso sale entero una sola vez').toBe(1)
    expect.soft(pdf.todo).toContain('¿Qué harías?')
    const conRespuestas = pdf.hojas.filter((x) => x.texto.includes('Ordeno las vacantes por tienda'))
    expect.soft(conRespuestas.length, 'las respuestas siguen en otra hoja').toBeGreaterThan(1)
    for (const h of conRespuestas) {
      expect.soft(h.texto, `hoja ${h.numero}`).toMatch(new RegExp(`Caso de las seis tiendas\\.|Respuestas a la pregunta ${numero} `))
    }
    for (const h of conRespuestas.slice(1)) expect.soft(h.texto, `hoja ${h.numero}`).toContain(`Respuestas a la pregunta ${numero} `)
    expect.soft(pdf.todo, 'AC-16: ningún texto cortado con «…»').not.toContain('…')
  })

  test('QA-12 · un enlace de WhatsApp del currículum no lleva el celular en el PDF completo; LinkedIn se queda', async ({}, info) => {
    const cv = `(select id from cv where postulacion_id = ${v.gente.ana.postulacion})`
    sql(`begin;
      insert into enlace_cv (cv_id, url, tipo, creado_en) select id, 'https://wa.me/51987654321', 'PORTAFOLIO', now() from cv where id in ${cv};
      insert into enlace_cv (cv_id, url, tipo, creado_en) select id, 'https://www.linkedin.com/in/qa-ig-105', 'OTRO', now() from cv where id in ${cv};
      commit;`)
    try {
      await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
      const donde = info.outputPath('completo.pdf')
      await bajar(api('/pdf?contenido=completo'), donde)
      const conEnlaces = execFileSync('pdftohtml', ['-xml', '-i', '-stdout', donde], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
      expect.soft(conEnlaces, 'los demás enlaces siguen').toContain('linkedin.com/in/qa-ig-105')
      expect.soft([...conEnlaces.matchAll(/href="([^"]*987654321[^"]*)"/g)].map((m) => m[1]), 'direcciones con el celular').toEqual([])
    } finally {
      sql(`delete from enlace_cv where cv_id in ${cv} and url in ('https://wa.me/51987654321', 'https://www.linkedin.com/in/qa-ig-105');`)
    }
  })
})
