/**
 * Entrar.
 *
 * Dos cosas, y la segunda es la que se pidió quitar.
 *
 *   - El formulario funciona y su contraseña se puede mirar.
 *   - **El bloque «Con el enlace que te enviamos» ya no está.** Se retiró por
 *     decisión del cliente. El mecanismo sigue vivo —`/acceso` canjea el token
 *     igual— así que lo que este test fija es que el texto no vuelva solo, no
 *     que la vía haya desaparecido.
 */

import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { ProveedorSesion } from '@/app/Sesion'
import { Ingresar } from './Ingresar'

afterEach(cleanup)

// `ProveedorSesion` vacía la caché al cerrar sesión, así que va por dentro del
// `QueryClientProvider` — el mismo orden que `app/App`.
function montar(ruta = '/ingresar') {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ProveedorSesion>
        <MemoryRouter initialEntries={[ruta]}>
          <Ingresar />
        </MemoryRouter>
      </ProveedorSesion>
    </QueryClientProvider>,
  )
}

describe('la pantalla de entrar', () => {
  it('no habla del enlace del correo', () => {
    montar()

    expect(screen.queryByText(/con el enlace que te enviamos/i)).toBeNull()
    expect(screen.queryByText(/tu postulación avanza/i)).toBeNull()
    expect(screen.queryByText(/tu prueba está disponible/i)).toBeNull()
    // Y la frase que contaba los dos caminos: con uno solo, mentía.
    expect(screen.queryByText(/hay dos formas de entrar/i)).toBeNull()
  })

  it('ofrece entrar, recuperar la contraseña o crear cuenta', () => {
    montar()

    expect(screen.getByLabelText('Correo')).toBeTruthy()
    expect(screen.getByLabelText('Contraseña')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).getAttribute('href')).toBe('/clave')
    expect(screen.getByRole('link', { name: /crear cuenta/i })).toBeTruthy()
  })

  it('conserva la vacante al crear una cuenta o pedir un enlace de acceso', () => {
    montar('/ingresar?vacante=37')
    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).getAttribute('href')).toBe('/clave?vacante=37')
    expect(screen.getByRole('link', { name: 'Crear cuenta' }).getAttribute('href')).toBe('/registro?vacante=37')
  })

  it('quita solo el error del campo que se acaba de corregir', () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByText('Escribe tu correo.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'demo@example.com' } })
    expect(screen.queryByText('Escribe tu correo.')).toBeNull()
    expect(screen.getByText('Escribe tu contraseña.')).toBeTruthy()
  })

  it('la contraseña se puede mirar desde aquí', () => {
    montar()

    const campo = screen.getByLabelText('Contraseña') as HTMLInputElement
    expect(campo.type).toBe('password')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar la contraseña' }))
    expect((screen.getByLabelText('Contraseña') as HTMLInputElement).type).toBe('text')
  })
})
