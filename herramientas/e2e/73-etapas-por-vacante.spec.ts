/**
 * Cada vacante con sus etapas (specs/Ready/etapas-por-vacante, V95), contra el backend.
 *
 * Tres vacantes sembradas por la API:
 *   - la de siempre, con el recorrido predeterminado (Perfil → Prueba → Decisión);
 *   - una que se configura en la tuerca: se apaga la Prueba, se enciende la Simulación y se sube;
 *   - una Perfil → Decisión, con banco y «Calificar y avanzar sola»: quien supera la mínima pasa
 *     sola a la Decisión, sin ninguna prueba, y en su proceso ve dos etapas;
 *   - una en la que la Decisión, si está, va siempre la última (specs/Ready/decision-siempre-al-final,
 *     V98): se apaga, se enciende, se encienden y se bajan otras, y sigue cerrando el recorrido.
 *
 * En el preview la IA está apagada: el cierre del Perfil se siembra y la nota se pone a mano,
 * como en `58-umbral-del-perfil-integral`.
 */

import { expect, type Page } from '@playwright/test'
import { test } from './ayuda-candidato'
import { limpiarSiempre, sql } from './base-de-datos'
import {
  cuentaDeCandidato,
  empezarEvaluacion,
  entrarAlPanelCon,
  entrarAlPortalCon,
  entregar,
  escribirBorrador,
  estadoDeLaPostulacion,
  exigir,
  pedir,
  postulacionPorUuid,
  postular,
  publicarPreguntas,
  respuestaA,
  responder,
  tokenDePanel,
  uno,
} from './ayuda-preguntas-propias'
import { crearVacante, escribirPrueba, lugarDe, MARCA, publicarPrueba, retirarLoSembrado } from './ayuda-prueba-propia'

const PREGUNTA = 'Cuéntanos una vez que atendiste a un cliente molesto y cómo terminó.'
const RESPUESTA = 'Un cliente esperaba hacía una hora; le expliqué la demora y le di prioridad, se fue tranquilo.'
const EXPLICACION_DE_LA_SIMULACION =
  'La persona elige un día y hace una práctica del trabajo con el equipo. Tú la observas y le pones nota.'

const correos: string[] = []
let equipo = ''
let deSiempre = 0
let aConfigurar = 0
let sinPrueba = 0
let decisionAlFinal = 0

/** Las etapas guardadas de una vacante, en orden. */
const etapasGuardadas = (vacante: number): string[] =>
  String(
    uno(`select coalesce(string_agg(etapa_codigo, ',' order by orden), '') as e from vacante_etapa
          where vacante_id = ${vacante}`).e,
  )
    .split(',')
    .filter(Boolean)

async function abrirLaTuerca(page: Page, vacante: number) {
  await page.goto(`/admin/vacantes/${vacante}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  const cajon = page.getByRole('region', { name: 'Configuración de la vacante' })
  if (!(await cajon.isVisible())) {
    await page.getByRole('button', { name: 'Configuración de la vacante' }).click()
  }
  await expect(cajon).toBeVisible()
  return cajon
}

/** Los nombres de la barra del recorrido de la tuerca, en orden. */
const barra = (cajon: ReturnType<Page['getByRole']>) =>
  cajon.getByRole('list', { name: 'Recorrido de la vacante' }).getByRole('listitem')

async function conBancoYPase(vacante: number) {
  await escribirBorrador(equipo, vacante, [
    {
      nombre: 'General',
      preguntas: [{ tipo: 'ABIERTA', enunciado: PREGUNTA, puntos: 100, queDebeTener: 'La situación, lo que hizo y el final.' }],
    },
  ])
  await publicarPreguntas(equipo, vacante)
}

/** Postula y entrega el banco por la API; devuelve el código y el id de la postulación. */
async function postularYEntregar(token: string, vacante: number): Promise<{ uuid: string; id: number }> {
  const uuid = await postular(token, vacante)
  const id = postulacionPorUuid(uuid)
  await empezarEvaluacion(token, uuid)
  const preguntaId = Number(
    uno(`select o.pregunta_id from orden_pregunta o join postulacion p on p.evaluacion_id = o.evaluacion_id
          where p.id = ${id}`).pregunta_id,
  )
  await responder(token, uuid, preguntaId, { texto: RESPUESTA })
  await entregar(token, uuid)
  return { uuid, id }
}

/** Lo que deja la IA al cerrar el Perfil Integral sin poder calificar la abierta (IA apagada). */
function laIaCierraSinNota(id: number) {
  sql(`begin;
       insert into perfil_talento (postulacion_id, confianza_evidencia, version_pesos_id, actualizado_en, creado_en)
       select p.id, 70, v.version_pesos_id, now(), now()
         from postulacion p join vacante v on v.id = p.vacante_id where p.id = ${id};
       insert into transicion_estado (postulacion_id, estado_anterior_codigo, estado_nuevo_codigo,
                                      es_sistema, aviso_al_candidato, ocurrida_en)
       values (${id}, 'PERFIL_CALIFICANDO', 'PERFIL_POR_CONFIRMAR', true, 'CORREO', now());
       update postulacion set estado_codigo = 'PERFIL_POR_CONFIRMAR', movido_en = now() where id = ${id};
       commit;`)
}

test.describe('Cada vacante con sus etapas', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async () => {
    equipo = await tokenDePanel()
    const lugar = await lugarDe(equipo)
    deSiempre = await crearVacante(equipo, 'Etapas de siempre', lugar)
    aConfigurar = await crearVacante(equipo, 'Etapas a configurar', lugar)
    sinPrueba = await crearVacante(equipo, 'Etapas sin prueba', lugar)
    decisionAlFinal = await crearVacante(equipo, 'Etapas con la Decisión al final', lugar)
  })

  test.afterAll(async () => {
    await limpiarSiempre([() => retirarLoSembrado(correos)])
  })

  test('1 · una vacante nueva nace con Perfil → Prueba → Decisión, y la ⓘ explica cada etapa (AC-01, AC-06)', async ({ page }) => {
    expect(etapasGuardadas(deSiempre)).toEqual(['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'])
    await entrarAlPanelCon(page, equipo)
    const cajon = await abrirLaTuerca(page, deSiempre)

    const bloque = cajon.getByRole('group', { name: 'Etapas de esta vacante' })
    await expect(bloque).toBeVisible()
    await expect(barra(cajon)).toHaveText(['Perfil Integral', 'Prueba del puesto', 'Decisión'])
    await expect(bloque.getByRole('checkbox', { name: 'Perfil Integral' })).toBeChecked()
    await expect(bloque.getByRole('checkbox', { name: 'Perfil Integral' })).toBeDisabled()
    await expect(bloque.getByText('Siempre primera')).toBeVisible()

    const ojo = bloque.getByRole('button', { name: 'Qué se hace en Simulación de trabajo' })
    await ojo.focus()
    await expect(page.getByRole('tooltip')).toHaveText(EXPLICACION_DE_LA_SIMULACION)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  })

  test('2 · apagar la Prueba, encender la Simulación y subirla se guarda en el acto (AC-02, AC-03)', async ({ page }) => {
    await entrarAlPanelCon(page, equipo)
    const cajon = await abrirLaTuerca(page, aConfigurar)
    const bloque = cajon.getByRole('group', { name: 'Etapas de esta vacante' })

    await bloque.getByRole('checkbox', { name: 'Prueba del puesto' }).uncheck()
    await expect(barra(cajon)).toHaveText(['Perfil Integral', 'Decisión'])
    await expect(cajon.getByRole('group', { name: 'Prueba técnica' })).toHaveCount(0)
    await expect.poll(() => etapasGuardadas(aConfigurar)).toEqual(['PERFIL_INTEGRAL', 'DECISION'])

    await bloque.getByRole('checkbox', { name: 'Prueba del puesto' }).check()
    await bloque.getByRole('checkbox', { name: 'Simulación de trabajo' }).check()
    await expect.poll(() => etapasGuardadas(aConfigurar)).toEqual([
      'PERFIL_INTEGRAL',
      'PRUEBA_PUESTO',
      'SIMULACION',
      'DECISION',
    ])
    await bloque.getByRole('button', { name: 'Subir Simulación de trabajo' }).click()
    await expect(barra(cajon)).toHaveText(['Perfil Integral', 'Simulación de trabajo', 'Prueba del puesto', 'Decisión'])
    await expect.poll(() => etapasGuardadas(aConfigurar)).toEqual([
      'PERFIL_INTEGRAL',
      'SIMULACION',
      'PRUEBA_PUESTO',
      'DECISION',
    ])

    // «Calificar y avanzar sola» nombra la etapa que sigue al Perfil (AC-17)
    await exigir(`/panel/vacantes/${aConfigurar}/calificacion-automatica`, equipo, 'POST', { activa: true })
    await page.reload()
    const otraVez = await abrirLaTuerca(page, aConfigurar)
    await expect(otraVez.getByText(/pasa a la simulación de trabajo sin que nadie intervenga/)).toBeVisible()

    // Y la API no guarda un recorrido que no empiece por el Perfil (AC-04)
    const malo = await pedir(`/panel/vacantes/${aConfigurar}/etapas`, equipo, 'PUT', {
      etapas: ['PRUEBA_PUESTO', 'PERFIL_INTEGRAL'],
    })
    expect(malo.estado).toBe(400)
  })

  test('3 · Perfil → Decisión se publica sin prueba y, con la mínima superada, pasa sola a la Decisión (AC-02, AC-07)', async ({ page }) => {
    await exigir(`/panel/vacantes/${sinPrueba}/etapas`, equipo, 'PUT', { etapas: ['PERFIL_INTEGRAL', 'DECISION'] })
    await conBancoYPase(sinPrueba)
    await exigir(`/panel/vacantes/${sinPrueba}/publicacion`, equipo, 'POST')
    await exigir(`/panel/vacantes/${sinPrueba}/calificacion-automatica`, equipo, 'POST', { activa: true })

    const dani = await cuentaDeCandidato('Dani', correos)
    const { uuid, id } = await postularYEntregar(dani.token, sinPrueba)
    laIaCierraSinNota(id)
    await exigir(`/panel/postulaciones/${id}/evaluacion/respuestas/${respuestaA(id, PREGUNTA)}/nota`, equipo, 'PUT', {
      puntaje: 80,
      motivo: `${MARCA}: la IA no pudo calificarla`,
    })

    expect(estadoDeLaPostulacion(id)).toBe('DECISION_POR_CONFIRMAR')
    expect(Number(uno(`select count(*) as n from intento_prueba where postulacion_id = ${id}`).n)).toBe(0)

    // En su proceso ve dos etapas
    await entrarAlPortalCon(page, dani.token)
    await page.goto(`/procesos/${uuid}`)
    await expect(page.getByText('Las dos etapas del proceso, con la fecha en que llegaste a cada una.')).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByText('La decisión final').first()).toBeVisible()
    await expect(page.getByText('La prueba del puesto')).toHaveCount(0)
  })

  test('4 · con el primer postulante las etapas quedan fijas, también por la API (AC-05)', async ({ page }) => {
    const malo = await pedir(`/panel/vacantes/${sinPrueba}/etapas`, equipo, 'PUT', {
      etapas: ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'],
    })
    expect(malo.estado).toBe(409)

    await entrarAlPanelCon(page, equipo)
    const cajon = await abrirLaTuerca(page, sinPrueba)
    const bloque = cajon.getByRole('group', { name: 'Etapas de esta vacante' })
    await expect(bloque.getByText('Fijo desde el primer postulante')).toBeVisible()
    await expect(bloque.getByRole('checkbox', { name: 'Prueba del puesto' })).toBeDisabled()
    // Subir la Validación estaría permitido si no estuviera fija
    await expect(bloque.getByRole('button', { name: 'Subir Validación práctica' })).toBeDisabled()
    // La Decisión, también desactivada y sin flechas (AC-06 de decision-siempre-al-final)
    await expect(bloque.getByRole('checkbox', { name: 'Decisión' })).toBeDisabled()
    await expect(bloque.getByText('Siempre última')).toBeVisible()
    await expect(bloque.getByRole('button', { name: /^(Subir|Bajar) Decisión$/ })).toHaveCount(0)
  })

  test('5 · el ranking solo tiene las pestañas del recorrido, y ?etapa=SIMULACION abre el Perfil (AC-15)', async ({ page }) => {
    await entrarAlPanelCon(page, equipo)
    await page.goto(`/admin/vacantes/${sinPrueba}?etapa=SIMULACION`)
    const pestanas = page.getByRole('tablist', { name: 'Etapa del ranking' }).getByRole('tab')
    await expect(pestanas).toHaveText(['Perfil integral', 'Decisión'], { timeout: 20_000 })
    await expect(page.getByRole('tab', { name: 'Perfil integral' })).toHaveAttribute('aria-selected', 'true')
  })

  test('6 · en una vacante de tres etapas el candidato ve tres tramos (AC-13)', async ({ page }) => {
    await escribirPrueba(equipo, deSiempre, {
      criterios: [
        {
          nombre: 'Atención',
          puntosCalificados: 100,
          calificador: 'IA',
          preguntas: [{ tipo: 'ABIERTA', enunciado: '¿Cómo atenderías una fila de diez personas?', queDebeTener: 'El orden.' }],
        },
      ],
      datos: { modalidad: 'CRONOMETRADA', duracionMinutos: 60, guiaCalificacion: 'Mira el orden.' },
    })
    const publicada = await publicarPrueba(equipo, deSiempre)
    if (publicada.estado !== 200) throw new Error(`publicar la prueba contestó ${publicada.estado}`)
    await exigir(`/panel/vacantes/${deSiempre}/aplicacion-evaluacion`, equipo, 'POST', { aplica: false })
    await exigir(`/panel/vacantes/${deSiempre}/publicacion`, equipo, 'POST')

    const eva = await cuentaDeCandidato('Eva', correos)
    const uuid = await postular(eva.token, deSiempre)
    await entrarAlPortalCon(page, eva.token)
    await page.goto(`/procesos/${uuid}`)
    await expect(page.getByText('Las tres etapas del proceso, con la fecha en que llegaste a cada una.')).toBeVisible({
      timeout: 20_000,
    })
    for (const tramo of ['Tu perfil', 'La prueba del puesto', 'La decisión final']) {
      await expect(page.getByText(tramo, { exact: true }).first()).toBeVisible()
    }
    await expect(page.getByText('La simulación de trabajo')).toHaveCount(0)
  })

  test('7 · la Decisión va siempre la última: sin flechas, se apaga y al encenderla cierra el recorrido (AC-04 de decision-siempre-al-final)', async ({ page }) => {
    await entrarAlPanelCon(page, equipo)
    const cajon = await abrirLaTuerca(page, decisionAlFinal)
    const bloque = cajon.getByRole('group', { name: 'Etapas de esta vacante' })
    const filas = bloque.locator('[data-etapa]')
    const decision = bloque.getByRole('checkbox', { name: 'Decisión' })

    await expect(bloque.getByText('Siempre última')).toBeVisible()
    await expect(bloque.getByRole('button', { name: /^(Subir|Bajar) Decisión$/ })).toHaveCount(0)
    await expect(decision).toBeChecked()
    await expect(decision).toBeEnabled()
    await expect(filas.last()).toHaveAttribute('data-etapa', 'DECISION')

    await decision.uncheck()
    await expect(barra(cajon)).toHaveText(['Perfil Integral', 'Prueba del puesto'])
    await expect.poll(() => etapasGuardadas(decisionAlFinal)).toEqual(['PERFIL_INTEGRAL', 'PRUEBA_PUESTO'])
    await expect(filas.last()).toHaveAttribute('data-etapa', 'DECISION')

    await bloque.getByRole('checkbox', { name: 'Validación práctica' }).check()
    await expect.poll(() => etapasGuardadas(decisionAlFinal)).toEqual(['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'VALIDACION'])

    await decision.check()
    await expect(barra(cajon)).toHaveText(['Perfil Integral', 'Prueba del puesto', 'Validación práctica', 'Decisión'])
    await expect.poll(() => etapasGuardadas(decisionAlFinal)).toEqual([
      'PERFIL_INTEGRAL',
      'PRUEBA_PUESTO',
      'VALIDACION',
      'DECISION',
    ])
  })

  test('8 · al encender y bajar otras etapas la Decisión sigue la última, y la de encima no la pasa (AC-05 de decision-siempre-al-final)', async ({ page }) => {
    await entrarAlPanelCon(page, equipo)
    const cajon = await abrirLaTuerca(page, decisionAlFinal)
    const bloque = cajon.getByRole('group', { name: 'Etapas de esta vacante' })
    const filas = bloque.locator('[data-etapa]')

    // La Validación está justo encima de la Decisión: no baja
    await expect(bloque.getByRole('button', { name: 'Bajar Validación práctica' })).toBeDisabled()

    await bloque.getByRole('checkbox', { name: 'Simulación de trabajo' }).check()
    await expect.poll(() => etapasGuardadas(decisionAlFinal)).toEqual([
      'PERFIL_INTEGRAL',
      'PRUEBA_PUESTO',
      'SIMULACION',
      'VALIDACION',
      'DECISION',
    ])

    await bloque.getByRole('button', { name: 'Bajar Simulación de trabajo' }).click()
    await expect(barra(cajon)).toHaveText([
      'Perfil Integral',
      'Prueba del puesto',
      'Validación práctica',
      'Simulación de trabajo',
      'Decisión',
    ])
    await expect.poll(() => etapasGuardadas(decisionAlFinal)).toEqual([
      'PERFIL_INTEGRAL',
      'PRUEBA_PUESTO',
      'VALIDACION',
      'SIMULACION',
      'DECISION',
    ])
    await expect(filas.last()).toHaveAttribute('data-etapa', 'DECISION')
    await expect(bloque.getByRole('button', { name: 'Bajar Simulación de trabajo' })).toBeDisabled()
    await expect(bloque.getByRole('button', { name: 'Bajar Validación práctica' })).toBeEnabled()

    // Y la API no guarda la Decisión en medio: 400 con su porqué, sin tocar lo guardado (AC-01)
    const malo = await pedir(`/panel/vacantes/${decisionAlFinal}/etapas`, equipo, 'PUT', {
      etapas: ['PERFIL_INTEGRAL', 'DECISION', 'PRUEBA_PUESTO'],
    })
    expect(malo.estado).toBe(400)
    expect(JSON.stringify(malo.cuerpo)).toContain('El recorrido tiene que terminar en Decisión: va siempre última.')
    expect(etapasGuardadas(decisionAlFinal)).toEqual([
      'PERFIL_INTEGRAL',
      'PRUEBA_PUESTO',
      'VALIDACION',
      'SIMULACION',
      'DECISION',
    ])
  })
})
