/**
 * El rótulo «Etapa N / …» de las pantallas de cada etapa (V95, AC-21): el número es el lugar
 * de la etapa en el recorrido de la vacante, y mientras no se sabe, va sin número.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { MiPostulacion } from '@/api/tipos'
import type { Etapa } from '@/dominio/estados'
import { useRotuloDeEtapa } from './useRotuloDeEtapa'

const misPostulaciones = vi.fn(() => Promise.resolve([] as MiPostulacion[]))
vi.mock('@/api/portal', () => ({ misPostulaciones: () => misPostulaciones() }))

const UUID = 'p-1'
const REORDENADO = [
  { codigo: 'PERFIL_INTEGRAL', nombre: 'Perfil Integral de Preselección' },
  { codigo: 'SIMULACION', nombre: 'Simulación de trabajo' },
  { codigo: 'PRUEBA_PUESTO', nombre: 'Prueba del puesto' },
  { codigo: 'DECISION', nombre: 'Decisión' },
]

function Rotulo({ etapa, nombre }: { etapa: Etapa; nombre: string }) {
  return <h1 data-testid="rotulo">{useRotuloDeEtapa(UUID, etapa, nombre)}</h1>
}

function pintar(datos: QueryClient, etapa: Etapa = 'PRUEBA', nombre = 'Prueba del puesto') {
  render(
    <QueryClientProvider client={datos}>
      <Rotulo etapa={etapa} nombre={nombre} />
    </QueryClientProvider>,
  )
}

const cliente = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

// Con llaves: si `beforeEach` devuelve una función, vitest la llama al terminar la prueba.
beforeEach(() => {
  misPostulaciones.mockReset()
})
afterEach(cleanup)

describe('el rótulo de la etapa', () => {
  it('en Perfil → Simulación → Prueba, la prueba dice «Etapa 3 / Prueba del puesto», leído de «Mis procesos»', async () => {
    misPostulaciones.mockResolvedValue([{ uuid: UUID, etapas: REORDENADO } as unknown as MiPostulacion])
    pintar(cliente())

    await waitFor(() => expect(screen.getByTestId('rotulo').textContent).toBe('Etapa 3 / Prueba del puesto'))
  })

  it('con el detalle del proceso en la caché no pide nada: el predeterminado dice «Etapa 2»', () => {
    const datos = cliente()
    datos.setQueryData(['postulacion', UUID], {
      resumen: { uuid: UUID, etapas: REORDENADO.filter((e) => e.codigo !== 'SIMULACION') },
      historial: [],
    })
    pintar(datos)

    expect(screen.getByTestId('rotulo').textContent).toBe('Etapa 2 / Prueba del puesto')
    expect(misPostulaciones).not.toHaveBeenCalled()
  })

  it('mientras no llega, va sin número', async () => {
    misPostulaciones.mockImplementation(() => new Promise(() => {}))
    pintar(cliente(), 'SIMULACION', 'Simulación')

    await waitFor(() => expect(misPostulaciones).toHaveBeenCalled())
    expect(screen.getByTestId('rotulo').textContent).toBe('Simulación')
  })

  it('si la etapa no está en su recorrido, tampoco lleva número', async () => {
    misPostulaciones.mockResolvedValue([
      { uuid: UUID, etapas: REORDENADO.filter((e) => e.codigo !== 'SIMULACION') } as unknown as MiPostulacion,
    ])
    pintar(cliente(), 'SIMULACION', 'Simulación')

    await waitFor(() => expect(misPostulaciones).toHaveBeenCalled())
    expect(screen.getByTestId('rotulo').textContent).toBe('Simulación')
  })
})
