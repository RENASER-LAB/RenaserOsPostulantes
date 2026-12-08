/**
 * Reabrir a quien quedó fuera por no marcar un requisito al postular.
 *
 *   0. **El botón solo cuando el servidor dice que cabe.** El panel no sabe sus
 *      permisos ni qué cierre es reabrible: `puedeReabrir` lo trae la ficha.
 *   1. **Sin motivo no se llama.** El backend lo rechazaría con un 400 y quien
 *      reabre creería que lo hizo.
 *   2. **El 409 dice el porqué del servidor**, no un genérico: otro motivo de
 *      cierre, la vacante cerrada o que alguien la reabrió mientras tanto.
 *   3. **Tras reabrir se dice lo que se hizo**, aunque la ficha vuelva ya sin el botón.
 *   4. **Ningún texto de ayuda bajo el campo** (regla del proyecto).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ErrorApi } from '../api/cliente'
import { ReabrirPostulacion } from './ReabrirPostulacion'

const reabrir = vi.fn()

vi.mock('../api/panel', () => ({
  reabrirPorRequisito: (postulacionId: number, motivo: string) => reabrir(postulacionId, motivo),
}))

function montar(opciones: { puedeReabrir?: boolean; alReabrir?: () => void } = {}) {
  const { puedeReabrir = true, alReabrir = () => {} } = opciones
  const datos = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const pintar = (puede: boolean) => (
    <QueryClientProvider client={datos}>
      <ReabrirPostulacion
        postulacionId={1437}
        candidato="Ana Ruiz"
        puedeReabrir={puede}
        alReabrir={alReabrir}
      />
    </QueryClientProvider>
  )
  const montado = render(pintar(puedeReabrir))
  return { ...montado, repintar: (puede: boolean) => montado.rerender(pintar(puede)) }
}

function abrir() {
  fireEvent.click(screen.getByRole('button', { name: 'Reabrir' }))
}

beforeEach(() => {
  reabrir.mockReset()
  reabrir.mockResolvedValue({
    id: 1437,
    estado: 'PERFIL_TURNO_CANDIDATO',
    estadoNombre: 'Perfil Integral · turno del candidato',
  })
})

afterEach(cleanup)

describe('el botón', () => {
  it('no se pinta si la ficha no dice que cabe', () => {
    montar({ puedeReabrir: false })
    expect(screen.queryByRole('button', { name: 'Reabrir' })).toBeNull()
  })

  it('se pinta si la ficha dice que cabe', () => {
    montar()
    expect(screen.getByRole('button', { name: 'Reabrir' })).toBeTruthy()
  })
})

describe('el diálogo', () => {
  it('sin motivo no llama al servidor y lo dice', async () => {
    montar()
    abrir()
    fireEvent.change(screen.getByLabelText(/Por qué se reabre/), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir y avisarle' }))

    expect(await screen.findByText(/Escribe por qué se reabre/)).toBeTruthy()
    expect(reabrir).not.toHaveBeenCalled()
  })

  it('dice antes del campo que al candidato le llega un correo, y no lleva ayuda bajo el campo', () => {
    montar()
    abrir()
    expect(screen.getByText(/le llega un correo/)).toBeTruthy()
    const campo = screen.getByLabelText(/Por qué se reabre/)
    expect(campo.getAttribute('aria-describedby') ?? '').not.toMatch(/ayuda/)
  })

  it('reabre con el motivo, refresca y dice dónde quedó aunque el botón desaparezca', async () => {
    const alReabrir = vi.fn()
    const { repintar } = montar({ alReabrir })
    abrir()
    fireEvent.change(screen.getByLabelText(/Por qué se reabre/), {
      target: { value: 'Sí tiene secundaria completa' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir y avisarle' }))

    await waitFor(() => expect(alReabrir).toHaveBeenCalled())
    expect(reabrir).toHaveBeenCalledWith(1437, 'Sí tiene secundaria completa')

    // La ficha vuelve ya sin `puedeReabrir`: lo que queda es lo que se hizo.
    repintar(false)
    expect(screen.queryByRole('button', { name: 'Reabrir' })).toBeNull()
    expect(screen.getByRole('status').textContent).toMatch(
      /Reabierta: está en «Perfil Integral · turno del candidato»/,
    )
  })

  it('un 409 enseña el porqué que manda el servidor', async () => {
    reabrir.mockRejectedValue(
      new ErrorApi(409, 'La vacante ya no está publicada: su proceso no recibe a nadie'),
    )
    montar()
    abrir()
    fireEvent.change(screen.getByLabelText(/Por qué se reabre/), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir y avisarle' }))

    expect((await screen.findByRole('alert')).textContent).toMatch(/ya no está publicada/)
  })

  it('un 404 se explica como límite del rol, no como ficha inexistente', async () => {
    reabrir.mockRejectedValue(new ErrorApi(404, 'No encontramos eso'))
    montar()
    abrir()
    fireEvent.change(screen.getByLabelText(/Por qué se reabre/), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir y avisarle' }))

    expect((await screen.findByRole('alert')).textContent).toMatch(/fuera de lo que tu rol/)
  })
})
