/**
 * La portada no promete cinco etapas (V95, Flujo 4b): cada vacante arma su recorrido.
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { Vacantes } from './Vacantes'

vi.mock('@/api/portal', () => ({ listarVacantes: () => Promise.resolve([]) }))
vi.mock('./FondoDeLaPortada', () => ({ FondoDeLaPortada: () => null }))

// jsdom no trae `matchMedia`, que la portada mira para el movimiento reducido.
window.matchMedia = ((consulta: string) => ({
  matches: false,
  media: consulta,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
})) as unknown as typeof window.matchMedia

// Ni `ResizeObserver`, que usa el movimiento de la ventana.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

afterEach(cleanup)

describe('la portada', () => {
  it('dice que cada vacante arma su recorrido, y no «Cinco etapas» (AC-22)', async () => {
    const datos = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container } = render(
      <QueryClientProvider client={datos}>
        <MemoryRouter>
          <Vacantes />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Cada vacante arma su recorrido con estas etapas')).toBeTruthy()
    expect(container.textContent).not.toMatch(/cinco etapas/i)
    // Debajo siguen las etapas del catálogo
    for (const etapa of ['Perfil', 'Prueba', 'Simulación', 'Validación', 'Decisión']) {
      expect(screen.getAllByText(etapa).length).toBeGreaterThan(0)
    }
  })
})
