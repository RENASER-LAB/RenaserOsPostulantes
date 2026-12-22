import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { pedirBorrado, retirarConsentimientoFuturos, retirarPostulacion } from '@/api/portal'
import { Privacidad } from './Privacidad'

vi.mock('@/api/portal', () => ({
  misPostulaciones: async () => [
    { uuid: 'a', vacante: 'Analista', estado: 'PERFIL_TURNO_CANDIDATO' },
    { uuid: 'b', vacante: 'Asistente', estado: 'SIMULACION_TURNO_CANDIDATO' },
    { uuid: 'c', vacante: 'Especialista', estado: 'NO_CONTINUA' },
  ],
  pedirBorrado: vi.fn(),
  retirarConsentimientoFuturos: vi.fn(),
  retirarPostulacion: vi.fn(),
}))
vi.mock('@/ui/Avisos', () => ({ useAviso: () => vi.fn() }))

async function abrir() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={['/privacidad']}>
        <Privacidad />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await screen.findByText('Analista')
}
const pulsar = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const retirarDe = (nombre: string) => {
  const fila = screen.getByText(nombre).closest('div')!
  fireEvent.click(within(fila).getByRole('button', { name: 'Retirarme' }))
}

beforeEach(() => { vi.clearAllMocks() })
afterEach(cleanup)

describe('privacidad del postulante', () => {
  it('solo ofrece retirar procesos activos y permite cancelar sin enviar', async () => {
    await abrir()
    expect(screen.queryByText('Especialista')).toBeNull()
    retirarDe('Analista')
    expect(screen.getByRole('dialog').textContent).toContain('Analista')
    pulsar('Cancelar')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(retirarPostulacion).not.toHaveBeenCalled()
  })

  it('una respuesta fallida de una vacante no aparece al abrir otra', async () => {
    vi.mocked(retirarPostulacion).mockRejectedValueOnce(new Error('Error solo de Analista'))
    await abrir()
    retirarDe('Analista')
    pulsar('Sí, retirarme')
    await screen.findByText('Error solo de Analista')
    pulsar('Cancelar')
    retirarDe('Asistente')
    expect(screen.getByRole('dialog').textContent).toContain('Asistente')
    expect(screen.queryByText('Error solo de Analista')).toBeNull()
    expect(retirarPostulacion).toHaveBeenCalledTimes(1)
  })

  it('cancelar el borrado no envía el motivo ni deja el texto al reabrir', async () => {
    await abrir()
    pulsar('Pedir el borrado')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Borrador' } })
    pulsar('Cancelar')
    pulsar('Pedir el borrado')
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('')
    expect(pedirBorrado).not.toHaveBeenCalled()
    expect(retirarPostulacion).not.toHaveBeenCalled()
  })

  it('al retirar el permiso solo cambia el aviso de futuras vacantes', async () => {
    await abrir()
    pulsar('Retirar el permiso')
    expect(await screen.findByRole('button', { name: 'Permiso retirado' })).toHaveProperty('disabled', true)
    expect(retirarConsentimientoFuturos).toHaveBeenCalledTimes(1)
    expect(retirarPostulacion).not.toHaveBeenCalled()
    expect(pedirBorrado).not.toHaveBeenCalled()
  })
})
