import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Decision } from './Decision'

vi.mock('@/api/portal', () => ({
  verPostulacion: async () => ({
    resumen: {
      vacante: 'Diseño & producto',
      etapas: [{ codigo: 'PERFIL_INTEGRAL' }, { codigo: 'DECISION' }],
    },
  }),
}))
afterEach(cleanup)

it('prioriza el correo de la vacante y deja el formulario sin API plegado y desactivado', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/procesos/a/decision']}>
        <Routes>
          <Route path="/procesos/:uuid/decision" element={<Decision />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const titulo = await screen.findByRole('heading', { level: 1 })
  expect(titulo.getAttribute('data-seccion')).toBe('Etapa 2 / Decisión')
  const enlace = screen.getByRole('link', { name: 'Escribirle al equipo' })
  const correo = new URL(enlace.getAttribute('href')!)
  expect(correo.protocol).toBe('mailto:')
  expect(correo.searchParams.get('subject')).toBe('Evidencia adicional · Diseño & producto')
  expect(screen.getByText('Aún no disponible').closest('details')?.open).toBe(false)
  expect(document.querySelector('fieldset')?.disabled).toBe(true)
})
