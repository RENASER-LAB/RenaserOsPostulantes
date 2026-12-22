/**
 * La portada no promete cinco etapas (V95, Flujo 4b): cada vacante arma su recorrido.
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Vacantes } from './Vacantes'

const listarVacantes = vi.fn()
vi.mock('@/api/portal', () => ({ listarVacantes: () => listarVacantes() }))

// jsdom no trae `matchMedia`, que la portada mira para el movimiento reducido.
window.matchMedia = ((consulta: string) => ({
  matches: false,
  media: consulta,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
})) as unknown as typeof window.matchMedia

afterEach(cleanup)

function Destino() {
  const { pathname, search } = useLocation()
  return (
    <output data-testid="direccion">
      {pathname}
      {search}
    </output>
  )
}

function montar(vacantes: unknown[] = []) {
  listarVacantes.mockResolvedValue(vacantes)
  const datos = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={datos}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Vacantes />} />
          <Route path="/vacantes" element={<Destino />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('la portada', () => {
  it('muestra un ejemplo de seguimiento sin fijar el recorrido de todas las vacantes (AC-22)', async () => {
    montar()
    const guia = within(await screen.findByRole('region', { name: 'Sigue de cerca tu postulación' }))
    expect(guia.getByText(/Cada vacante tiene su propio recorrido/)).toBeTruthy()
    expect(guia.getByText('Mis procesos', { selector: 'strong' })).toBeTruthy()
    expect(guia.getByText('Ejemplo de postulación')).toBeTruthy()
    expect(guia.queryByText(/cinco etapas/i)).toBeNull()
    expect(guia.getByRole('button', { name: 'Historial', pressed: true })).toBeTruthy()
    const historial = within(guia.getByRole('list', { name: 'Historial del ejemplo' }))
    expect(historial.getByText('Enviaste tu postulación').textContent).toContain('8 may')
    expect(historial.getByText('Se habilitó tu prueba del puesto').textContent).toContain('12 may')
    expect(guia.getByRole('link', { name: 'Ver mis procesos' }).getAttribute('href')).toBe('/procesos')
    expect(guia.getAllByRole('link')).toHaveLength(1)
  })

  it('explica cómo elegir un equipo que comparta la visión del postulante', () => {
    montar()
    const seccion = within(screen.getByRole('region', { name: 'Por qué este proceso es distinto' }))
    expect(seccion.getByText(/personas y empresas que compartan tu visión y se apasionen/)).toBeTruthy()
    expect(seccion.getByText(/Conoce qué quiere lograr la empresa/)).toBeTruthy()
    expect(seccion.getByRole('link', { name: 'Ver las vacantes abiertas' }).getAttribute('href')).toBe('/vacantes')
  })

  it('presenta primero las tres vacantes más recientes y mantiene el acceso a la lista completa', async () => {
    const usuario = userEvent.setup()
    montar([1, 4, 2, 3].map((id) => ({
      id, titulo: 'Puesto ' + id, publicadaEn: '2026-12-0' + id,
      ciudad: { codigo: '0401', nombre: 'Arequipa' },
    })))
    const lista = await screen.findByRole('list', { name: 'Vacantes más recientes' })
    expect(within(lista).getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'Puesto 4', 'Puesto 3', 'Puesto 2',
    ])
    expect(screen.getByText('1 ciudad')).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'Ver las vacantes abiertas' })).toHaveLength(2)
    await usuario.click(screen.getByRole('link', { name: 'Ver las 4 vacantes' }))
    expect(await screen.findByText('/vacantes')).toBeTruthy()
  })

  it('permite revisar el pendiente y volver al historial con teclado sin perder la búsqueda', async () => {
    const usuario = userEvent.setup()
    montar()
    const campo = screen.getByRole('searchbox') as HTMLInputElement
    expect(campo.placeholder).toBe('Puesto o empresa')
    await usuario.type(campo, 'analista')
    const guia = within(screen.getByRole('region', { name: 'Sigue de cerca tu postulación' }))
    const tarea = { name: 'Prueba del puesto habilitada' }
    expect(guia.queryByRole('heading', tarea)).toBeNull()
    await usuario.click(guia.getByRole('button', { name: 'Pendientes 1' }))
    expect(guia.getByRole('button', { name: 'Pendientes 1', pressed: true })).toBeTruthy()
    expect(guia.getByRole('heading', tarea)).toBeTruthy()
    expect(guia.queryByRole('list')).toBeNull()
    await usuario.tab({ shift: true })
    await usuario.keyboard('{Enter}')
    expect(guia.getByRole('list', { name: 'Historial del ejemplo' })).toBeTruthy()
    expect(guia.queryByRole('heading', tarea)).toBeNull()
    expect(campo.value).toBe('analista')
  })

  it('lleva el texto y el código de ciudad a la lista y agrupa las ciudades repetidas', async () => {
    const usuario = userEvent.setup()
    const ciudad = { codigo: '0401', nombre: 'Arequipa', departamento: 'Arequipa' }
    montar([
      { id: 1, titulo: 'Analista', ciudad },
      { id: 2, titulo: 'Analista junior', ciudad },
      { id: 3, titulo: 'Contador', ciudad: null, ubicacion: 'Centro' },
    ])

    await screen.findByRole('option', { name: 'Arequipa' })
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Todas las ciudades',
      'Arequipa',
    ])
    await usuario.type(screen.getByRole('searchbox'), '  Ventas & TI  ')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Ciudad' }), '0401')
    await usuario.click(screen.getByRole('button', { name: 'Buscar vacantes' }))
    expect(await screen.findByText('/vacantes?q=Ventas+%26+TI&ciudad=0401')).toBeTruthy()
  })

  it('indica el número correspondiente al combinar la consulta con cada ciudad', async () => {
    const usuario = userEvent.setup()
    montar([
      { id: 1, titulo: 'Médico', ciudad: { codigo: '1501', nombre: 'Lima' } },
      { id: 2, titulo: 'Médico de guardia', ciudad: { codigo: '1501', nombre: 'Lima' } },
      { id: 3, titulo: 'Contador', ciudad: { codigo: '0401', nombre: 'Arequipa' } },
    ])
    await screen.findByRole('option', { name: 'Lima' })
    const campo = screen.getByRole('searchbox')
    const ciudad = screen.getByRole('combobox', { name: 'Ciudad' })
    await usuario.type(campo, 'medico')
    expect(screen.getByText('2 vacantes disponibles')).toBeTruthy()
    await usuario.selectOptions(ciudad, '0401')
    expect(screen.getByText(/Sin coincidencias/)).toBeTruthy()
    await usuario.clear(campo)
    expect(screen.getByText('1 vacante disponible')).toBeTruthy()
    await usuario.type(campo, '{Enter}')
    expect(await screen.findByText('/vacantes?ciudad=0401')).toBeTruthy()
  })

  it('borra solo el texto, mantiene la ciudad y devuelve el foco para volver a escribir', async () => {
    const usuario = userEvent.setup()
    montar([
      { id: 1, titulo: 'Analista', ciudad: { codigo: '0401', nombre: 'Arequipa' } },
      { id: 2, titulo: 'Contador', ciudad: { codigo: '1501', nombre: 'Lima' } },
    ])
    await screen.findByRole('option', { name: 'Arequipa' })
    const campo = screen.getByRole('searchbox', { name: '¿Qué buscas?' })
    const ciudad = screen.getByRole('combobox', { name: 'Ciudad' })
    await usuario.selectOptions(ciudad, '0401')
    await usuario.type(campo, 'contador')
    expect(screen.getByRole('status').textContent).toMatch(/Sin coincidencias/)
    await usuario.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Borrar búsqueda' }))
    await usuario.keyboard('{Enter}')
    expect(document.activeElement).toBe(campo)
    expect((campo as HTMLInputElement).value).toBe('')
    expect((ciudad as HTMLSelectElement).value).toBe('0401')
    expect(screen.getByRole('status').textContent).toBe('1 vacante disponible')
    expect(screen.queryByRole('button', { name: 'Borrar búsqueda' })).toBeNull()
    await usuario.keyboard('analista{Enter}')
    expect(await screen.findByText('/vacantes?q=analista&ciudad=0401')).toBeTruthy()
  })

  it('con Intro y sin filtros abre la lista completa aunque no haya ciudades publicadas', async () => {
    const usuario = userEvent.setup()
    montar([{ id: 1, titulo: 'Analista', ciudad: null }])
    await screen.findByText('1', { selector: 'b[data-cifra]' })
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(true)
    await usuario.type(screen.getByRole('searchbox'), '   {Enter}')
    expect(await screen.findByText('/vacantes')).toBeTruthy()
  })

  it('encuentra el propósito publicado de la empresa aunque esté fuera de las tres recientes', async () => {
    const usuario = userEvent.setup()
    montar([
      ...[1, 2, 3].map((id) => ({ id, titulo: 'Puesto ' + id, publicadaEn: '2026-12-07' })),
      { id: 4, titulo: 'Analista', empresa: { proposito: 'Abrir vías de transporte' }, publicadaEn: '2026-11-01' },
    ])
    await usuario.type(screen.getByRole('searchbox'), 'vias')
    expect(await screen.findByText('1 vacante disponible')).toBeTruthy()
    await usuario.keyboard('{Enter}')
    expect(await screen.findByText('/vacantes?q=vias')).toBeTruthy()
  })

  it('permite pausar el vuelo sin cambiar la búsqueda ni abrir una empresa', async () => {
    const usuario = userEvent.setup()
    const { container } = montar()
    await screen.findByText('Ahora mismo no hay vacantes abiertas.')
    const escena = container.querySelector('[data-animar]')!
    expect(escena.getAttribute('aria-hidden')).toBe('true')
    expect(escena.querySelector('button, a')).toBeNull()
    await usuario.type(screen.getByRole('searchbox'), 'ventas')
    await usuario.click(screen.getByRole('button', { name: 'Pausar animación' }))
    expect(escena.getAttribute('data-animar')).toBe('false')
    await usuario.click(screen.getByRole('button', { name: 'Reanudar animación' }))
    expect(escena.getAttribute('data-animar')).toBe('true')
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('ventas')
  })
})
