import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Ingresar } from '@/paginas/cuenta/Ingresar'
import { EntrarPanel } from '@/panel/entrar/Entrar'

const portal = vi.fn()
const panel = vi.fn()
vi.mock('@/app/Sesion', () => ({ useSesion: () => ({ entrar: portal }) }))
vi.mock('@/panel/Sesion', () => ({ useSesionPanel: () => ({ entrar: panel }) }))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

function abrir(ruta: string) {
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/ingresar" element={<Ingresar />} />
        <Route path="/admin/entrar" element={<EntrarPanel />} />
        <Route path="/vacantes/42/postular" element={<p>Formulario del puesto</p>} />
        <Route path="/admin" element={<p>Panel privado</p>} />
      </Routes>
    </MemoryRouter>,
  )
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'demo@example.com' } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave de prueba' } })
}

describe('el formulario que comparten los dos accesos', () => {
  it('evita un segundo envío y retoma la vacante al entrar como postulante', async () => {
    abrir('/ingresar?vacante=42')
    const boton = screen.getByRole('button', { name: 'Entrar' }) as HTMLButtonElement
    fireEvent.click(boton)
    expect(boton.disabled).toBe(true)
    fireEvent.submit(boton.form!)
    expect(await screen.findByText('Formulario del puesto')).toBeTruthy()
    expect(portal).toHaveBeenCalledTimes(1)
    expect(portal).toHaveBeenCalledWith({ correo: 'demo@example.com', contrasena: 'clave de prueba' })
    expect(panel).not.toHaveBeenCalled()
  })

  it('el acceso de empresas usa solo la sesión del panel y permite corregir un fallo', async () => {
    panel.mockRejectedValueOnce(new Error('Revisa tus datos de acceso.'))
    abrir('/admin/entrar')
    expect(screen.queryByRole('link', { name: 'Crear cuenta' })).toBeNull()
    const boton = screen.getByRole('button', { name: 'Entrar al panel' })
    fireEvent.click(boton)
    expect((await screen.findByRole('alert')).textContent).toContain('Revisa tus datos de acceso.')
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'otra de prueba' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(boton)
    expect(await screen.findByText('Panel privado')).toBeTruthy()
    expect(panel).toHaveBeenCalledTimes(2)
    expect(portal).not.toHaveBeenCalled()
  })
})
