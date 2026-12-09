import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Los ajustes de avisos desde la campana (25/11/2026).
 *
 * Hasta ese día se abrían con el botón «Notificaciones» de «Mis procesos», que decía debajo
 * en qué estaba WhatsApp («WhatsApp activo», «Esperando tu mensaje»…). Ese botón, su línea y
 * el mensaje flotante se quitaron: la ventana se abre con la tuerca de la cabecera de la
 * campana, que lleva un puntito verde (nunca texto) cuando WhatsApp se puede activar. Lo que
 * antes se leía en la línea se comprueba ahora en la ventana: el interruptor, su nota y el
 * puntito.
 *
 * Desde el 09/12/2026 (spec whatsapp-con-un-interruptor) se enciende siempre con un clic: ya no
 * hay «esperando su mensaje» ni «no llegó». Encendido se lee en el recuadro «Te llegan al…» y en
 * «¿Tienes dudas?», que solo sale entonces.
 */

export const campana = (page: Page): Locator => page.getByRole('button', { name: /^Avisos/ })
export const panelDeAvisos = (page: Page): Locator => page.getByRole('dialog', { name: 'Tus avisos' })
export const tuerca = (page: Page): Locator => panelDeAvisos(page).getByRole('button', { name: 'Ajustes de avisos' })
/**
 * El puntito verde de la tuerca. Por CSS y no por rol: con la ventana abierta encima, el
 * panel de debajo queda fuera del árbol de accesibilidad, pero el puntito sigue pintado.
 */
export const puntito = (page: Page): Locator => page.locator('button[aria-label="Ajustes de avisos"] [data-puntito]')
export const ventanaDeAjustes = (page: Page): Locator => page.getByRole('dialog', { name: 'Ajustes de avisos' })
export const interruptorDeWhatsapp = (page: Page): Locator =>
  ventanaDeAjustes(page).getByRole('switch', { name: 'Notificaciones por WhatsApp' })

/** Abre la campana (si no lo está) y comprueba la tuerca. Devuelve el panel. */
export async function abrirLaCampana(page: Page): Promise<Locator> {
  if (!(await panelDeAvisos(page).isVisible())) await campana(page).click()
  await expect(tuerca(page)).toBeVisible()
  return panelDeAvisos(page)
}

/** La campana y su tuerca: abre «Ajustes de avisos» y espera a que pinte sus canales. */
export async function abrirLosAjustes(page: Page): Promise<Locator> {
  await abrirLaCampana(page)
  await tuerca(page).click()
  const ventana = ventanaDeAjustes(page)
  await expect(ventana.getByRole('switch', { name: 'Notificaciones por correo' })).toBeVisible()
  return ventana
}

/** Cierra la ventana con su ×: la campana sigue abierta debajo. */
export async function cerrarLosAjustes(page: Page): Promise<void> {
  await ventanaDeAjustes(page).getByRole('button', { name: 'Cerrar' }).click()
  await expect(ventanaDeAjustes(page)).toBeHidden()
}

export type EstadoDeWhatsapp = 'activo' | 'apagado' | 'apagado por BAJA' | 'sin número' | 'sin WhatsApp'

/** «¿Tienes dudas?»: su bloque aparte, bajo los canales. */
export const tienesDudas = (page: Page): Locator =>
  ventanaDeAjustes(page).getByRole('region', { name: '¿Tienes dudas?' })

/**
 * Lo que decía la línea del botón retirado, leído en la ventana ya abierta: el interruptor,
 * su nota y el puntito de la tuerca (solo cuando se puede activar).
 */
export async function whatsappEsta(page: Page, estado: EstadoDeWhatsapp): Promise<void> {
  const ventana = ventanaDeAjustes(page)
  const interruptor = interruptorDeWhatsapp(page)
  switch (estado) {
    case 'activo':
      await expect(interruptor).toHaveAttribute('aria-checked', 'true')
      await expect(interruptor).toBeEnabled()
      await expect(ventana.getByText(/^Te llegan al \+/)).toBeVisible()
      await expect(ventana.getByRole('link', { name: 'Cambiar número' })).toBeVisible()
      await expect(tienesDudas(page).getByRole('link', { name: /Abrir chat/ })).toBeVisible()
      await expect(puntito(page)).toHaveCount(0)
      return
    case 'apagado':
      await expect(interruptor).toHaveAttribute('aria-checked', 'false')
      await expect(ventana.getByText(/escribiendo BAJA/)).toHaveCount(0)
      await expect(tienesDudas(page)).toHaveCount(0)
      await expect(puntito(page)).toHaveCount(1)
      return
    case 'apagado por BAJA':
      await expect(interruptor).toHaveAttribute('aria-checked', 'false')
      await expect(ventana.getByText(/^Lo apagaste escribiendo BAJA/)).toBeVisible()
      await expect(tienesDudas(page)).toHaveCount(0)
      await expect(puntito(page)).toHaveCount(1)
      return
    case 'sin número':
      await expect(interruptor).toHaveCount(0)
      await expect(ventana.getByText('Sin número', { exact: true })).toBeVisible()
      await expect(ventana.getByLabel('Agrega tu celular para recibir avisos por WhatsApp.')).toBeVisible()
      await expect(tienesDudas(page)).toHaveCount(0)
      await expect(puntito(page)).toHaveCount(1)
      return
    case 'sin WhatsApp':
      await expect(interruptor).toHaveCount(0)
      await expect(tienesDudas(page)).toHaveCount(0)
      await expect(ventana.getByRole('switch', { name: 'Notificaciones por correo' })).toBeVisible()
      await expect(ventana.getByRole('switch', { name: 'Notificaciones en el portal' })).toBeVisible()
      await expect(puntito(page)).toHaveCount(0)
      return
  }
}
