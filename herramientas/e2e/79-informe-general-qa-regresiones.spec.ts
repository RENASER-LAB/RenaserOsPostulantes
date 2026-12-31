/**
 * QA del informe general: lo que la revisión del 30/12/2026 encontró mal. Cada prueba lleva el
 * identificador de su hallazgo y describe lo que pide la spec informe-del-grupo.
 *
 *   - QA-04: un nombre que también es un lugar o una empresa cambia lo que otra persona escribió.
 *   - QA-05: una pregunta de sueldo escrita con otras palabras llega a la comparación y al PDF.
 *   - QA-06: un hueco en la lista de personas da un error del servidor en lugar de un pedido inválido.
 *   - QA-07: una pregunta queda sola al pie de la hoja y sus respuestas pasan a la siguiente.
 */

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
import { exigir, pedir, tokenDePanel } from './ayuda-preguntas-propias'
import { limpiarSiempre, literal, sql } from './base-de-datos'

const MARCA_REGRESIONES = 'QA-IG-104'
const correos: string[] = []
let equipo = ''
let v: VacanteEntera
const api = (resto = '') => `/panel/vacantes/${v.id}/informe-general${resto}`

const llamarse = (postulacion: number, nombre: string, apellidos: string) =>
  sql(`update persona set nombre = ${literal(nombre)}, apellidos = ${literal(apellidos)}
        where id = (select u.persona_id from usuario u join postulacion p on p.usuario_id = u.id where p.id = ${postulacion});`)

async function bajar(donde: string, contenido: 'completo' | 'comparacion') {
  const r = await fetch(`${API}${api(`/pdf?contenido=${contenido}`)}`, { headers: { Authorization: `Bearer ${equipo}` } })
  expect(r.status).toBe(200)
  writeFileSync(donde, Buffer.from(await r.arrayBuffer()))
  return leerPdf(donde)
}

test.describe('QA · regresiones del informe general', () => {
  test.beforeAll(async () => {
    test.setTimeout(180_000)
    equipo = await tokenDePanel()
    v = await sembrarLaVacanteEntera(equipo, correos, MARCA_REGRESIONES)
  })
  test.beforeEach(() => sinInformes(v.id))
  test.afterAll(async () => {
    await limpiarSiempre([() => retirarLaVacanteEntera(correos, MARCA_REGRESIONES)])
  })

  test('QA-04 · los lugares y las empresas que alguien escribió no cambian por el nombre de otra persona', async () => {
    const { ana, bruno, carla, diego } = v.gente
    llamarse(ana.postulacion, 'Juan Miguel', 'Torres Quispe')
    llamarse(bruno.postulacion, 'Rosa María', 'Mercado Medina')
    const respuesta = 'Primero la tienda de San Miguel y después la de Jesús María, porque ahí perdieron más gente.'
    sql(`update dato_cv set ultimo_puesto = 'Jefa de tienda en San Miguel', ultima_empresa = 'Mercado Libre' where postulacion_id = ${carla.postulacion};
         update respuesta_prueba r set texto = ${literal(respuesta)} from intento_prueba i, pregunta q
          where i.id = r.intento_prueba_id and i.postulacion_id = ${diego.postulacion} and q.id = r.pregunta_id
            and q.enunciado = ${literal(PREGUNTAS_DE_LA_PRUEBA[1]!)};`)
    try {
      const { personas, preguntas } = await exigir<any>(api(), equipo)
      const deCarla = personas.find((p: any) => p.postulacionId === carla.postulacion)
      expect.soft(deCarla.ultimoPuesto).toBe('Jefa de tienda en San Miguel')
      expect.soft(deCarla.ultimoDetalle).toContain('Mercado Libre')
      const suya = preguntas.find((p: any) => p.enunciado === PREGUNTAS_DE_LA_PRUEBA[1])
      expect.soft(suya.respuestas[3].respuesta).toBe(respuesta)
    } finally {
      llamarse(ana.postulacion, 'Ana', 'Torres Quispe')
      llamarse(bruno.postulacion, 'Bruno', 'Salas Medina')
    }
  })

  test('QA-05 · lo que alguien pide ganar no sale aunque se pregunte con otras palabras', async ({}, info) => {
    const gente = [v.gente.ana, v.gente.bruno, v.gente.carla, v.gente.diego].map((p) => p.postulacion).join(',')
    for (const enunciado of ['¿Qué remuneración esperas para este puesto?', '¿Cuánto te gustaría ganar?', '¿Qué sueldo pides?']) {
      sinInformes(v.id)
      sql(`begin;
           update pregunta set enunciado = ${literal(enunciado)} where id in (
             select r.pregunta_id from respuesta_prueba r join intento_prueba i on i.id = r.intento_prueba_id
               join pregunta q on q.id = r.pregunta_id
              where i.postulacion_id in (${gente}) and q.criterio_banco_id in (select id from criterio_banco where nombre = 'Presupuesto y costos'));
           update respuesta_prueba r set texto = 'Me gustaría ganar S/ 4175 al mes, más movilidad.' from intento_prueba i, pregunta q
            where i.id = r.intento_prueba_id and i.postulacion_id in (${gente}) and q.id = r.pregunta_id and q.enunciado = ${literal(enunciado)};
           commit;`)
      const visto = JSON.stringify((await exigir<any>(api(), equipo)).preguntas)
      expect.soft(visto, `«${enunciado}» en la página`).not.toContain('4175')
      await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
      const pdf = await bajar(info.outputPath('comparacion.pdf'), 'comparacion')
      expect.soft(pdf.hojas.map((h) => h.texto).join(' '), `«${enunciado}» en el PDF`).not.toContain('4175')
    }
  })

  test('QA-06 · un hueco en la lista de personas es un pedido inválido, no un error del servidor', async () => {
    const ana = v.gente.ana.postulacion
    expect.soft((await pedir(api(`?personas=,${ana}`), equipo)).estado).toBe(400)
    expect.soft((await pedir(api(), equipo, 'POST', { personas: [null, ana] })).estado).toBe(400)
  })

  test('QA-07 · en el PDF, cada pregunta empieza en la misma hoja que sus respuestas', async ({}, info) => {
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    const { preguntas } = await exigir<any>(api(), equipo)
    const pdf = await bajar(info.outputPath('comparacion.pdf'), 'comparacion')
    for (const p of preguntas) {
      const hoja = pdf.hojas.find((h) => h.texto.includes(p.enunciado))
      expect.soft(hoja, p.enunciado).toBeDefined()
      const empieza = String(p.respuestas.find(Boolean).respuesta).split(/\s+/).slice(0, 3).join(' ')
      const despues = hoja!.texto.slice(hoja!.texto.indexOf(p.enunciado) + p.enunciado.length)
      expect.soft(despues, `las respuestas de «${p.enunciado}» (hoja ${hoja!.numero})`).toContain(empieza)
    }
  })
})
