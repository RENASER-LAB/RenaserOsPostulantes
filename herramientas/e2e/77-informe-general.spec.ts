/**
 * El informe general de la vacante (spec informe-del-grupo, V101), contra el backend de verdad: los
 * 5 primeros comparados, cambiar personas, generar, recargar, los dos PDF, el aviso de
 * desactualizado, el fallo de la IA, la vacante que solo tiene el CV y quien no tiene permiso.
 *
 * La IA del preview está apagada: qué se simula y cómo, en `ayuda-informe-general.ts`.
 */

import { statSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { IA_REAL } from './ayuda'
import { test } from './ayuda-candidato'
import {
  MARCA,
  cambiarNota,
  conLaIaSimulada,
  fallaElInforme,
  generaciones,
  llegaElInforme,
  pedirElInforme,
  retirarElTerreno,
  sembrarElTerreno,
  sinInformes,
  type Terreno,
} from './ayuda-informe-general'
import { equipoSin } from './ayuda-pesos-con-candidatos'
import { entrarAlPanelCon, pedir, tokenDePanel } from './ayuda-preguntas-propias'
import { limpiarSiempre } from './base-de-datos'

const correos: string[] = []
let equipo = ''
let t: Terreno

const pagina = (vacante: number) => `/admin/vacantes/${vacante}/informe-general`

async function abrir(page: Page, vacante: number) {
  await page.goto(pagina(vacante))
  await expect(page.getByRole('heading', { level: 1, name: 'Informe general' })).toBeVisible({ timeout: 20_000 })
}

const generar = (page: Page) => page.getByRole('button', { name: 'Generar informe' }).first()
const decidir = (page: Page) => page.getByRole('region', { name: 'Para decidir' })

/** Elige una de las dos descargas del menú y devuelve su nombre y cuánto pesa. */
async function descargar(page: Page, cual: RegExp) {
  await page.getByRole('button', { name: 'Descargar PDF' }).click()
  const llega = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: cual }).click()
  const archivo = await llega
  return { nombre: archivo.suggestedFilename(), bytes: statSync(await archivo.path()).size }
}

test.describe('El informe general de la vacante', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async () => {
    test.setTimeout(180_000)
    equipo = await tokenDePanel()
    t = await sembrarElTerreno(equipo, correos)
  })

  test.beforeEach(async ({ page }) => {
    sinInformes(t.vacante, t.soloCv)
    await entrarAlPanelCon(page, equipo)
  })

  test.afterAll(async () => {
    await limpiarSiempre([() => retirarElTerreno(correos)])
  })

  test('1 · se entra desde el ranking y desde Informes, con los 5 primeros y sin usar la IA (AC-01, AC-02, AC-07)', async ({ page }) => {
    for (const desde of [`/admin/vacantes/${t.vacante}`, `/admin/vacantes/${t.vacante}/informes`]) {
      await page.goto(desde)
      await page.getByRole('link', { name: 'Informe general' }).click()
      await expect(page).toHaveURL(new RegExp(`${pagina(t.vacante)}$`))
      await expect(page.getByRole('heading', { level: 1, name: 'Informe general' })).toBeVisible()
    }
    await expect(page.getByText('Los 5 primeros de 6 calificados')).toBeVisible()
    await expect(decidir(page).getByRole('heading', { level: 2 })).toHaveText(/^Ana va en primer lugar, con .* puntos sobre Bruno$/)
    await expect(decidir(page).getByText(t.elena.nombre)).toBeVisible()
    await expect(page.getByText(t.fabio.nombre)).toHaveCount(0)
    await expect(generar(page)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Descargar PDF' })).toBeDisabled()
    expect(generaciones(t.vacante)).toBe(0)
  })

  test('2 · cambiar a una persona y volver a los 5 primeros (AC-13)', async ({ page }) => {
    await abrir(page, t.vacante)
    await page.getByRole('button', { name: 'Cambiar personas' }).click()
    const dialogo = page.getByRole('dialog', { name: 'Cambiar personas' })
    await expect(dialogo.getByRole('status')).toHaveText('5 de 5')
    await expect(dialogo.getByRole('checkbox', { name: new RegExp(t.fabio.nombre) })).toBeDisabled()
    await dialogo.getByRole('checkbox', { name: new RegExp(t.elena.nombre) }).click()
    await dialogo.getByRole('checkbox', { name: new RegExp(t.fabio.nombre) }).click()
    await dialogo.getByRole('button', { name: 'Comparar' }).click()

    await expect(page.getByText('5 personas elegidas de 6 calificados')).toBeVisible()
    await expect(decidir(page).getByText('6.º')).toBeVisible()
    // Quiénes se comparan va en la dirección: al recargar siguen siendo ellos.
    await page.reload()
    await expect(decidir(page).getByText(t.fabio.nombre)).toBeVisible()
    await expect(decidir(page).getByText(t.elena.nombre)).toHaveCount(0)

    await page.getByRole('button', { name: 'Cambiar personas' }).click()
    await dialogo.getByRole('button', { name: 'Volver a los 5 primeros' }).click()
    await dialogo.getByRole('button', { name: 'Comparar' }).click()
    await expect(page.getByText('Los 5 primeros de 6 calificados')).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`${pagina(t.vacante)}$`))
    expect(generaciones(t.vacante)).toBe(0)
  })

  test('3 · generar, recargar mientras se escribe y descargar los dos PDF (AC-08, AC-14, AC-15)', async ({ page }) => {
    await conLaIaSimulada(page, equipo, t.vacante)
    await abrir(page, t.vacante)
    await generar(page).click()
    await expect(page.getByRole('heading', { name: 'Escribiendo la comparación…' })).toBeVisible()
    await expect(page.getByText('Puedes salir de esta página. El informe se guarda al terminar.')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Escribiendo la comparación…' })).toBeVisible()

    llegaElInforme(t.vacante)
    // Sin tocar nada: la página pregunta cada pocos segundos si terminó.
    await expect(page.getByText(/^Generado el \d{2}\/\d{2}\/\d{4} a las/)).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('QAIG Ana va antes por su prueba.')).toBeVisible()
    await expect(page.getByText('Desactualizado.')).toHaveCount(0)
    for (const parte of ['Uno frente al siguiente', 'Según lo que más te importe', 'Guía de entrevista']) {
      await expect(page.getByRole('heading', { name: parte })).toBeVisible()
    }

    const comparacion = await descargar(page, /^Solo la comparación/)
    const completo = await descargar(page, /^Completo/)
    expect(comparacion.nombre).toMatch(/^Informe general.*\.pdf$/)
    expect(completo.bytes).toBeGreaterThan(comparacion.bytes)

    await page.reload()
    await expect(page.getByText('QAIG Ana va antes por su prueba.')).toBeVisible()
    expect(generaciones(t.vacante)).toBe(1)
  })

  test('4 · al cambiar una nota avisa qué cambió, y volver a generar lo pone al día (AC-11)', async ({ page }) => {
    await pedirElInforme(equipo, t.vacante, null)
    llegaElInforme(t.vacante)
    await conLaIaSimulada(page, equipo, t.vacante)
    cambiarNota(t.ana.postulacion, 'PRUEBA_PUESTO', 86)
    try {
      await abrir(page, t.vacante)
      const aviso = page.getByRole('status').filter({ hasText: 'Desactualizado.' })
      await expect(aviso).toContainText('La prueba de Ana pasó de 88 a 86.')
      await expect(aviso).toContainText('Los textos siguen siendo los de antes.')
      await aviso.getByRole('button', { name: 'Volver a generar' }).click()
      await expect(page.getByRole('heading', { name: 'Escribiendo la comparación…' })).toBeVisible()
      llegaElInforme(t.vacante)
      await expect(page.getByText(/^Generado el/)).toBeVisible({ timeout: 15_000 })
      await expect(page.getByText('Desactualizado.')).toHaveCount(0)
      expect(generaciones(t.vacante)).toBe(2)
    } finally {
      cambiarNota(t.ana.postulacion, 'PRUEBA_PUESTO', 88)
    }
  })

  test('5 · si la IA falla lo dice, las notas siguen ahí y se puede reintentar (AC-17)', async ({ page }) => {
    await conLaIaSimulada(page, equipo, t.vacante)
    await abrir(page, t.vacante)
    await generar(page).click()
    await expect(page.getByRole('heading', { name: 'Escribiendo la comparación…' })).toBeVisible()
    fallaElInforme(t.vacante)
    const fallo = page.getByRole('alert').filter({ hasText: 'No se pudo escribir la comparación.' })
    await expect(fallo).toBeVisible({ timeout: 15_000 })
    await expect(fallo).toContainText('La IA no pudo terminar.')
    await expect(page.getByRole('heading', { name: 'Lado a lado' })).toBeVisible()
    await fallo.getByRole('button', { name: 'Reintentar' }).click()
    await expect(page.getByRole('heading', { name: 'Escribiendo la comparación…' })).toBeVisible()
    llegaElInforme(t.vacante)
    await expect(page.getByText(/^Generado el/)).toBeVisible({ timeout: 15_000 })
    await expect(fallo).toHaveCount(0)
  })

  test('6 · con la IA apagada explica por qué no se puede y conserva la comparación (AC-17)', async ({ page }) => {
    test.skip(IA_REAL, 'Con la IA encendida este pedido la usaría de verdad.')
    await abrir(page, t.vacante)
    await generar(page).click()
    const fallo = page.getByRole('alert').filter({ hasText: 'No se pudo escribir la comparación.' })
    await expect(fallo).toContainText('La IA está apagada en este sistema')
    await expect(fallo.getByRole('button', { name: 'Reintentar' })).toBeEnabled()
    await expect(page.getByRole('heading', { name: 'Lado a lado' })).toBeVisible()
    expect(generaciones(t.vacante)).toBe(0)
  })

  test('7 · en una vacante que solo tiene el CV se comparan los currículums (AC-05)', async ({ page }) => {
    await abrir(page, t.soloCv)
    await expect(page.getByText('Los 2 calificados')).toBeVisible()
    await expect(page.getByText('es la única etapa')).toBeVisible()
    await expect(page.getByText('Prueba del puesto')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Cambiar personas' })).toBeDisabled()
  })

  test('8 · sin uno de los permisos no hay botón, página ni descarga (AC-18)', async ({ page }) => {
    const limitado = await tokenDePanel(equipoSin(MARCA, 'sin-respuestas', ['ver_respuestas_evaluacion']))
    for (const ruta of ['', '/pdf']) {
      expect((await pedir(`/panel/vacantes/${t.vacante}/informe-general${ruta}`, limitado)).estado).toBe(403)
    }
    await entrarAlPanelCon(page, limitado)
    await page.goto(`/admin/vacantes/${t.vacante}`)
    await expect(page.getByRole('link', { name: 'Ver informes' })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('Informe general')).toHaveCount(0)
    await page.goto(pagina(t.vacante))
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('heading', { name: 'Lado a lado' })).toHaveCount(0)
  })
})
