/**
 * QA de «Cada vacante con sus etapas» (specs/Ready/etapas-por-vacante, V95), contra el backend.
 *
 * Completa `73-etapas-por-vacante` con lo que esa suite no recorre:
 *   - el avance manual por un recorrido reordenado y el rótulo «Etapa N /» (AC-08, AC-21);
 *   - una vacante que termina en Validación: ni «Avanzar» ni aviso al contratar (AC-09);
 *   - «Cómo pesa en esta vacante» y el texto del pase sin etapa siguiente (AC-11, AC-17);
 *   - la portada (AC-22);
 *   - y las regresiones de la exploración: el visor de informes y la ayuda de «Sin evaluación»
 *     en una vacante sin Prueba (QA-ETP-01, QA-ETP-02);
 *   - y las de la integración con main: la lista de vacantes (#113) y el informe de la
 *     evaluación con el seguimiento de pendientes (V94) en un recorrido corto o reordenado
 *     (QA-ETP-03, QA-ETP-04).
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
  editorDe,
  entrarAlPanelCon,
  entrarAlPortalCon,
  escribirBorrador,
  estadoDeLaPostulacion,
  exigir,
  pedir,
  postulacionPorUuid,
  postular,
  publicarPreguntas,
  tokenDePanel,
  uno,
} from './ayuda-preguntas-propias'
import { crearVacante, escribirPrueba, lugarDe, MARCA, publicarPrueba, retirarLoSembrado } from './ayuda-prueba-propia'
import {
  PREGUNTA_ABIERTA_1,
  PREGUNTA_ABIERTA_2,
  PREGUNTA_CERRADA,
  curriculumCalificado,
  persona,
  rendirLaEvaluacion,
  respuestaDe,
  retrato,
} from './ayuda-informes-qa'
import {
  bloque,
  dudasDeLaEvaluacion,
  informe,
  llegaElSeguimiento,
  numeroDe,
  seguimientoVivo,
  terminarTrabajo,
  trabajoVivo,
} from './ayuda-seguimiento-qa'

const correos: string[] = []
let equipo = ''
/** Las postulaciones con informe y seguimiento sembrados (QA-ETP-04): se limpian antes que sus cuentas. */
const conInforme: number[] = []

/** Lo que el informe y el seguimiento dejan en la base (V84, V94), antes de borrar las cuentas. */
function retirarLoDelInforme(): void {
  if (!conInforme.length) return
  const ids = conInforme.join(',')
  sql(`begin;
       delete from seguimiento_pendiente where postulacion_id in (${ids});
       delete from texto_informe where postulacion_id in (${ids});
       delete from ejecucion_ia where trabajo_ia_id in (select id from trabajo_ia where postulacion_id in (${ids}));
       delete from trabajo_ia where postulacion_id in (${ids});
       commit;`)
}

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
    await limpiarSiempre([retirarLoDelInforme, () => retirarLoSembrado(correos)])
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
    const guia = page.getByRole('region', { name: 'Sigue de cerca tu postulación' })
    await expect(guia.getByText(/Cada vacante tiene su propio recorrido/)).toBeVisible({ timeout: 20_000 })
    await expect(guia.getByText('Ejemplo de postulación')).toBeVisible()
    await expect(guia.getByRole('list', { name: 'Historial del ejemplo' })).toBeVisible()
    await guia.getByRole('button', { name: 'Pendientes 1' }).click()
    await expect(guia.getByRole('heading', { name: 'Prueba del puesto habilitada' })).toBeVisible()
    await expect(guia.getByRole('link', { name: 'Ver mis procesos' })).toHaveAttribute('href', '/procesos')
    await expect(page.getByText(/cinco etapas/i)).toHaveCount(0)
  })

  test('QA-ETP-03 · la lista de vacantes solo cuenta las etapas del recorrido, en su orden', async ({ page }) => {
    // La lista con el anillo de postulantes llegó de main (#113) y cuenta por las cinco de siempre.
    const sufijo = Date.now()
    const corta = `Lista Perfil y Decisión ${sufijo}`
    const reordenada = `Lista reordenada ${sufijo}`
    const idCorta = await vacanteCon(corta, ['PERFIL_INTEGRAL', 'DECISION'], false)
    const idReordenada = await vacanteCon(reordenada, ['PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO', 'DECISION'], true)
    const cuenta = await cuentaDeCandidato('Lista', correos)
    await postular(cuenta.token, idCorta)
    await postular(cuenta.token, idReordenada)

    await entrarAlPanelCon(page, equipo)
    await page.goto('/admin')
    const casillas = (titulo: string) =>
      page
        .getByRole('row')
        .filter({ hasText: titulo })
        .getByRole('list', { name: 'Postulantes por etapa' })
        .getByRole('listitem')
    // Perfil → Decisión: ni Prueba, ni Simulación, ni Validación.
    await expect.soft(casillas(corta)).toHaveText([/^Perfil\s*1$/, /^Decisión\s*0$/], { timeout: 20_000 })
    // Perfil → Simulación → Prueba → Decisión: la Simulación antes de la Prueba y sin Validación.
    await expect
      .soft(casillas(reordenada))
      .toHaveText([/^Perfil\s*1$/, /^Simulación\s*0$/, /^Prueba\s*0$/, /^Decisión\s*0$/], { timeout: 20_000 })
  })

  test('QA-ETP-04 · sin Prueba, el informe de la evaluación no manda a verificar en la prueba lo que dejó el seguimiento', async ({ page }) => {
    test.setTimeout(120_000)
    // Perfil → Decisión con preguntas propias: la evaluación es el último informe de la vacante.
    const vacante = await crearVacante(equipo, `Informe sin Prueba ${Date.now()}`, await lugarDe(equipo))
    await escribirBorrador(equipo, vacante, [
      {
        nombre: 'Selección',
        preguntas: [
          {
            tipo: 'OPCION_UNICA',
            enunciado: PREGUNTA_CERRADA,
            puntos: 20,
            opciones: [{ texto: 'Más de 40', puntos: 20 }, { texto: 'Menos de 10', puntos: 0 }],
          },
          { tipo: 'ABIERTA', enunciado: PREGUNTA_ABIERTA_1, puntos: 50, queDebeTener: 'Cifras, plazos y su papel.' },
        ],
      },
      {
        nombre: 'Relaciones laborales',
        preguntas: [{ tipo: 'ABIERTA', enunciado: PREGUNTA_ABIERTA_2, puntos: 30, queDebeTener: 'El conflicto y el acuerdo.' }],
      },
    ])
    await publicarPreguntas(equipo, vacante)
    await exigir(`/panel/vacantes/${vacante}/etapas`, equipo, 'PUT', { etapas: ['PERFIL_INTEGRAL', 'DECISION'] })
    await exigir(`/panel/vacantes/${vacante}/publicacion`, equipo, 'POST')
    await exigir(`/panel/vacantes/${vacante}/calificacion-automatica`, equipo, 'POST', { activa: false })

    // Rinde la evaluación; su CV deja dudas y la IA (apagada en el preview) habría calificado.
    const maria = await persona(vacante, 'María José', 'Sin Prueba QA', correos)
    const p = maria.postulacion
    conInforme.push(p)
    await rendirLaEvaluacion(maria)
    curriculumCalificado(p, true)
    retrato(p)
    mover(p, 'PERFIL_POR_CONFIRMAR')
    const guia = Number((await editorDe(equipo, vacante)).publicada.versionGuia)
    sql(`insert into nota_respuesta (respuesta_id, puntaje, explicacion, evidencia_citada, version_guia,
                                     c1_episodio, c2_autoria, c3_dato, c4_incomodidad)
         values (${respuestaDe(p, PREGUNTA_ABIERTA_1)}, 42,
                 ${literal(`${MARCA}: cuenta la campaña con cifras propias y su papel.`)},
                 ${literal('cubrí 45 puestos en 6 semanas')}, ${guia}, true, true, true, false);`)
    await exigir(`/panel/postulaciones/${p}/evaluacion/respuestas/${respuestaDe(p, PREGUNTA_ABIERTA_2)}/nota`, equipo, 'PUT', {
      puntaje: 20,
      motivo: `${MARCA}: la IA no la calificó`,
    })

    // Llega el seguimiento de la evaluación (V94) por el mismo camino que en su suite.
    const trabajo = seguimientoVivo(p, 'EVALUACION')
    const redactor = trabajoVivo(p, 'REDACTOR_INFORME', 'informe_evaluacion')
    const antes = await informe(equipo, p, 'evaluacion')
    const hecho = dudasDeLaEvaluacion(antes, {
      resuelta: { pregunta: numeroDe(antes, PREGUNTA_ABIERTA_2), cita: 'acordamos un cronograma de EPP' },
      empeoro: { pregunta: numeroDe(antes, PREGUNTA_ABIERTA_1), cita: 'cerramos con un costo por contratación de S/ 310' },
    })
    llegaElSeguimiento(p, 'EVALUACION', hecho.dudas, trabajo)
    terminarTrabajo(redactor, 'FALLIDO')

    const eva = await informe(equipo, p, 'evaluacion')
    // Lo que sigue abierto del CV pasa a lo pendiente del informe…
    expect(bloque(eva, 'PENDIENTE')!.puntos.filter((q) => q.origen === 'CV').map((q) => q.etiqueta)).toEqual([
      'Empeoró',
      'Sigue pendiente',
      'Sigue pendiente',
    ])
    // …pero la vacante no tiene Prueba: ningún bloque puede mandarlo a verificar en ella.
    expect.soft(eva.bloques.map((b) => b.titulo).filter((t) => /prueba del puesto/i.test(t))).toEqual([])

    // Y lo mismo en el visor del panel.
    await entrarAlPanelCon(page, equipo)
    await page.goto(`/admin/vacantes/${vacante}/informes?postulante=${p}&etapa=evaluacion`)
    await expect(page.getByRole('heading', { name: 'Lo que pidió el CV' })).toBeVisible({ timeout: 20_000 })
    await expect.soft(page.getByRole('heading', { name: /prueba del puesto/i })).toHaveCount(0)
  })
})
