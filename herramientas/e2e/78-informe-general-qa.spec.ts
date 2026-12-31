/**
 * QA del informe general de la vacante (spec informe-del-grupo, V101): lo que la suite del
 * implementador (77) no recorre.
 *
 *   - una vacante con las cuatro etapas que llevan nota, y gente en cada punto del camino;
 *   - cambiar a alguien por la séptima persona y generar con ella;
 *   - 82 frente a 80, tres puntos justos y más de tres;
 *   - los dos PDF abiertos como los abre un lector: enlaces, «Inicio», números del índice,
 *     marcadores y lo que nunca puede ir;
 *   - qué cambió después de generar, en la página y en el PDF;
 *   - quién ve la pretensión, quién no llega a la vacante, un solo calificado, solo el CV y dos
 *     versiones de la prueba.
 *
 * El terreno y lo que «escribe» la IA (apagada en el preview): `ayuda-informe-general-qa.ts`.
 */

import { expect, type Page } from '@playwright/test'
import { test } from './ayuda-candidato'
import { cambiarNota, generaciones, retirarElTerreno, sembrarElTerreno, sinInformes, type Terreno } from './ayuda-informe-general'
import {
  DENTRO_DEL_ENTREGABLE,
  MARCA,
  MOTIVO_DEL_AJUSTE,
  PREGUNTAS_DE_LA_PRUEBA,
  REQUISITO,
  RIESGO,
  TEXTOS_DE_LA_MAQUETA,
  dejarEscrito,
  deOtraArea,
  leerPdf,
  mover,
  publicarElSueldo,
  quienVeLaPretension,
  retirarLaVacanteEntera,
  rindioOtraVersion,
  sembrarLaVacanteEntera,
  type Clave,
  type Pdf,
  type VacanteEntera,
} from './ayuda-informe-general-qa'
import { equipoSin } from './ayuda-pesos-con-candidatos'
import { consultar, entrarAlPanelCon, exigir, pedir, tokenDePanel, uno } from './ayuda-preguntas-propias'
import { limpiarSiempre } from './base-de-datos'

const correos: string[] = []
const correosDelCv: string[] = []
let equipo = ''
let v: VacanteEntera
let otro: Terreno

const EN_ORDEN: Clave[] = ['ana', 'bruno', 'carla', 'diego', 'elena', 'fabian', 'gabriela']
const ruta = (vacante: number, personas = '') => `/admin/vacantes/${vacante}/informe-general${personas}`
const api = (vacante: number, resto = '') => `/panel/vacantes/${vacante}/informe-general${resto}`
const decidir = (page: Page) => page.getByRole('region', { name: 'Para decidir' })
const ladoALado = (page: Page) => page.getByRole('region', { name: 'Lado a lado' })

async function abrir(page: Page, vacante: number, personas = '') {
  await page.goto(ruta(vacante, personas))
  await expect(page.getByRole('heading', { level: 1, name: 'Informe general' })).toBeVisible({ timeout: 20_000 })
}

async function bajar(page: Page, cual: 'Completo' | 'Solo la comparación'): Promise<{ nombre: string; pdf: Pdf }> {
  await page.getByRole('button', { name: 'Descargar PDF' }).click()
  const llega = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: new RegExp(`^${cual}`) }).click()
  const archivo = await llega
  return { nombre: archivo.suggestedFilename(), pdf: leerPdf(await archivo.path()) }
}

/** Cada enlace interno abre una hoja que existe, y todas menos la primera vuelven al inicio. */
function losEnlacesFuncionan(pdf: Pdf) {
  const total = pdf.hojas.length
  for (const h of pdf.hojas) {
    expect(h.texto, `hoja ${h.numero}`).toContain(`Página ${h.numero} de ${total}`)
    expect(h.enlaces.every((e) => e.hoja >= 1 && e.hoja <= total), `enlaces de la hoja ${h.numero}`).toBe(true)
    if (h.numero > 1) expect(h.enlaces, `«Inicio» de la hoja ${h.numero}`).toContainEqual({ dice: 'Inicio', hoja: 1 })
    // El número que se lee en el índice es el de la hoja que abre.
    for (const e of h.enlaces) {
      const dice = /^pág\. (\d+)$/.exec(e.dice)
      if (dice) expect(Number(dice[1])).toBe(e.hoja)
    }
  }
}

test.describe('QA · el informe general de la vacante', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async () => {
    test.setTimeout(240_000)
    equipo = await tokenDePanel()
    v = await sembrarLaVacanteEntera(equipo, correos)
    otro = await sembrarElTerreno(equipo, correosDelCv)
    publicarElSueldo(v.id)
  })

  test.beforeEach(async ({ page }) => {
    sinInformes(v.id, otro.vacante, otro.soloCv)
    await entrarAlPanelCon(page, equipo)
  })

  test.afterAll(async () => {
    await limpiarSiempre([() => retirarLaVacanteEntera(correos), () => retirarElTerreno(correosDelCv)])
  })

  test('1 · la Simulación y la Validación cuentan, y el orden es el mismo que en Informes (AC-02, AC-04)', async ({ page }) => {
    const general = await exigir<any>(api(v.id), equipo)
    const informes = await exigir<any>(`/panel/vacantes/${v.id}/informes`, equipo)
    const esperado = EN_ORDEN.map((c) => v.gente[c].postulacion)
    expect(general.candidatos.map((c: any) => c.postulacionId)).toEqual(esperado)
    expect(informes.postulantes.map((p: any) => p.postulacionId)).toEqual(esperado)
    expect(general.personas.map((p: any) => p.ponderada)).toEqual(['86,4', '84,1', '79,4', '77,1', '90,0'])

    await abrir(page, v.id)
    await expect(decidir(page).getByRole('heading', { level: 2 })).toHaveText('Ana va en primer lugar, con 2,3 puntos sobre Bruno')
    await expect(decidir(page).getByText('3 de 4 etapas')).toBeVisible()
    await expect(decidir(page).getByText('2 de 4 etapas')).toBeVisible()
    await expect(decidir(page).getByText('1 de 4 etapas')).toBeVisible()
  })

  test('2 · lo que falta dice «Aún sin nota», se avisa y nadie recibe un 0 (AC-06)', async ({ page }) => {
    await abrir(page, v.id)
    for (const aviso of ['A Carla le falta la Validación', 'A Diego le faltan 2 etapas', 'A Elena le faltan 3 etapas']) {
      await expect(decidir(page).getByText(`${aviso}; su lugar puede cambiar`)).toBeVisible()
    }
    // Carla sin Validación, Diego sin dos etapas y Elena sin tres.
    await expect(ladoALado(page).getByText('Aún sin nota')).toHaveCount(6)
    await expect(ladoALado(page).getByText(/^0([,.]0)?$/)).toHaveCount(0)
    await expect(decidir(page).getByText(RIESGO)).toBeVisible()
    await expect(ladoALado(page).getByText(new RegExp(REQUISITO))).toBeVisible()
  })

  test('3 · la séptima entra con su puesto, nunca menos de 2 ni más de 5, y sin IA hasta generar (AC-13)', async ({ page }) => {
    const trabajos = () => consultar(`select id from trabajo_ia where postulacion_id in (${EN_ORDEN.map((c) => v.gente[c].postulacion).join(',')})`).length
    const antes = trabajos()
    await abrir(page, v.id)
    await page.getByRole('button', { name: 'Cambiar personas' }).click()
    const dialogo = page.getByRole('dialog', { name: 'Cambiar personas' })
    const casilla = (c: Clave) => dialogo.getByRole('checkbox', { name: new RegExp(v.gente[c].nombre) })
    const comparar = dialogo.getByRole('button', { name: 'Comparar' })
    await expect(casilla('gabriela')).toBeDisabled()
    for (const c of ['bruno', 'carla', 'diego', 'elena'] as const) await casilla(c).click()
    await expect(dialogo.getByRole('status')).toHaveText('1 de 5')
    await expect(comparar).toBeDisabled()
    await casilla('gabriela').click()
    await comparar.click()
    await expect(page.getByText('2 personas elegidas de 7 calificados')).toBeVisible()
    await expect(decidir(page).getByText('7.º')).toBeVisible()
    expect(generaciones(v.id)).toBe(0)
    expect(trabajos()).toBe(antes)

    const elegidas = [v.gente.ana.postulacion, v.gente.gabriela.postulacion]
    for (const mal of [[elegidas[0]!], EN_ORDEN.slice(0, 6).map((c) => v.gente[c].postulacion)]) {
      expect((await pedir(api(v.id, `?personas=${mal.join(',')}`), equipo)).estado).toBe(400)
    }
    await dejarEscrito(equipo, v.id, elegidas, TEXTOS_DE_LA_MAQUETA)
    await page.reload()
    await expect(page.getByText(/^Generado el/)).toBeVisible()
    await expect(decidir(page).getByText('7.º')).toBeVisible()
    const { pdf } = await bajar(page, 'Solo la comparación')
    expect(pdf.hojas[0]!.texto).toContain('7.º')

    // El grupo de los 5 primeros sigue sin textos; al volver a este, reaparecen sin gastar.
    await abrir(page, v.id)
    await expect(page.getByRole('button', { name: 'Generar informe' }).first()).toBeVisible()
    await abrir(page, v.id, `?personas=${elegidas.join(',')}`)
    await expect(page.getByText(/^Generado el/)).toBeVisible()
    expect(generaciones(v.id)).toBe(1)
  })

  test('4 · 82 y 80 van casi empatados, igual que con tres puntos justos; con más, no (AC-12)', async ({ page }) => {
    const { ana, bruno } = v.gente
    const etapas = { PERFIL_INTEGRAL: [84, 88], PRUEBA_PUESTO: [89, 80], SIMULACION: [86, 84], VALIDACION: [88, 82] } as const
    const poner = (a: number, b: number) => Object.keys(etapas).forEach((e) => {
      cambiarNota(ana.postulacion, e, a)
      cambiarNota(bruno.postulacion, e, b)
    })
    try {
      for (const [a, b, dice] of [[82, 80, 'Casi empata con Ana, a 2 puntos'], [82, 79, 'Casi empata con Ana, a 3 puntos'],
        [82, 78, 'A 4 puntos de Ana']] as const) {
        poner(a, b)
        await abrir(page, v.id)
        await expect(decidir(page).getByText(dice)).toBeVisible()
      }
      poner(82, 80)
      await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
      await page.reload()
      await expect(page.getByRole('region', { name: 'Uno frente al siguiente' }).getByText('Casi empatados · 2 puntos')).toBeVisible()
    } finally {
      for (const [e, [a, b]] of Object.entries(etapas)) {
        cambiarNota(ana.postulacion, e, a)
        cambiarNota(bruno.postulacion, e, b)
      }
    }
  })

  test('5 · el PDF completo: la comparación, un capítulo por persona y todos sus enlaces (AC-14, AC-16, AC-20)', async ({ page }) => {
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    await abrir(page, v.id)
    const { nombre, pdf } = await bajar(page, 'Completo')
    expect(nombre).toMatch(new RegExp(`^Informe general - ${v.titulo} - \\d{4}-\\d{2}-\\d{2}\\.pdf$`))
    losEnlacesFuncionan(pdf)

    const portada = pdf.hojas[0]!
    expect(portada.texto).toContain('Este informe compara y explica. La decisión la toma una persona')
    const secciones = ['Lado a lado', 'Criterio por criterio', 'Uno frente al siguiente', 'Según lo que más te importe',
      'La misma pregunta, distintas respuestas', 'Qué preguntar a cada persona']
    const hojaDe = (dice: string) => pdf.marcadores.find((m) => m.dice === dice)?.hoja ?? 0
    for (const s of secciones) expect(pdf.hojas[hojaDe(s) - 1]?.texto, s).toContain(s)

    // Los capítulos, detrás de la comparación y en el mismo orden; cada etapa abre su hoja.
    const capitulos = EN_ORDEN.slice(0, 5).map((c, i) => ({ nombre: v.gente[c].nombre, hoja: hojaDe(`${i + 1}.º ${v.gente[c].nombre}`) }))
    expect(capitulos.map((c) => c.hoja)).toEqual([...capitulos.map((c) => c.hoja)].sort((a, b) => a - b))
    expect(capitulos[0]!.hoja).toBeGreaterThan(hojaDe('Qué preguntar a cada persona'))
    for (const c of capitulos) {
      expect(pdf.hojas[c.hoja - 1]!.texto).toContain(c.nombre)
      expect(portada.enlaces).toContainEqual({ dice: `pág. ${c.hoja}`, hoja: c.hoja })
    }
    // En la tabla, el nombre abre su resumen y la nota, su informe.
    const tabla = pdf.hojas[hojaDe('Lado a lado') - 1]!
    const deAna = pdf.marcadores.slice(pdf.marcadores.findIndex((m) => m.dice.startsWith('1.º')))
    expect(tabla.enlaces).toContainEqual({ dice: '89', hoja: deAna.find((m) => m.dice === 'Prueba del puesto')!.hoja })
    expect(tabla.enlaces.some((e) => e.dice.includes('Ana') && e.hoja === capitulos[0]!.hoja)).toBe(true)
    const suResumen = pdf.hojas[capitulos[0]!.hoja - 1]!
    expect(suResumen.enlaces.map((e) => e.dice)).toEqual(expect.arrayContaining(
      ['Resumen', 'CV', 'Perfil Integral', 'Prueba del puesto', 'Simulación', 'Validación']))

    const todo = pdf.hojas.map((h) => h.texto).join(' ')
    for (const p of PREGUNTAS_DE_LA_PRUEBA) expect(todo).toContain(p)
    expect(todo).toContain(MOTIVO_DEL_AJUSTE)
    loProhibidoNoEsta(todo)
  })

  test('6 · «Solo la comparación» trae la parte 1 y no lleva a personas que no están ahí (AC-15, AC-16, AC-20)', async ({ page }) => {
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    await abrir(page, v.id)
    const { pdf } = await bajar(page, 'Solo la comparación')
    losEnlacesFuncionan(pdf)
    expect(pdf.marcadores.some((m) => /^\d\.º/.test(m.dice))).toBe(false)
    expect(pdf.hojas.flatMap((h) => h.enlaces).some((e) => /Torres|Salas|^(Ana|Bruno|Carla|Diego|Elena)$/.test(e.dice))).toBe(false)
    const todo = pdf.hojas.map((h) => h.texto).join(' ')
    expect(todo).not.toContain('INFORME DEL CURRÍCULUM')
    loProhibidoNoEsta(todo)
  })

  function loProhibidoNoEsta(todo: string) {
    expect(todo).not.toMatch(/4[ .,]?175|[Pp]retensi/)
    expect(todo).not.toContain('…')
    expect(todo).not.toContain(DENTRO_DEL_ENTREGABLE)
    for (const c of EN_ORDEN) {
      const digitos = v.gente[c].celular.escrito.replace(/\D/g, '')
      expect(todo.replace(/\s/g, '')).not.toContain(digitos)
      expect(todo).not.toContain(v.gente[c].correo)
    }
  }

  test('7 · si cambia una nota o alguien deja de continuar lo dicen la página y el PDF, y el texto no cambia (AC-11)', async ({ page }) => {
    const { ana, diego } = v.gente
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    const textos = async () => JSON.stringify((await exigir<any>(api(v.id), equipo)).textos)
    const antes = await textos()
    const aviso = page.getByRole('status').filter({ hasText: 'Desactualizado.' })
    try {
      cambiarNota(ana.postulacion, 'PRUEBA_PUESTO', 79)
      await abrir(page, v.id)
      await expect(aviso).toContainText('La prueba de Ana pasó de 89 a 79.')
      await expect(aviso).toContainText('Ahora Bruno va antes que Ana.')
      await expect(decidir(page).getByRole('heading', { level: 2 })).toHaveText(/^Ana va en primer lugar/)
      const { pdf } = await bajar(page, 'Solo la comparación')
      expect(pdf.hojas[0]!.texto).toContain('La prueba de Ana pasó de 89 a 79.')
      expect(await textos()).toBe(antes)

      // De vuelta a la nota de antes, el informe vuelve a estar al día sin gastar.
      cambiarNota(ana.postulacion, 'PRUEBA_PUESTO', 89)
      await page.reload()
      await expect(page.getByText(/^Generado el/)).toBeVisible()
      await expect(aviso).toHaveCount(0)

      mover(diego.postulacion, 'NO_CONTINUA')
      await page.reload()
      await expect(aviso).toContainText('Diego')
      await expect(decidir(page).getByText(diego.nombre)).toBeVisible()
      expect(await textos()).toBe(antes)
      expect(generaciones(v.id)).toBe(1)
      // Y para un informe nuevo ya no cuenta: sube el siguiente.
      sinInformes(v.id)
      await page.reload()
      await expect(page.getByText('Los 5 primeros de 6 calificados')).toBeVisible()
      await expect(decidir(page).getByText(diego.nombre)).toHaveCount(0)
    } finally {
      cambiarNota(ana.postulacion, 'PRUEBA_PUESTO', 89)
      mover(diego.postulacion, 'PRUEBA_POR_CONFIRMAR')
    }
  })

  test('8 · la pretensión sale solo a quien puede verla, y a nadie en el PDF (paso 25, AC-16)', async ({ page }) => {
    await dejarEscrito(equipo, v.id, null, TEXTOS_DE_LA_MAQUETA)
    const puede = await tokenDePanel(quienVeLaPretension())
    const noPuede = await tokenDePanel(equipoSin(MARCA, 'sin-pretension', ['ver_pretension']))
    expect(JSON.stringify(await exigir(api(v.id), noPuede))).not.toMatch(/4[ .,]?175/)

    await entrarAlPanelCon(page, puede)
    await abrir(page, v.id)
    await expect(ladoALado(page).getByText('S/ 4 175')).toHaveCount(5)
    for (const cual of ['Completo', 'Solo la comparación'] as const) {
      const { pdf } = await bajar(page, cual)
      expect(pdf.hojas.map((h) => h.texto).join(' ')).not.toMatch(/4[ .,]?175|[Pp]retensi/)
    }
    await entrarAlPanelCon(page, noPuede)
    await abrir(page, v.id)
    await expect(ladoALado(page).getByText('Nota ponderada')).toBeVisible()
    await expect(ladoALado(page).getByText('Pretensión')).toHaveCount(0)
  })

  test('9 · cada uno de los cuatro permisos hace falta, y fuera de su alcance da 404 (AC-18)', async () => {
    const pedidos = async (token: string) => [
      (await pedir(api(v.id), token)).estado,
      (await pedir(api(v.id, '/pdf'), token)).estado,
      (await pedir(api(v.id), token, 'POST', { personas: null })).estado,
    ]
    for (const permiso of ['ver_embudo', 'ver_perfil_integral', 'ver_respuestas_evaluacion', 'abrir_ficha_candidato']) {
      const sin = await tokenDePanel(equipoSin(MARCA, `sin-${permiso.replaceAll('_', '-')}`, [permiso]))
      expect(await pedidos(sin), permiso).toEqual([403, 403, 403])
    }
    expect(await pedidos(await tokenDePanel(deOtraArea()))).toEqual([404, 404, 404])
    expect(await pedidos('')).toEqual([401, 401, 401])
  })

  test('10 · solo con el CV, la página y el PDF no nombran la evaluación ni la prueba (AC-05)', async ({ page }) => {
    await dejarEscrito(equipo, otro.soloCv, null, { ...TEXTOS_DE_LA_MAQUETA, porQueVaPrimero: 'QAIG Va antes por lo que demuestra su currículum.' })
    await abrir(page, otro.soloCv)
    await expect(page.getByText(/^Generado el/)).toBeVisible()
    const { pdf } = await bajar(page, 'Completo')
    losEnlacesFuncionan(pdf)
    expect(pdf.marcadores.map((m) => m.dice)).not.toEqual(expect.arrayContaining(['Prueba del puesto']))
    for (const h of pdf.hojas) {
      for (const e of h.enlaces) expect(e.dice).not.toMatch(/^(Prueba|Simulación|Validación)/)
    }
    const portada = pdf.hojas[0]!.texto
    expect(portada).not.toMatch(/Prueba|Simulación|Validación|Aún sin nota/)
  })

  test('11 · con un solo calificado el botón está apagado y dice por qué, en los dos sitios (paso 1)', async ({ page }) => {
    const segunda = Number(uno(`select max(id) as id from postulacion where vacante_id = ${otro.soloCv}`).id)
    mover(segunda, 'NO_CONTINUA')
    try {
      for (const desde of ['', '/informes']) {
        await page.goto(`/admin/vacantes/${otro.soloCv}${desde}`)
        await expect(page.getByRole('button', { name: 'Informe general' })).toBeDisabled({ timeout: 20_000 })
        await expect(page.getByText('Hacen falta al menos dos postulantes calificados')).toBeVisible()
      }
    } finally {
      mover(segunda, 'PERFIL_POR_CONFIRMAR')
    }
  })

  test('12 · «Informe general» está en todas las pestañas del ranking (AC-01)', async ({ page }) => {
    await page.goto(`/admin/vacantes/${v.id}`)
    for (const pestana of ['Perfil integral', 'Prueba del puesto', 'Simulación', 'Validación', 'Decisión']) {
      await page.getByRole('main').getByRole('tab', { name: pestana }).or(page.getByRole('main').getByRole('button', { name: pestana, exact: true })).first().click()
      await expect(page.getByRole('link', { name: 'Informe general' }), pestana).toBeVisible()
    }
  })

  test('13 · dos versiones de la prueba no se mezclan y se dice cuál es cada una (paso 8)', async ({ page }) => {
    rindioOtraVersion(v.gente.bruno.postulacion)
    const { criterios } = await exigir<any>(api(v.id), equipo)
    const deLaPrueba = criterios.filter((c: any) => c.etapa === 'PRUEBA_PUESTO')
    expect(deLaPrueba).toHaveLength(8)
    for (const c of deLaPrueba) {
      const conNota = c.notas.map((n: unknown, i: number) => (n ? i : -1)).filter((i: number) => i >= 0)
      expect(conNota).toEqual(c.version === 'Versión 2' ? [1] : [0, 2, 3])
    }
    await abrir(page, v.id)
    const seccion = page.getByRole('region', { name: 'Criterio por criterio' })
    await seccion.getByRole('radio', { name: 'Prueba' }).click()
    await expect(seccion.getByText('Versión 1').first()).toBeVisible()
    await expect(seccion.getByText('Versión 2').first()).toBeVisible()
  })
})
