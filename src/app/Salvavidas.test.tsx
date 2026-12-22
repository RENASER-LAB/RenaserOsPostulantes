import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Salvavidas } from './Salvavidas'

function Falla(): never {
  throw new Error('Descripción técnica del fallo')
}

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
})

describe('recuperación ante un error de renderizado', () => {
  it('da dos salidas al postulante aun sin enrutador ni sesión', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    window.history.replaceState(null, '', '/procesos')
    render(<Salvavidas><Falla /></Salvavidas>)
    expect(screen.getByRole('alert').textContent).toContain('No pudimos mostrar esta página')
    expect(screen.getByRole('button', { name: 'Recargar la página' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ir al inicio' }).getAttribute('href')).toBe('/')
    expect(screen.queryByText('Descripción técnica del fallo')).toBeNull()
  })

  it('conserva el diagnóstico de la vista de empresa', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    window.history.replaceState(null, '', '/admin/vacantes')
    render(<Salvavidas><Falla /></Salvavidas>)
    expect(screen.getByText('Descripción técnica del fallo')).toBeTruthy()
  })
})
