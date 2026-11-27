/**
 * QA de «Cada vacante con sus etapas» (specs/Ready/etapas-por-vacante, V95), contra el backend.
 *
 * Completa `73-etapas-por-vacante` con lo que esa suite no recorre:
 *   - el avance manual por un recorrido reordenado y el rótulo «Etapa N /» (AC-08, AC-21);
 *   - una vacante que termina en Validación: ni «Avanzar» ni aviso al contratar (AC-09);
 *   - «Cómo pesa en esta vacante» y el texto del pase sin etapa siguiente (AC-11, AC-17);
 *   - la portada (AC-22);
 *   - y las regresiones de la exploración: el visor de informes y la ayuda de «Sin evaluación»
 *     en una vacante sin Prueba (QA-ETP-01, QA-ETP-02).
 *
 * Las vacantes llevan la marca de `ayuda-prueba-propia` y se retiran con su limpieza; las
 * cuentas, por su lista de correos. Los movimientos que el preview no puede dar solo (la IA y
 * la Simulación no corren aquí) se siembran con su transición, como en `73-etapas-por-vacante`.
 */

import { expect, type Page } from '@playwright/test'
import { test } from './ayuda-candidato'
import { limpiarSiempre, literal, sql } from './base-de-datos'
import {
  cuentaDeCandidato,
  entrarAlPanelCon,
  entrarAlPortalCon,
  estadoDeLaPostulacion,
  exigir,
  pedir,
  postulacionPorUuid,
  postular,
  tokenDePanel,
  uno,
} from './ayuda-preguntas-propias'
import { crearVacante, escribirPrueba, lugarDe, MARCA, publicarPrueba, retirarLoSembrado } from './ayuda-prueba-propia'

const correos: string[] = []
let equipo = ''

const PRUEBA_SENCILLA = {
  criterios: [
    {
      nombre: 'Atención',
      puntosCalificados: 100,
      calificador: 'IA' as const,
      preguntas: [{ tipo: 'ABIERTA' as const, enunciado: '¿Cómo atenderías una fila de diez personas?', queDebeTener: 'El orden.' }],
    },
  ],
  datos: { modalidad: 'CRONOMETRADA' as const, duracionMinutos: 60, guiaCalificacion: 'Mira el orden.' },
}

/** Una vacante sin evaluación del banco, con este recorrido y, si lo pide, su prueba publicada. */
async function vacanteCon(nombre: string, etapas: string[] | null, conPrueba: boolean, publicar = true): Promise<number> {
  const id = await crearVacante(equipo, nombre, await lugarDe(equipo))
  if (etapas) await exigir(`/panel/vacantes/${id}/etapas`, equipo, 'PUT', { etapas })
  await exigir(`/panel/vacantes/${id}/aplicacion-evaluacion`, equipo, 'POST', { aplica: false })
  if (conPrueba) {
    await escribirPrueba(equipo, id, PRUEBA_SENCILLA)
    const r = await publicarPrueba(equipo, id)
    expect(r.estado, JSON.stringify(r.cuerpo)).toBe(200)
  }
  if (publicar) await exigir(`/panel/vacantes/${id}/publicacion`, equipo, 'POST')
  return id
}

/** Lo que dejaría el sistema al mover la postulación: su transición y su estado. */
function mover(postulacion: number, a: string) {
  const de = estadoDeLaPostulacion(postulacion)
  sql(`begin;
       insert into transicion_estado (postulacion_id, estado_anterior_codigo, estado_nuevo_codigo, es_sistema, ocurrida_en)
       values (${postulacion}, ${literal(de)}, ${literal(a)}, true, now());
       update postulacion set estado_codigo = ${literal(a)}, movido_en = now() where id = ${postulacion};
       commit;`)
}

const intentos = (postulacion: number) =>
  Number(uno(`select count(*) as n from intento_prueba where postulacion_id = ${postulacion}`).n)

const avanzar = (postulacion: number) =>
  pedir(`/panel/postulaciones/${postulacion}/confirmacion-avance`, equipo, 'POST', { motivo: `${MARCA}: avanza` })

/** Los tramos de «Tu recorrido», en orden: la primera lista de la página (la otra es «Cómo llegaste hasta aquí»). */
const tramos = (page: Page) =>
  page.locator('main ol[role="list"]').first().locator(':scope > li > div > p:first-child')

async function abrirLaTuerca(page: Page, vacante: number) {
  await page.goto(`/admin/vacantes/${vacante}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  const cajon = page.getByRole('region', { name: 'Configuración de la vacante' })
  if (!(await cajon.isVisible())) await page.getByRole('button', { name: 'Configuración de la vacante' }).click()
  await expect(cajon).toBeVisible()
  return cajon
}

/** Una vacante Perfil → Validación con una postulante en «Validación · por confirmar». */
async function postulanteAlFinalDeLaValidacion(nombre: string) {
  const vacante = await vacanteCon('Termina en Validación', ['PERFIL_INTEGRAL', 'VALIDACION'], false)
  const cuenta = await cuentaDeCandidato(nombre, correos)
  const id = postulacionPorUuid(await postular(cuenta.token, vacante))
  mover(id, 'VALIDACION_POR_CONFIRMAR')
  return { vacante, id, nombre: `${nombre} Preguntas QA` }
}

/** Cada caso siembra lo suyo: un fallo no arrastra a los demás. */
test.describe('Cada vacante con sus etapas · QA', () => {
  test.beforeAll(async () => {
    equipo = await tokenDePanel()
  })

  test.afterAll(async () => {
    await limpiarSiempre([() => retirarLoSembrado(correos)])
  })

  test('AC-08 · AC-21 · Perfil → Simulación → Prueba: «Avanzar» sigue el recorrido y la prueba es la «Etapa 3»', async ({ page }) => {
    const reordenada = await vacanteCon('Etapas reordenadas', ['PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO', 'DECISION'], true)
    const ines = await cuentaDeCandidato('Inés', correos)
    const uuid = await postular(ines.token, reordenada)
    const id = postulacionPorUuid(uuid)
    expect(estadoDeLaPostulacion(id)).toBe('PERFIL_POR_CONFIRMAR')

    // Del Perfil a la Simulación, no a la Prueba: y no se crea ninguna prueba todavía
    expect((await avanzar(id)).estado).toBe(200)
    expect(estadoDeLaPostulacion(id)).toBe('SIMULACION_POR_HABILITAR')
    expect(intentos(id)).toBe(0)

    // Al confirmar la Simulación entra a la Prueba, con su instrumento creado
    mover(id, 'SIMULACION_POR_CONFIRMAR')
    expect((await avanzar(id)).estado).toBe(200)
    expect(estadoDeLaPostulacion(id)).toBe('PRUEBA_TURNO_CANDIDATO')
    expect(intentos(id)).toBe(1)

    // El portal pinta los cuatro tramos en el orden de SU vacante
    await entrarAlPortalCon(page, ines.token)
    await page.goto(`/procesos/${uuid}`)
    await expect(page.getByText('Las cuatro etapas del proceso, con la fecha en que llegaste a cada una.')).toBeVisible({
      timeout: 20_000,
    })
    await expect(tramos(page)).toHaveText(['Tu perfil', 'La simulación de trabajo', 'La prueba del puesto', 'La decisión final'])

    // Y el rótulo de la prueba lleva su lugar en el recorrido
    await page.goto(`/procesos/${uuid}/prueba`)
    await expect(page.locator('h1[data-seccion="Etapa 3 / Prueba del puesto"]')).toBeVisible({ timeout: 20_000 })
  })

  test('AC-21 · con el predeterminado, la prueba es la «Etapa 2»', async ({ page }) => {
    const deSiempre = await vacanteCon('Etapas de siempre con prueba', null, true)
    const rosa = await cuentaDeCandidato('Rosa', correos)
    const uuid = await postular(rosa.token, deSiempre)
    const id = postulacionPorUuid(uuid)
    expect((await avanzar(id)).estado).toBe(200)
    expect(estadoDeLaPostulacion(id)).toBe('PRUEBA_TURNO_CANDIDATO')

    await entrarAlPortalCon(page, rosa.token)
    await page.goto(`/procesos/${uuid}/prueba`)
    await expect(page.locator('h1[data-seccion="Etapa 2 / Prueba del puesto"]')).toBeVisible({ timeout: 20_000 })
  })

  test('AC-09 · si la Validación es la última, desde su «por confirmar» no se avanza: se contrata o se descarta', async ({ page }) => {
    const { vacante: enValidacion, id, nombre: quienValida } = await postulanteAlFinalDeLaValidacion('Vale')

    // La API no se inventa a dónde ir
    expect((await avanzar(id)).estado).toBe(409)
    expect(estadoDeLaPostulacion(id)).toBe('VALIDACION_POR_CONFIRMAR')

    // El panel no ofrece «Avanzar», sí «Descartar»
    await entrarAlPanelCon(page, equipo)
    await page.goto(`/admin/vacantes/${enValidacion}?etapa=VALIDACION`)
    await expect(page.getByRole('tablist', { name: 'Etapa del ranking' }).getByRole('tab')).toHaveText(
      ['Perfil integral', 'Validación'],
      { timeout: 20_000 },
    )
    await page.getByRole('checkbox', { name: `Avanza ${quienValida}`, exact: true }).check()
    const marcado = page.getByRole('group', { name: 'Lo marcado' })
    await expect(marcado.getByRole('button', { name: /Descartar/ })).toBeVisible()
    await expect(marcado.getByRole('button', { name: /^Avanzar/ })).toHaveCount(0)
    await marcado.getByRole('button', { name: /Soltar selección/ }).click()

    // «Contratar» desde la ficha no avisa de etapas que faltan: no le falta ninguna
    await page.getByText(quienValida).first().click()
    await page.getByRole('button', { name: 'Contratar', exact: true }).first().click()
    const dialogo = page.getByRole('dialog').last()
    await expect(dialogo).toContainText(`Contratar a ${quienValida}`)
    await expect(dialogo).not.toContainText('sin pasar por las etapas que faltan')
    await dialogo.getByRole('button', { name: 'Cancelar' }).click()
  })

  test('QA-ETP-01 · AC-16 · sin Prueba, el visor de informes no habla de la prueba ni de la nota combinada', async ({ page }) => {
    const { vacante: enValidacion, nombre: quienValida } = await postulanteAlFinalDeLaValidacion('Lía')
    await entrarAlPanelCon(page, equipo)
    await page.goto(`/admin/vacantes/${enValidacion}/informes`)
    await expect(page.locator('main').getByText(quienValida, { exact: true }).first()).toBeVisible({ timeout: 20_000 })
    const visor = page.locator('main')

    // Sin informe de la prueba: ni pestaña, ni columna, ni «sus 3 informes». Se comprueban
    // todas (soft) para que el informe diga cada una que falle.
    await expect.soft(visor.getByRole('tab', { name: 'Prueba' })).toHaveCount(0)
    await expect.soft(visor.getByText(/^Pru$/i)).toHaveCount(0)
    await expect.soft(visor.getByRole('button', { name: /sus 3 informes/i })).toHaveCount(0)
    // Y no promete un orden que no usa: sin Prueba ordena por la nota del Perfil Integral
    await expect.soft(visor.getByText(/nota combinada/i)).toHaveCount(0)
  })

  test('AC-11 · AC-17 · «Cómo pesa en esta vacante» reparte la v4 y el pase sin etapa siguiente lo dice', async ({ page }) => {
    const sinPrueba = await vacanteCon('Etapas para los pesos', null, false, false)
    await entrarAlPanelCon(page, equipo)
    const cajon = await abrirLaTuerca(page, sinPrueba)

    // Perfil → Prueba → Decisión con la v4 (40 / 30 / 15 / 15): 57,14 y 42,86
    const tabla = cajon.getByRole('table', { name: 'Cómo pesa en esta vacante' })
    await expect(tabla.getByRole('row')).toHaveText([
      /Etapa\s*En la versión\s*En esta vacante/,
      /Perfil Integral.*40,00\s*57,14/,
      /Prueba del puesto\s*30,00\s*42,86/,
      /Simulación de trabajo\s*15,00\s*—/,
      /Validación práctica\s*15,00\s*—/,
    ])

    // Solo el Perfil: pesa 100 y el pase no mueve a nadie
    await exigir(`/panel/vacantes/${sinPrueba}/etapas`, equipo, 'PUT', { etapas: ['PERFIL_INTEGRAL'] })
    await exigir(`/panel/vacantes/${sinPrueba}/calificacion-automatica`, equipo, 'POST', { activa: true })
    await page.reload()
    const otraVez = await abrirLaTuerca(page, sinPrueba)
    await expect(otraVez.getByRole('table', { name: 'Cómo pesa en esta vacante' }).getByRole('row').nth(1)).toHaveText(
      /Perfil Integral.*40,00\s*100,00/,
    )
    await expect(
      otraVez.getByText(/si llega a la nota mínima, queda lista para que la contrates o descartes desde su ficha/),
    ).toBeVisible()
    await expect(otraVez.getByText(/pasa sola a la prueba del puesto|pasa a la prueba del puesto/)).toHaveCount(0)
  })

  test('QA-ETP-02 · sin Prueba, la ayuda de «Sin evaluación» no promete la etapa técnica', async ({ page }) => {
    // Solo el Perfil Integral, sin evaluación del banco: lo siguiente no es ninguna etapa técnica.
    const sinPrueba = await vacanteCon('Etapas sin etapa técnica', ['PERFIL_INTEGRAL'], false, false)
    await entrarAlPanelCon(page, equipo)
    const cajon = await abrirLaTuerca(page, sinPrueba)
    const preguntas = cajon.getByRole('group', { name: 'Las preguntas del Perfil Integral' })
    await expect(preguntas.getByRole('radio', { name: 'Sin evaluación' })).toBeChecked()
    await expect(preguntas.getByText(/etapa técnica/)).toHaveCount(0)
  })

  test('AC-22 · la portada no promete cinco etapas', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Cada vacante arma su recorrido con estas etapas')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText(/cinco etapas/i)).toHaveCount(0)
  })
})
