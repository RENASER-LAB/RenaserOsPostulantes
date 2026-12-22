import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Validacion } from './Validacion'

const consultar = vi.fn()
vi.mock('@/api/portal', () => ({ verPostulacion: () => consultar() }))
afterEach(cleanup)

function montar(etapas?: { codigo: string; nombre: string }[]) {
  consultar.mockResolvedValue({ resumen: { vacante: 'Analista', etapas }, historial: [] })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/procesos/a/validacion']}>
        <Routes>
          <Route path="/procesos/:uuid/validacion" element={<Validacion />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('la etapa siguiente pertenece a esta vacante, aunque sea una prueba', async () => {
  montar([
    { codigo: 'PERFIL_INTEGRAL', nombre: 'Perfil' },
    { codigo: 'VALIDACION', nombre: 'Validación' },
    { codigo: 'PRUEBA_PUESTO', nombre: 'Prueba del puesto' },
  ])
  const titulo = await screen.findByRole('heading', { level: 1 })
  expect(titulo.getAttribute('data-seccion')).toBe('Etapa 2 / Validación')
  expect(screen.getByText(/la siguiente etapa/).textContent).toContain('Prueba del puesto')
})

it('sin recorrido no promete una etapa posterior', async () => {
  montar()
  const titulo = await screen.findByRole('heading', { level: 1 })
  expect(titulo.getAttribute('data-seccion')).toBe('Validación')
  expect(screen.queryByText(/la siguiente etapa|decisión final/i)).toBeNull()
})
