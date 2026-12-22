import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Armazon } from './Armazon'
import { patrones } from '@/rutas'

const sesion = vi.hoisted(() => ({ hayCuenta: true }))
vi.mock('./Sesion', () => ({ useSesion: () => sesion }))
vi.mock('@/ui/Campana', () => ({ Campana: () => null }))

beforeEach(() => {
  sesion.hayCuenta = true
  vi.stubGlobal('matchMedia', () => ({
    matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  }))
  vi.stubGlobal('scrollTo', vi.fn())
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function abrir(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route element={<Armazon />}>
          <Route path="*" element={<div>Contenido del portal</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  ).container
}

describe('Despegue en el portal del postulante', () => {
  const paginas = [
    patrones.inicio, patrones.vacantes, patrones.vacante, patrones.empresa, patrones.postular,
    patrones.ingresar, patrones.acceso, patrones.registro, patrones.clave, patrones.restablecer,
    patrones.perfil, patrones.procesos, patrones.proceso, patrones.evaluacion, patrones.prueba,
    patrones.cuestionarioTecnico, patrones.simulacion, patrones.validacion, patrones.decision,
    patrones.privacidad, patrones.politica,
  ]

  it.each(paginas)('mantiene el marco de Despegue en %s', (patron) => {
    const ruta = patron.replace(':uuid', 'a1').replace(':vacanteId', '1').replace(':codigo', 'brio')
    const portal = abrir(ruta).querySelector('[data-despegue]')
    expect(portal?.querySelector('main')?.textContent).toContain('Contenido del portal')
    expect(portal?.querySelector('footer')).toBeTruthy()
    expect(document.title).not.toBe('EX · Empleos en Renaser')
  })

  it.each([
    [patrones.ingresar, 'puerta'], [patrones.clave, 'llave'], [patrones.restablecer, 'llave'],
    [patrones.adminEntrar, 'oficina'], [patrones.adminClave, 'llave'], [patrones.adminRestablecer, 'llave'],
  ])('usa la escena de acceso correspondiente en %s', (ruta, escena) => {
    sesion.hayCuenta = false
    const pagina = abrir(ruta)
    expect(pagina.querySelector('[data-despegue] main [data-escena]')?.getAttribute('data-escena')).toBe(escena)
    expect(pagina.querySelector('main [data-escena]')?.getAttribute('aria-hidden')).toBe('true')
  })

  it.each([
    [patrones.ingresar, 'Para empresas', patrones.adminEntrar],
    [patrones.adminEntrar, 'Soy postulante', patrones.ingresar],
  ])('permite cambiar de acceso en %s', (ruta, nombre, destino) => {
    sesion.hayCuenta = false
    abrir(ruta)
    expect(screen.getByRole('link', { name: nombre }).getAttribute('href')).toBe(destino)
  })

  it.each(['/perfil?editar=perfil', '/vacantes?q=ventas', '/procesos?estado=activos'])(
    'volver arriba conserva la consulta en %s', (ruta) => {
      abrir(ruta)
      expect(screen.getByRole('link', { name: 'Volver arriba' }).getAttribute('href')).toBe(ruta + '#inicio-pagina')
    },
  )

  it('admite enlaces compartidos con un fragmento mal codificado', () => {
    expect(abrir('/privacidad#%E0%A4%').querySelector('main')).toBeTruthy()
  })
})
