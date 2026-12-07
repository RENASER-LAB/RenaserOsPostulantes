/**
 * Publicar y cerrar desde la lista de `/admin`.
 *
 * Lo que se protege: que nada cambie de estado sin pasar por la confirmación,
 * que el cierre mande el motivo fijo que el backend exige, y que un rechazo se
 * quede en el modal con el camino para resolverlo.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { EstadoConAcciones, MOTIVO_DESDE_LA_LISTA, seCambiaDesdeLaLista } from './EstadoConAcciones'
import type { VacantePanel } from '../api/tipos'

const publicarVacante = vi.fn()
const cerrarVacante = vi.fn()

vi.mock('../api/panel', () => ({
  publicarVacante: (id: number) => publicarVacante(id),
  cerrarVacante: (id: number, motivo: string) => cerrarVacante(id, motivo),
}))

const vacante = (cambios: Partial<VacantePanel> = {}) =>
  ({
    id: 7,
    titulo: 'Analista de datos',
    estado: 'PUBLICADA',
    archivadaEn: null,
    postulantesEnCarrera: 12,
    ...cambios,
  }) as VacantePanel

function pintar(v: VacantePanel) {
  const alTerminar = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <MemoryRouter>
        <EstadoConAcciones vacante={v} etiqueta={v.estado} alTerminar={alTerminar} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { alTerminar }
}

beforeEach(() => {
  publicarVacante.mockResolvedValue(undefined)
  cerrarVacante.mockResolvedValue(undefined)
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('seCambiaDesdeLaLista', () => {
  it('solo borradores y publicadas sin archivar', () => {
    expect(seCambiaDesdeLaLista(vacante({ estado: 'BORRADOR' }))).toBe(true)
    expect(seCambiaDesdeLaLista(vacante({ estado: 'PUBLICADA' }))).toBe(true)
    expect(seCambiaDesdeLaLista(vacante({ estado: 'CERRADA' }))).toBe(false)
    expect(seCambiaDesdeLaLista(vacante({ archivadaEn: '2026-12-01T00:00:00Z' }))).toBe(false)
  })
})

describe('EstadoConAcciones', () => {
  it('publica un borrador solo tras confirmar', async () => {
    const { alTerminar } = pintar(vacante({ estado: 'BORRADOR' }))
    fireEvent.click(screen.getByRole('button', { name: /cambiar el estado/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Publicar en el portal' }))
    expect(publicarVacante).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    await waitFor(() => expect(publicarVacante).toHaveBeenCalledWith(7))
    await waitFor(() =>
      expect(alTerminar).toHaveBeenCalledWith('«Analista de datos» ya está publicada en el portal.'),
    )
  })

  it('cierra con el motivo fijo y dice cuánta gente sigue en proceso', async () => {
    pintar(vacante())
    fireEvent.click(screen.getByRole('button', { name: /cambiar el estado/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cerrar vacante…' }))
    expect(screen.getByText(/Las 12 personas que siguen en proceso continúan/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar vacante' }))
    await waitFor(() => expect(cerrarVacante).toHaveBeenCalledWith(7, MOTIVO_DESDE_LA_LISTA))
  })

  it('si el backend rechaza publicar, lo dice y lleva a la vacante', async () => {
    publicarVacante.mockRejectedValue(new Error('Antes de publicar hay que elegir la prueba del puesto'))
    pintar(vacante({ estado: 'BORRADOR' }))
    fireEvent.click(screen.getByRole('button', { name: /cambiar el estado/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Publicar en el portal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('elegir la prueba del puesto'),
    )
    expect(screen.getByRole('link', { name: 'Completar en la vacante →' }).getAttribute('href')).toBe(
      '/admin/vacantes/7',
    )
  })

  it('Escape cierra el menú sin hacer nada', () => {
    pintar(vacante())
    fireEvent.click(screen.getByRole('button', { name: /cambiar el estado/ }))
    expect(screen.getByRole('menu')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(cerrarVacante).not.toHaveBeenCalled()
  })
})
