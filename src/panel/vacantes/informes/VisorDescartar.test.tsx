/**
 * Descartar desde el visor de informes (12/12/2026): a la persona abierta y a varias marcadas.
 *
 * Lo que compila estando mal:
 *   0. **Ofrecer algo sin saber si se puede.** Sin el permiso de mover no hay botón ni casillas;
 *      sin catálogo no se sabe quién terminó, y entonces no se ofrece nada.
 *   1. **Dejar marcar a quien ya terminó**: el backend contesta 409.
 *   2. **Quedarse en la persona descartada**, o saltar a una que ya terminó.
 *   3. **Ofrecer avanzar o contratar**: eso se hace en la ficha y en el ranking.
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { VisorDeInformes } from './VisorDeInformes'
import { verInforme, verInformesDelPostulante, verVisorDeLaVacante, type Informe } from '@/panel/api/informes'
import { transicionar, verCatalogos, verFicha, verRanking, verVacante } from '@/panel/api/panel'
import type { Catalogos, FichaPostulacion, FilaRanking, RankingVacante, VacantePanel } from '@/panel/api/tipos'

vi.mock('@/panel/api/informes', async (original) => ({
  ...(await original<typeof import('@/panel/api/informes')>()),
  verVisorDeLaVacante: vi.fn(),
  verInformesDelPostulante: vi.fn(),
  verInforme: vi.fn(),
}))

vi.mock('@/panel/api/panel', async (original) => ({
  ...(await original<typeof import('@/panel/api/panel')>()),
  verVacante: vi.fn(),
  verCatalogos: vi.fn(),
  verFicha: vi.fn(),
  verRanking: vi.fn(),
  transicionar: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

const PERSONAS = [
  { id: 100, nombre: 'Carlos Mendoza', estado: 'PRUEBA_POR_CONFIRMAR', estadoNombre: 'Prueba en revisión' },
  { id: 101, nombre: 'Ana Torres', estado: 'PERFIL_POR_CONFIRMAR', estadoNombre: 'Perfil por confirmar' },
  { id: 102, nombre: 'Lucía Paredes', estado: 'NO_CONTINUA', estadoNombre: 'No continúa' },
  { id: 103, nombre: 'Diego Ramos', estado: 'DECISION_POR_CONFIRMAR', estadoNombre: 'En decisión final' },
  { id: 104, nombre: 'Eva Luna', estado: 'PERFIL_TURNO_CANDIDATO', estadoNombre: 'Evaluación pendiente' },
]

const CATALOGO = {
  nivelesPuesto: [],
  familias: [],
  urgencias: [],
  tiposCierre: [],
  motivosCierre: [],
  etapas: [
    { codigo: 'PERFIL_INTEGRAL', nombre: 'Perfil integral' },
    { codigo: 'PRUEBA_PUESTO', nombre: 'Prueba del puesto' },
    { codigo: 'DECISION', nombre: 'Decisión' },
  ],
  estados: [
    { codigo: 'PERFIL_POR_CONFIRMAR', nombre: 'Perfil por confirmar', etapaCodigo: 'PERFIL_INTEGRAL', esperaA: 'EQUIPO', orden: 1, esFinal: false },
    { codigo: 'PRUEBA_POR_CONFIRMAR', nombre: 'Prueba en revisión', etapaCodigo: 'PRUEBA_PUESTO', esperaA: 'EQUIPO', orden: 2, esFinal: false },
    { codigo: 'DECISION_POR_CONFIRMAR', nombre: 'En decisión final', etapaCodigo: 'DECISION', esperaA: 'EQUIPO', orden: 3, esFinal: false },
    { codigo: 'PERFIL_TURNO_CANDIDATO', nombre: 'Evaluación pendiente', etapaCodigo: 'PERFIL_INTEGRAL', esperaA: 'CANDIDATO', orden: 4, esFinal: false },
    { codigo: 'NO_CONTINUA', nombre: 'No continúa', etapaCodigo: null, esperaA: 'NADIE', orden: 9, esFinal: true },
  ],
} as Catalogos

function informe(postulacionId: number, candidato: string): Informe {
  return {
    etapa: 'CV', titulo: 'Informe del currículum', empresa: null, vacante: 'Analista', postulacionId, candidato,
    correo: null, generadoEn: '2026-12-09T15:00:00Z',
    nota: { valor: 74, texto: '74', sobre: 'de 100', base: null }, grupo: null, datosClave: [], recuentos: [],
    experiencia: null, resumen: null, evaluado: null, bloques: [], enlaces: [], detalleTitulo: null, detalle: [],
    detallePie: null, anexo: null, aviso: null, textosEnCamino: false, nombreArchivo: 'x.pdf',
  }
}

interface Opciones {
  puedeMover?: boolean
  puedeContratar?: boolean
  /** El catálogo no llega nunca: no se sabe quién terminó. */
  sinCatalogo?: boolean
  ruta?: string
  fichaFalla?: boolean
}

function montar({ puedeMover = true, puedeContratar = true, sinCatalogo = false, ruta, fichaFalla = false }: Opciones = {}) {
  vi.mocked(verVacante).mockResolvedValue({
    id: 3,
    etapas: ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'].map((codigo) => ({
      codigo, nombre: codigo, descripcion: '…', fija: codigo === 'PERFIL_INTEGRAL',
    })),
  } as VacantePanel)
  vi.mocked(verVisorDeLaVacante).mockResolvedValue({
    vacanteId: 3, vacante: 'Analista', puesto: 'Analista', etapas: ['CV', 'EVALUACION', 'PRUEBA'],
    postulantes: PERSONAS.map((p, i) => ({
      postulacionId: p.id, puesto: i + 1, candidato: p.nombre, grupo: null,
      notaCv: 70, notaEvaluacion: null, notaPrueba: null,
    })),
  })
  vi.mocked(verInformesDelPostulante).mockImplementation(async (id) => ({
    postulacionId: id, candidato: null, informes: [{ etapa: 'CV', disponible: true, motivo: null, nota: 74 }],
  }))
  vi.mocked(verInforme).mockImplementation(async (id) => informe(id, PERSONAS.find((p) => p.id === id)!.nombre))
  vi.mocked(verCatalogos).mockImplementation(() => (sinCatalogo ? new Promise(() => {}) : Promise.resolve(CATALOGO)))
  vi.mocked(verRanking).mockResolvedValue({
    puedeMoverPostulacion: puedeMover,
    filas: PERSONAS.map(
      (p) => ({ postulacionId: p.id, candidato: p.nombre, estado: p.estado, estadoNombre: p.estadoNombre }) as FilaRanking,
    ),
  } as RankingVacante)
  vi.mocked(verFicha).mockImplementation(async (id) => {
    if (fichaFalla) throw new Error('Sin red')
    const p = PERSONAS.find((x) => x.id === id)!
    return {
      id, uuid: `u${id}`, candidato: p.nombre, correo: 'x@example.com', vacante: 'Analista',
      estado: p.estado, estadoNombre: p.estadoNombre, grupoPrioridad: null, motivoCierre: null,
      resultadoOrgulloso: null, enlaces: [], archivoCvId: null, creadoEn: '2026-12-01T10:00:00Z', movidoEn: null,
      puedeMoverPostulacion: puedeMover,
      pretensionDeclarada: id === 100 ? 'S/ 3 800' : null,
      porQueSinPretension: id === 100 ? null : 'La vacante no publicaba su sueldo.',
      porQueEsperaElPase: id === 100 ? 'Espera tu decisión: su nota quedó por debajo del pase.' : null,
      puedeContratar: puedeContratar && p.estado !== 'NO_CONTINUA',
    } as FichaPostulacion
  })
  vi.mocked(transicionar).mockResolvedValue(undefined)

  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[ruta ?? '/admin/vacantes/3/informes']}>
        <Routes>
          <Route path="/admin/vacantes/:id/informes" element={<VisorDeInformes />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const decidir = (nombre: string) => screen.findByRole('group', { name: `Decidir sobre ${nombre}` })

describe('descartar a la persona abierta', () => {
  it('solo se puede descartar: avanzar y contratar siguen en la ficha', async () => {
    montar()
    expect(within(await decidir('Carlos Mendoza')).getAllByRole('button').map((b) => b.textContent)).toEqual(['Descartar'])
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Marcar a Ana Torres' }))
    expect(screen.queryByRole('button', { name: /Avanzar/ })).toBeNull()
    expect(screen.getByLabelText('Motivo (opcional)')).toBeTruthy()
  })

  it('la cabecera dice su estado, lo que pide y por qué espera', async () => {
    montar()
    await decidir('Carlos Mendoza')
    expect(screen.getByText('Prueba en revisión', { selector: 'span' })).toBeTruthy()
    expect(screen.getByText(/S\/ 3 800/)).toBeTruthy()
    expect(screen.getByText('Espera tu decisión: su nota quedó por debajo del pase.')).toBeTruthy()
  })

  it('«Descartar» manda NO_CONTINUA con el motivo, avisa y pasa a la siguiente', async () => {
    montar()
    fireEvent.click(within(await decidir('Carlos Mendoza')).getByRole('button', { name: 'Descartar' }))
    const ventana = await screen.findByRole('dialog', { name: 'Descartar a Carlos Mendoza' })
    expect(within(ventana).getByText(/le llega un correo/)).toBeTruthy()
    fireEvent.change(within(ventana).getByRole('textbox'), { target: { value: 'No llega al nivel' } })
    fireEvent.click(within(ventana).getByRole('button', { name: 'Descartar y avisarle' }))
    await waitFor(() => expect(transicionar).toHaveBeenCalledWith(100, 'NO_CONTINUA', 'No llega al nivel', true))
    expect(await screen.findByRole('heading', { level: 2, name: 'Ana Torres' })).toBeTruthy()
    expect(screen.getByText('Descartada. A Carlos Mendoza ya le salió el correo.')).toBeTruthy()
  })

  it('sin escribir motivo también: va el texto fijo que el backend exige', async () => {
    montar()
    fireEvent.click(within(await decidir('Carlos Mendoza')).getByRole('button', { name: 'Descartar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Descartar y avisarle' }))
    await waitFor(() => expect(transicionar).toHaveBeenCalledWith(100, 'NO_CONTINUA', 'Sin motivo escrito', true))
  })

  it('al pasar a la siguiente salta a quien ya terminó y respeta el buscador', async () => {
    montar({ ruta: '/admin/vacantes/3/informes?postulante=101' })
    await decidir('Ana Torres')
    await screen.findByRole('checkbox', { name: 'Marcar a Ana Torres' })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar postulante' }), { target: { value: 'u' } })
    fireEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Descartar y avisarle' }))
    // Lucía coincide pero ya terminó; Diego sigue pero no coincide; queda Eva Luna.
    expect(await screen.findByRole('heading', { level: 2, name: 'Eva Luna' })).toBeTruthy()
  })

  it('si la ficha no carga lo dice y deja reintentar', async () => {
    montar()
    await decidir('Carlos Mendoza')
    cleanup()
    montar({ fichaFalla: true })
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    await waitFor(() => expect(vi.mocked(verFicha).mock.calls.length).toBeGreaterThan(2))
  })

  it('a quien ya terminó se le ve el estado y no tiene acciones', async () => {
    montar({ ruta: '/admin/vacantes/3/informes?postulante=102' })
    expect(await screen.findByText('Ya terminó su recorrido: no queda nada que decidir.')).toBeTruthy()
    expect(screen.queryByRole('group', { name: /Decidir sobre/ })).toBeNull()
  })

  it('sin permiso de mover no hay botones ni casillas', async () => {
    montar({ puedeMover: false, puedeContratar: false })
    expect(await screen.findByText(/S\/ 3 800/)).toBeTruthy()
    expect(screen.queryByRole('group', { name: /Decidir sobre/ })).toBeNull()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByRole('button', { name: /Descargar PDF/ })).toBeTruthy()
  })

  it('sin catálogo no se sabe quién terminó, y no se ofrece nada', async () => {
    montar({ sinCatalogo: true })
    expect(await screen.findByText(/S\/ 3 800/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Descartar' })).toBeNull()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})

describe('descartar a varias a la vez', () => {
  it('quien ya terminó no lleva casilla y dice cómo acabó', async () => {
    montar()
    const lista = await screen.findByRole('complementary', { name: 'Postulantes de la vacante' })
    await within(lista).findByRole('checkbox', { name: 'Marcar a Carlos Mendoza' })
    expect(within(lista).getAllByRole('checkbox')).toHaveLength(4)
    expect(within(lista).queryByRole('checkbox', { name: 'Marcar a Lucía Paredes' })).toBeNull()
    expect(within(lista).getByText('No continúa')).toBeTruthy()
  })

  it('«Descartar…» abre la ventana con los nombres y descarta a cada una', async () => {
    montar()
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Marcar a Ana Torres' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Marcar a Diego Ramos' }))
    fireEvent.change(screen.getByPlaceholderText('Queda en el historial de cada una'), {
      target: { value: 'No siguen' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Descartar…' }))
    const ventana = await screen.findByRole('dialog', { name: 'Descartar a 2 personas' })
    expect(within(ventana).getByText('Ana Torres')).toBeTruthy()
    expect(within(ventana).getByText('Diego Ramos')).toBeTruthy()
    fireEvent.click(within(ventana).getByRole('button', { name: 'Descartar y avisar a 2' }))
    await waitFor(() => expect(transicionar).toHaveBeenCalledTimes(2))
    expect(transicionar).toHaveBeenCalledWith(101, 'NO_CONTINUA', 'No siguen', true)
    expect(transicionar).toHaveBeenCalledWith(103, 'NO_CONTINUA', 'No siguen', true)
  })

  it('una marca que el buscador esconde no cuenta, y la barra lo dice', async () => {
    montar()
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Marcar a Carlos Mendoza' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Marcar a Ana Torres' }))
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar postulante' }), { target: { value: 'ana' } })
    expect(screen.getByText('1 persona marcada · 1 fuera de vista por los filtros')).toBeTruthy()
  })
})
