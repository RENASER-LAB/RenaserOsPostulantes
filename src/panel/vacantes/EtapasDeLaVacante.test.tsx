/**
 * «Etapas de esta vacante» en la tuerca (V95): la barra, una fila por etapa del catálogo, el
 * Perfil fijo, los cambios guardados en el acto, el bloqueo con postulantes y la ⓘ.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { Catalogos, EtapaDeLaVacante, VacantePanel } from '../api/tipos'
import { EtapasDeLaVacante, FIJO_DESDE_EL_PRIMERO } from './EtapasDeLaVacante'

const cambiarEtapas = vi.fn((_vacanteId: number, _etapas: string[]) => Promise.resolve(undefined))

const EXPLICACION = {
  PERFIL_INTEGRAL:
    'La persona sube su CV y responde unas preguntas. El sistema lo revisa y le pone una nota para ver si encaja con el puesto.',
  PRUEBA_PUESTO:
    'La persona resuelve una tarea real del puesto, con tiempo límite. Se califica sola y tú la revisas antes de que avance.',
  SIMULACION:
    'La persona elige un día y hace una práctica del trabajo con el equipo. Tú la observas y le pones nota.',
  VALIDACION: 'La persona trabaja unos días a prueba en el área. El jefe del área dice si lo hizo bien.',
  DECISION:
    'Se juntan todas las notas y el sistema sugiere contratar, pedir algo más o descartar. Una persona toma la decisión final.',
} as const

const NOMBRE = {
  PERFIL_INTEGRAL: 'Perfil Integral de Preselección',
  PRUEBA_PUESTO: 'Prueba del puesto',
  SIMULACION: 'Simulación de trabajo',
  VALIDACION: 'Validación práctica',
  DECISION: 'Decisión',
} as const

type Codigo = keyof typeof NOMBRE

const CATALOGO = {
  etapas: (Object.keys(NOMBRE) as Codigo[]).map((codigo, i) => ({
    codigo,
    nombre: NOMBRE[codigo],
    descripcion: EXPLICACION[codigo],
    fijaPrimera: codigo === 'PERFIL_INTEGRAL',
    enPredeterminado: ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'].includes(codigo),
    orden: i + 1,
  })),
} as unknown as Catalogos

vi.mock('../api/panel', () => ({
  cambiarEtapas: (vacanteId: number, etapas: string[]) => cambiarEtapas(vacanteId, etapas),
  verCatalogos: () => Promise.resolve(CATALOGO),
}))

const etapa = (codigo: Codigo): EtapaDeLaVacante => ({
  codigo,
  nombre: NOMBRE[codigo],
  descripcion: EXPLICACION[codigo],
  fija: codigo === 'PERFIL_INTEGRAL',
})

const VACANTE = {
  id: 7,
  estado: 'BORRADOR',
  puedeConfigurarElPase: true,
  etapasEditables: true,
  etapas: (['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'] as Codigo[]).map(etapa),
} as unknown as VacantePanel

const alGuardar = vi.fn()
const alFallar = vi.fn()

function montar(cambios: Partial<VacantePanel> = {}) {
  const datos = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const con = (vacante: VacantePanel) => (
    <QueryClientProvider client={datos}>
      <EtapasDeLaVacante vacante={vacante} alGuardar={alGuardar} alFallar={alFallar} />
    </QueryClientProvider>
  )
  const utils = render(con({ ...VACANTE, ...cambios }))
  return { ...utils, llega: (otros: Partial<VacantePanel>) => utils.rerender(con({ ...VACANTE, ...cambios, ...otros })) }
}

/** Los nombres de la barra del recorrido, en orden. */
const barra = () =>
  within(screen.getByRole('list', { name: 'Recorrido de la vacante' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent)

const casilla = (nombre: string) => screen.getByRole('checkbox', { name: nombre }) as HTMLInputElement

beforeEach(() => {
  cambiarEtapas.mockReset()
  cambiarEtapas.mockResolvedValue(undefined)
  alGuardar.mockReset()
  alFallar.mockReset()
})
afterEach(cleanup)

describe('«Etapas de esta vacante»', () => {
  it('con el predeterminado: la barra Perfil → Prueba → Decisión y una fila por etapa del catálogo (AC-01)', async () => {
    montar()

    expect(screen.getByRole('group', { name: 'Etapas de esta vacante' })).toBeTruthy()
    expect(barra()).toEqual(['Perfil Integral', 'Prueba del puesto', 'Decisión'])
    // Las cinco filas, con las apagadas en su sitio
    expect(await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })).toBeTruthy()
    expect(screen.getAllByRole('checkbox').map((c) => c.getAttribute('aria-checked') ?? (c as HTMLInputElement).checked))
      .toEqual([true, true, false, false, true])
  })

  it('el Perfil Integral va marcado y desactivado, sin flechas y «Siempre primera» (AC-04)', async () => {
    montar()
    await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })

    expect(casilla('Perfil Integral').checked).toBe(true)
    expect(casilla('Perfil Integral').disabled).toBe(true)
    expect(screen.getByText('Siempre primera')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Subir Perfil Integral' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Bajar Perfil Integral' })).toBeNull()
    // Nadie sube por encima del Perfil
    expect((screen.getByRole('button', { name: 'Subir Prueba del puesto' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('apagar la Prueba se guarda en el acto y la barra se redibuja (AC-02)', async () => {
    const { llega } = montar()
    await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })

    fireEvent.click(casilla('Prueba del puesto'))

    // Se pinta en el momento, sin esperar al servidor
    expect(barra()).toEqual(['Perfil Integral', 'Decisión'])
    await waitFor(() => expect(cambiarEtapas).toHaveBeenCalledWith(7, ['PERFIL_INTEGRAL', 'DECISION']))
    await waitFor(() => expect(alGuardar).toHaveBeenCalled())
    // Y lo que deja el refresco dice lo mismo
    llega({ etapas: (['PERFIL_INTEGRAL', 'DECISION'] as Codigo[]).map(etapa) })
    expect(barra()).toEqual(['Perfil Integral', 'Decisión'])
    expect(casilla('Prueba del puesto').checked).toBe(false)
  })

  it('encender la Simulación y subirla por encima de la Prueba guarda ese orden (AC-03)', async () => {
    const { llega } = montar()
    await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })

    fireEvent.click(casilla('Simulación de trabajo'))
    await waitFor(() =>
      expect(cambiarEtapas).toHaveBeenLastCalledWith(7, ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'SIMULACION', 'DECISION']),
    )
    // Lo que deja el refresco
    llega({ etapas: (['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'SIMULACION', 'DECISION'] as Codigo[]).map(etapa) })

    fireEvent.click(screen.getByRole('button', { name: 'Subir Simulación de trabajo' }))

    expect(barra()).toEqual(['Perfil Integral', 'Simulación de trabajo', 'Prueba del puesto', 'Decisión'])
    await waitFor(() =>
      expect(cambiarEtapas).toHaveBeenLastCalledWith(7, ['PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO', 'DECISION']),
    )
    llega({ etapas: (['PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO', 'DECISION'] as Codigo[]).map(etapa) })
    expect(barra()).toEqual(['Perfil Integral', 'Simulación de trabajo', 'Prueba del puesto', 'Decisión'])
  })

  it('mover una etapa apagada no cambia el recorrido y no se guarda', async () => {
    montar()
    await screen.findByRole('checkbox', { name: 'Validación práctica' })

    fireEvent.click(screen.getByRole('button', { name: 'Subir Validación práctica' }))

    expect(cambiarEtapas).not.toHaveBeenCalled()
    expect(barra()).toEqual(['Perfil Integral', 'Prueba del puesto', 'Decisión'])
  })

  it('con postulantes, casillas y flechas desactivadas con «Fijo desde el primer postulante» (AC-05)', async () => {
    montar({ etapasEditables: false })
    await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })

    expect(screen.getByText(FIJO_DESDE_EL_PRIMERO)).toBeTruthy()
    for (const c of screen.getAllByRole('checkbox')) expect((c as HTMLInputElement).disabled).toBe(true)
    for (const b of screen.getAllByRole('button', { name: /^(Subir|Bajar) / })) {
      expect((b as HTMLButtonElement).disabled).toBe(true)
    }
  })

  it('sin el permiso de configurarla se ve en lectura, sin la marca de fijo', async () => {
    montar({ puedeConfigurarElPase: false })
    await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })

    expect(casilla('Prueba del puesto').disabled).toBe(true)
    expect(screen.queryByText(FIJO_DESDE_EL_PRIMERO)).toBeNull()
  })

  it('si el servidor dice que no (llegó un postulante), vuelve a lo guardado y lo cuenta', async () => {
    cambiarEtapas.mockRejectedValueOnce(new Error('Esta vacante ya tiene postulantes'))
    montar()
    await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })

    fireEvent.click(casilla('Prueba del puesto'))

    await waitFor(() => expect(alFallar).toHaveBeenCalled())
    expect(barra()).toEqual(['Perfil Integral', 'Prueba del puesto', 'Decisión'])
    expect(casilla('Prueba del puesto').checked).toBe(true)
  })

  it.each(Object.keys(NOMBRE) as Codigo[])(
    'la ⓘ de %s enseña su explicación al pasar el cursor o enfocarla, y Escape la cierra (AC-06)',
    async (codigo) => {
      montar()
      await screen.findByRole('checkbox', { name: 'Simulación de trabajo' })
      const nombre = codigo === 'PERFIL_INTEGRAL' ? 'Perfil Integral' : NOMBRE[codigo]
      const ojo = screen.getByRole('button', { name: `Qué se hace en ${nombre}` })

      fireEvent.mouseEnter(ojo)
      expect(screen.getByRole('tooltip').textContent).toBe(EXPLICACION[codigo])
      fireEvent.keyDown(document, { key: 'Escape' })
      await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())

      fireEvent.focus(ojo)
      expect(screen.getByRole('tooltip').textContent).toBe(EXPLICACION[codigo])
    },
  )
})
