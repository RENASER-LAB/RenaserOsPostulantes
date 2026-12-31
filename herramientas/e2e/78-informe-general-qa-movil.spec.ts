/**
 * QA del informe general en el teléfono (spec informe-del-grupo, AC-19): se compara a dos personas,
 * una junto a otra, y en ningún estado la página se desplaza a lo ancho ni se corta un texto.
 */

import { expect, type Page } from '@playwright/test'
import { test } from './ayuda-candidato'
import { cambiarNota, fallaElInforme, pedirElInforme, sinInformes } from './ayuda-informe-general'
import {
  TEXTOS_DE_LA_MAQUETA,
  dejarEscrito,
  retirarLaVacanteEntera,
  sembrarLaVacanteEntera,
  type VacanteEntera,
} from './ayuda-informe-general-qa'
import { entrarAlPanelCon, tokenDePanel } from './ayuda-preguntas-propias'
import { limpiarSiempre } from './base-de-datos'

const MARCA_MOVIL = 'QA-IG-103'
const correos: string[] = []
let equipo = ''
let v: VacanteEntera

async function nadaSeSale(page: Page, estado: string) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(sobra, `ancho de más con el informe ${estado}`).toBeLessThanOrEqual(0)
  const cortados = await page.evaluate(() => [...document.querySelectorAll('main *')]
    .filter((e) => getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1)
    .map((e) => e.textContent))
  expect(cortados, `textos cortados con el informe ${estado}`).toEqual([])
}

async function abrir(page: Page) {
  await page.goto(`/admin/vacantes/${v.id}/informe-general`)
  await expect(page.getByRole('heading', { name: 'Lado a lado' })).toBeVisible({ timeout: 20_000 })
}

test.describe('QA · el informe general en el teléfono', () => {
  test.describe.configure({ mode: 'serial' })
  test.use({ viewport: { width: 390, height: 844 } })

  test.beforeAll(async () => {
    test.setTimeout(180_000)
    equipo = await tokenDePanel()
    v = await sembrarLaVacanteEntera(equipo, correos, MARCA_MOVIL)
  })

  test.beforeEach(async ({ page }) => {
    sinInformes(v.id)
    await entrarAlPanelCon(page, equipo)
  })

  test.afterAll(async () => {
    await limpiarSiempre([() => retirarLaVacanteEntera(correos, MARCA_MOVIL)])
  })

  test('1 · se elige a dos personas y la tabla enseña solo a esas dos', async ({ page }) => {
    await abrir(page)
    const tabla = page.getByRole('region', { name: 'Lado a lado' })
    await expect(tabla.getByRole('columnheader').filter({ hasText: /Ana|Bruno/ })).toHaveCount(2)
    await expect(tabla.getByRole('columnheader').filter({ hasText: /Carla|Diego|Elena/ })).toHaveCount(0)
    await page.getByRole('combobox').nth(1).selectOption({ index: 3 })
    await expect(tabla.getByRole('columnheader').filter({ hasText: 'Diego' })).toBeVisible()
    await expect(tabla.getByRole('columnheader').filter({ hasText: 'Bruno' })).toHaveCount(0)
    await expect(tabla.getByText('Aún sin nota')).toHaveCount(2)
    await nadaSeSale(page, 'sin generar')
  })

  test('2 · escribiendo, con fallo, generado y desactualizado, nada se sale de la pantalla', async ({ page }) => {
    await pedirElInforme(equipo, v.id, null)
    await abrir(page)
    await expect(page.getByRole('heading', { name: 'Escribiendo la comparación…' })).toBeVisible()
    await nadaSeSale(page, 'escribiéndose')

    fallaElInforme(v.id)
    await abrir(page)
    await expect(page.getByRole('alert').getByRole('button', { name: 'Reintentar' })).toBeVisible()
    await nadaSeSale(page, 'con fallo')

    sinInformes(v.id)
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    await abrir(page)
    await expect(page.getByRole('heading', { name: 'Guía de entrevista' })).toBeVisible()
    await nadaSeSale(page, 'generado')

    cambiarNota(v.gente.ana.postulacion, 'PRUEBA_PUESTO', 79)
    try {
      await abrir(page)
      await expect(page.getByText('Desactualizado.')).toBeVisible()
      await nadaSeSale(page, 'desactualizado')
      await page.getByRole('button', { name: 'Cambiar personas' }).click()
      await expect(page.getByRole('dialog').getByRole('button', { name: 'Comparar' })).toBeInViewport()
      await nadaSeSale(page, 'con el diálogo abierto')
    } finally {
      cambiarNota(v.gente.ana.postulacion, 'PRUEBA_PUESTO', 89)
    }
  })
})
