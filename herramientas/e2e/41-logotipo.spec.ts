import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, type Locator, type Page } from '@playwright/test'

import { entrarAlPanel, idDeVacante, VACANTES } from './ayuda'
import { test } from './ayuda-candidato'

/**
 * El logotipo nuevo de EX (spec `cambiar-el-logo.md`): la «E» maciza y la «X»
 * hueca cruzada por la hormiga, pintado por `Marca` como máscara sobre
 * `currentColor`.
 *
 * Solo lee: un visitante sin sesión y un miembro del equipo por el `dev-login`.
 * No escribe nada en la base.
 *
 * Lo que aquí no se mide —la nitidez a 2× y 3× y si la hormiga se reconoce a
 * 34 px— es de mirar, y lo mira QA con `herramientas/capturar-logo.mjs`. A 320,
 * 360 y 375 px, la cabecera se comprueba en `07-movil.spec.ts`.
 */

const TINTA = 'rgb(17, 19, 18)'
const NEGRO = 'rgb(0, 0, 0)'
const AZUL_DESPEGUE = 'rgb(5, 24, 127)'
const BLANCO = 'rgb(255, 255, 255)'

const cabecera = (page: Page) => page.getByRole('banner')
const pie = (page: Page) => page.getByRole('contentinfo')
/** El dibujo en sí. Por clase y no por rol: en los estados vacíos va dentro de un `aria-hidden`. */
const dibujo = (dentro: Locator) => dentro.locator('.marca')

async function comprobarColorDeCabecera(page: Page, enlace: Locator) {
  const logo = dibujo(enlace)
  await page.mouse.move(0, 0)
  await enlace.focus()
  await expect(logo).toHaveCSS('background-color', NEGRO)
  await logo.hover()
  await expect(logo).toHaveCSS('background-color', AZUL_DESPEGUE)
  await expect(enlace).toHaveCSS('opacity', '1')
  await page.mouse.move(0, 0)
  await expect(logo).toHaveCSS('background-color', NEGRO)
}

async function medir(marca: Locator) {
  await expect(marca).toBeVisible()
  return marca.evaluate((el) => {
    const estilo = getComputedStyle(el)
    const caja = el.getBoundingClientRect()
    return {
      alto: caja.height,
      ancho: caja.width,
      color: estilo.color,
      fondo: estilo.backgroundColor,
      mascara: estilo.getPropertyValue('mask-image') || estilo.getPropertyValue('-webkit-mask-image'),
    }
  })
}

/** El color que resuelve una variable de `mundo.css`, sin copiarlo aquí. */
const colorDeLaVariable = (page: Page, variable: string) =>
  page.evaluate((nombre) => {
    const sonda = document.createElement('span')
    sonda.style.color = `var(${nombre})`
    document.body.append(sonda)
    const color = getComputedStyle(sonda).color
    sonda.remove()
    return color
  }, variable)

/** El alto que la cabecera tenía antes del logotipo nuevo: el token medido en el navegador. */
const altoDeLaCabeceraMedido = (page: Page) =>
  page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--alto-cabecera')),
  )

const hayScrollHorizontal = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)

test.describe('El logotipo nuevo en el portal', () => {
  // AC-01, AC-05
  test('el logo de 34 px vuelve a Inicio y solo se vuelve azul con el cursor encima', async ({ page }) => {
    await page.goto('/')
    const enlace = cabecera(page).getByRole('link', { name: 'EX, inicio' })
    await expect(enlace).toBeVisible()
    await expect(enlace).toHaveAttribute('href', '/')

    const marca = await medir(dibujo(enlace))
    expect(marca.alto).toBeCloseTo(34, 0)
    // El ancho sale de la proporción del archivo, 808 × 714.
    expect(marca.ancho).toBeCloseTo(34 * (808 / 714), 1)
    await comprobarColorDeCabecera(page, enlace)
    expect(marca.mascara).toContain('logotipo')

    // La palabra con la hormiga vista desde arriba ya no existe en ningún sitio.
    await expect(page.locator('.marca-letras, .marca-hormiga')).toHaveCount(0)
    await expect(page.locator('.marca svg')).toHaveCount(0)
  })

  // AC-03
  test('en el pie oscuro de la portada y de vacantes la marca es blanca y mide 56 px', async ({ page }) => {
    await page.goto('/')
    const dePortada = await medir(dibujo(pie(page).getByRole('link', { name: 'EX, inicio' })))
    expect(Math.abs(dePortada.alto - 56), `alto ${dePortada.alto}`).toBeLessThanOrEqual(1)
    expect(dePortada.fondo).toBe(BLANCO)

    await page.goto('/vacantes')
    const deVacantes = await medir(dibujo(pie(page).getByRole('link', { name: 'EX, inicio' })))
    expect(Math.abs(deVacantes.alto - 56), `alto ${deVacantes.alto}`).toBeLessThanOrEqual(1)
    expect(deVacantes.fondo).toBe(BLANCO)
  })

  // AC-04
  test('en «Acceso necesario» sale en gris `--regla2` a 36 px, como marca de agua', async ({ page }) => {
    await page.goto('/procesos')
    await expect(page.getByRole('heading', { name: 'Ingresa para ver tu proceso.' })).toBeVisible()
    const marca = await medir(dibujo(page.getByRole('main')))
    const gris = await colorDeLaVariable(page, '--regla2')
    expect(Math.abs(marca.alto - 36), `alto ${marca.alto}`).toBeLessThanOrEqual(1)
    expect(marca.fondo, 'el gris prueba que se pinta con currentColor').toBe(gris)
    expect(marca.fondo).not.toBe(TINTA)
    // El envoltorio va con `aria-hidden`: la marca de agua no se anuncia.
    await expect(page.getByRole('main').getByRole('img', { name: 'EX' })).toHaveCount(0)
  })

  // AC-06
  test('el enlace del correo que falla conserva el logo en la cabecera sin repetirlo en el mensaje', async ({ page }) => {
    await page.goto('/acceso')
    await expect(page.getByRole('heading', { name: 'No pudimos abrir tu enlace', exact: true })).toBeVisible()
    const enlace = cabecera(page).getByRole('link', { name: 'EX, inicio' })
    const marca = await medir(dibujo(enlace))
    expect(marca.alto).toBeCloseTo(34, 0)
    expect(marca.fondo).toBe(NEGRO)
    await expect(dibujo(page.getByRole('main'))).toHaveCount(0)
  })

  // AC-06
  test('la invitación al panel lo enseña a 28 px y lo anuncia como «EX»', async ({ page }) => {
    await page.goto('/admin/invitacion?token=solo-para-mirar-el-logotipo')
    await expect(page.getByRole('heading', { name: 'Crea tu acceso al panel.' })).toBeVisible()
    const imagen = page.getByRole('img', { name: 'EX', exact: true })
    await expect(imagen).toHaveCount(1)
    const marca = await medir(imagen)
    expect(Math.abs(marca.alto - 28), `alto ${marca.alto}`).toBeLessThanOrEqual(1)
    expect(marca.fondo).toBe(TINTA)
  })

  // AC-07
  test('la pestaña lleva la hormiga blanca sobre azul Despegue y la consola queda limpia', async ({ page }) => {
    const pedidas: string[] = []
    const errores: string[] = []
    page.on('request', (r) => pedidas.push(new URL(r.url()).pathname))
    page.on('console', (m) => {
      if (m.type() === 'error') errores.push(m.text().slice(0, 200))
    })

    await page.goto('/')
    await expect(cabecera(page).getByRole('link', { name: 'EX, inicio' })).toBeVisible()
    await page.waitForLoadState('load')

    const icono = page.locator('link[rel="icon"]')
    await expect(icono).toHaveCount(1)
    await expect(icono).toHaveAttribute('href', /^\/favicon\.svg(\?.*)?$/)
    await expect(icono).toHaveAttribute('type', 'image/svg+xml')

    const favicon = await page.request.get((await icono.getAttribute('href'))!)
    expect(favicon.status()).toBe(200)
    expect(favicon.headers()['content-type']).toContain('image/svg+xml')
    const svg = await favicon.text()
    expect(svg).toMatch(/<rect\b[^>]*fill="#05187f"/)
    expect(svg).toMatch(/<svg\b[^>]*fill="#ffffff"/)
    expect(svg).toContain('stroke="#ffffff"')

    expect(pedidas.filter((ruta) => ruta.endsWith('/hormiga.svg'))).toEqual([])
    expect(existsSync(resolve(process.cwd(), 'public/hormiga.svg')), 'el SVG viejo sigue en public/').toBe(false)
    expect(errores, `Errores en la consola:\n${errores.join('\n')}`).toEqual([])
  })

  // AC-08, en escritorio. A 360 y 375, en `07-movil.spec.ts`.
  test('a 1280 px la cabecera no crece, los destinos siguen al centro y no hay scroll horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    const barra = cabecera(page)
    await expect(barra.getByRole('link', { name: 'EX, inicio' })).toBeVisible()

    const alto = (await barra.boundingBox())!.height
    expect(Math.abs(alto - (await altoDeLaCabeceraMedido(page))), `la cabecera mide ${alto}`).toBeLessThanOrEqual(0.5)

    // La columna central sigue en el eje de la barra: la marca no la empuja.
    const pildora = (await barra.locator(':scope > div').first().boundingBox())!
    const destinos = (await barra.getByRole('navigation').boundingBox())!
    const eje = pildora.x + pildora.width / 2
    expect(Math.abs(destinos.x + destinos.width / 2 - eje)).toBeLessThanOrEqual(1)

    expect(await hayScrollHorizontal(page)).toBe(false)
  })

  // AC-10
  test('con colores forzados sigue visible, en el color de texto del sistema', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto('/')
    const marca = dibujo(cabecera(page).getByRole('link', { name: 'EX, inicio' }))
    const { fondo, ajuste, textoDelSistema } = await marca.evaluate((el) => {
      const sonda = document.createElement('span')
      sonda.style.color = 'CanvasText'
      document.body.append(sonda)
      const texto = getComputedStyle(sonda).color
      sonda.remove()
      const estilo = getComputedStyle(el)
      return { fondo: estilo.backgroundColor, ajuste: estilo.getPropertyValue('forced-color-adjust'), textoDelSistema: texto }
    })
    expect(ajuste).toBe('none')
    expect(fondo).toBe(textoDelSistema)
    expect(fondo).not.toBe('rgba(0, 0, 0, 0)')
    const caja = (await marca.boundingBox())!
    expect(caja.height).toBeCloseTo(34, 0)
  })

  // Punto 8 de la spec: si el PNG no llega, el hueco se queda y el enlace conserva su nombre.
  test('si el PNG no carga, la caja guarda su sitio y el enlace su nombre', async ({ page }) => {
    // ⚠️ Solo se corta la IMAGEN. Con el servidor de Vite el `import` del PNG
    // también es una petición —`logotipo.png?import`, un módulo JS— y cortarla
    // tumba la aplicación entera: eso probaría otra cosa, no el punto 8.
    const cortadas: string[] = []
    await page.route(/logotipo[^/]*\.png/, (ruta) => {
      if (ruta.request().resourceType() === 'script') return ruta.continue()
      cortadas.push(ruta.request().url())
      return ruta.abort('internetdisconnected')
    })
    const errores: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') errores.push(m.text().slice(0, 200))
    })

    await page.goto('/')
    const enlace = cabecera(page).getByRole('link', { name: 'EX, inicio' })
    await expect(enlace).toBeVisible()
    await expect.poll(() => cortadas.length, 'la imagen del logotipo debe haberse pedido y cortado').toBeGreaterThan(0)
    const caja = (await dibujo(enlace).boundingBox())!
    expect(caja.height).toBeCloseTo(34, 0)
    expect(caja.width).toBeCloseTo(34 * (808 / 714), 1)
    expect((await cabecera(page).boundingBox())!.height, 'la cabecera no cambia de alto').toBeCloseTo(await altoDeLaCabeceraMedido(page), 0)
    // Nada de imagen rota del navegador: el logotipo no es un `<img>`.
    await expect(enlace.locator('img')).toHaveCount(0)
    // La única línea admitida es la que escribe el propio Chrome por la petición
    // cortada («Failed to load resource»); ningún error de la aplicación.
    const propios = errores.filter((texto) => !texto.startsWith('Failed to load resource'))
    expect(propios, `Errores en la consola:\n${propios.join('\n')}`).toEqual([])
  })
})

test.describe('El logotipo nuevo en el panel', () => {
  // AC-02
  test('la cabecera lleva el logotipo de 34 px y «Panel del equipo», y lleva a Vacantes', async ({ page }) => {
    await entrarAlPanel(page)
    // Cualquier pantalla del panel que no sea Vacantes, para que el clic de abajo
    // lleve a algún sitio. Era `/admin/pruebas`, que se retiró y ahora redirige.
    await page.goto('/admin/archivadas')
    const enlace = cabecera(page).getByRole('link', { name: 'Panel del equipo, inicio' })
    await expect(enlace).toBeVisible()
    await expect(enlace).toContainText('Panel del equipo')
    await expect(enlace).toHaveAttribute('href', '/admin')

    const marca = await medir(dibujo(enlace))
    expect(marca.alto).toBeCloseTo(34, 0)
    await expect(cabecera(page)).toHaveCSS('height', '58px')
    await comprobarColorDeCabecera(page, enlace)

    await enlace.click()
    await expect(page).toHaveURL(/\/admin\/?$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Vacantes.' })).toBeVisible()
  })

  // AC-04, la lista vacía (`Vacio`). Solo lee: la vacante sembrada «Desarrollador
  // web» no trae cuestionario técnico y ninguna otra prueba se lo escribe (16 y
  // 32 crean su propia vacante).
  test('en una lista vacía —el cuestionario técnico sin preguntas— sale en gris `--regla2` a 36 px', async ({ page }) => {
    await entrarAlPanel(page)
    await page.goto(`/admin/vacantes/${await idDeVacante(VACANTES.LLENA)}/prueba-tecnica`)
    const titulo = page.getByText('Todavía no hay cuestionario', { exact: true })
    await expect(titulo).toBeVisible({ timeout: 20_000 })
    const vacio = titulo.locator('..')
    const marca = await medir(dibujo(vacio))
    const gris = await colorDeLaVariable(page, '--regla2')
    expect(Math.abs(marca.alto - 36), `alto ${marca.alto}`).toBeLessThanOrEqual(1)
    expect(marca.fondo, 'el gris prueba que se pinta con currentColor').toBe(gris)
    expect(marca.fondo).not.toBe(TINTA)
    // El envoltorio va con `aria-hidden`: la marca de agua no se anuncia.
    await expect(vacio.getByRole('img', { name: 'EX' })).toHaveCount(0)
  })
})
