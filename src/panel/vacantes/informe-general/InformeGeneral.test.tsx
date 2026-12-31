import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import {
  descargarInformeGeneral,
  generarInformeGeneral,
  verEntradaAlInformeGeneral,
  verInformeGeneral,
  type InformeGeneral,
} from '@/panel/api/informeGeneral'
import { guardarArchivo } from '@/panel/api/informes'
import { ErrorApi } from '@/panel/api/cliente'
import { rutas } from '@/rutas'
import { BotonInformeGeneral } from './BotonInformeGeneral'
import { PaginaDelInformeGeneral, personasDe } from './PaginaDelInformeGeneral'
import { juntos } from './LoEscrito'
import { TEXTOS, informe } from './informeDePrueba'

vi.mock('@/panel/api/informeGeneral', async (original) => ({
  ...(await original<typeof import('@/panel/api/informeGeneral')>()),
  verInformeGeneral: vi.fn(),
  verEntradaAlInformeGeneral: vi.fn(),
  generarInformeGeneral: vi.fn(),
  descargarInformeGeneral: vi.fn(),
}))
vi.mock('@/panel/api/informes', async (original) => ({
  ...(await original<typeof import('@/panel/api/informes')>()),
  guardarArchivo: vi.fn(),
}))

/** Radix mide y captura el puntero; jsdom no trae ninguna de las dos cosas. */
class SinMedidas {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', SinMedidas)
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.resetAllMocks()
})

const enElTelefono = () =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('760px'), media: q, addEventListener() {}, removeEventListener() {} }))

const Donde = () => <span data-testid="donde">{useLocation().search}</span>

function montar(ruta = '/admin/vacantes/3/informe-general') {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/admin/vacantes/:id/informe-general" element={<><PaginaDelInformeGeneral /><Donde /></>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const abrir = async (i: InformeGeneral = informe(), ruta?: string) => {
  vi.mocked(verInformeGeneral).mockResolvedValue(i)
  montar(ruta)
  await screen.findByRole('heading', { name: 'Informe general' })
}

const SIN_TEXTOS = { textos: null, generadoEn: null, generadoPor: null } as const
const parte = (nombre: string) => screen.getByRole('region', { name: nombre })
const fila = (tabla: HTMLElement, nombre: RegExp) =>
  within(within(tabla).getByRole('rowheader', { name: nombre }).closest('tr')!).getAllByRole('cell').map((c) => c.textContent)

describe('El informe general, generado', () => {
  it('AC-02 · dice de cuántos son, cuándo y quién lo generó, con la hora de Lima', async () => {
    await abrir()
    expect(screen.getByText(/Analista de Recursos Humanos\. Los 5 primeros de 8 calificados\./)).toBeTruthy()
    expect(screen.getByText('Generado el 30/12/2026 a las 14:32 por Lucía Paredes.')).toBeTruthy()
    expect(vi.mocked(verInformeGeneral)).toHaveBeenCalledWith(3, null)
  })

  it('pone a las personas en su orden, con su nota, lo que va debajo de ella y el enlace a sus informes', async () => {
    await abrir()
    const suyas = within(parte('Para decidir')).getAllByRole('listitem')
    expect(suyas.map((li) => within(li).getByRole('link').textContent)).toEqual([
      'Ana Torres Quispe', 'Bruno Salas Medina', 'Carla Huamán Ríos', 'Diego Paredes León', 'Elena Rojas Vidal'])
    expect(suyas[0]!.textContent).toContain('86,4Primer lugar')
    // AC-12
    expect(suyas[1]!.textContent).toContain('84,1Casi empata con Ana, a 2,3 puntos')
    expect(suyas[2]!.textContent).toContain('79,43 de 4 etapas')
    expect(within(suyas[1]!).getByRole('link').getAttribute('href')).toBe('/admin/vacantes/3/informes?postulante=12')
  })

  it('AC-06 · la etapa que falta dice «Aún sin nota», nunca 0, y se avisa arriba', async () => {
    await abrir()
    const decidir = within(parte('Para decidir'))
    expect(decidir.getByText('A Carla le falta la Validación; su lugar puede cambiar.')).toBeTruthy()
    const elena = decidir.getAllByRole('listitem')[4]!
    expect(within(elena).getAllByRole('img').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Perfil Integral: 90', 'Prueba del puesto: Aún sin nota', 'Simulación: Aún sin nota', 'Validación: Aún sin nota'])
    expect(fila(parte('Lado a lado'), /^Validación/)).toEqual(['88', '82', 'Aún sin nota', 'Aún sin nota', 'Aún sin nota'])
  })

  it('los riesgos críticos y los requisitos que no cumple salen en rojo, arriba y en la tabla', async () => {
    await abrir()
    const diego = within(parte('Para decidir')).getAllByRole('listitem')[3]!
    expect(diego.textContent).toContain('Las fechas de su último empleo no coinciden')
    expect(diego.textContent).toContain('No cumple: Disponibilidad para viajar')
    const tabla = parte('Lado a lado')
    expect(fila(tabla, /^Lo más riesgoso/)[3]).toBe('Riesgo crítico. Las fechas de su último empleo no coinciden')
    expect(fila(tabla, /^Lo más riesgoso/)[4]).toBe('Ninguno encontrado')
    expect(fila(tabla, /^Requisitos/)).toEqual(['Los marcó todos', 'Los marcó todos', 'Los marcó todos',
      'No cumple: Disponibilidad para viajar', 'Los marcó todos'])
    expect(fila(tabla, /^Por verificar/)).toEqual(['1 punto', '1 punto', '1 punto', '1 punto', '0 puntos'])
  })

  it('en la ponderada solo se marca la mejor entre quienes tienen todas las etapas', async () => {
    await abrir()
    const celdas = within(within(parte('Lado a lado')).getByRole('rowheader', { name: /^Nota ponderada/ }).closest('tr')!).getAllByRole('cell')
    expect(celdas.map((c) => /mejor/.test(c.className))).toEqual([true, false, false, false, false])
    expect(celdas[4]!.textContent).toBe('90,01 de 4 etapas')
  })

  it('la pretensión sale solo a quien puede verla, y dice que no va en el PDF', async () => {
    await abrir()
    expect(fila(parte('Lado a lado'), /^Pretensión/)[1]).toBe('Sin dato')
    expect(screen.getByText('No sale en el PDF')).toBeTruthy()
    cleanup()
    await abrir(informe({ vePretension: false }))
    expect(within(parte('Lado a lado')).queryByRole('rowheader', { name: /^Pretensión/ })).toBeNull()
  })

  it('criterio por criterio: empieza por la etapa más avanzada y abre el porqué de cada nota', async () => {
    await abrir()
    const criterios = parte('Criterio por criterio')
    const etapas = within(criterios).getAllByRole('radio')
    // La Simulación no tiene criterios guardados: no se ofrece.
    expect(etapas.map((b) => b.textContent)).toEqual(['Validación', 'Prueba', 'CV'])
    fireEvent.click(etapas[1]!)
    const presupuesto = within(criterios).getByRole('button', { name: /^Presupuesto/ })
    expect(presupuesto.textContent).toContain('45 puntos de diferencia')
    expect(fila(criterios, /^Presupuesto/)).toEqual(['60', '23 / 25 ✎', '95', '50', 'Aún sin nota'])
    expect(fila(criterios, /^Costos/)).toEqual(['Otra versión', 'Otra versión', '80', '65', 'Otra versión'])

    fireEvent.click(presupuesto)
    expect(presupuesto.getAttribute('aria-expanded')).toBe('true')
    expect(within(criterios).getByText('Explicación de la nota 90.')).toBeTruthy()
    expect(within(criterios).getByText('✎ Ajustada a mano: Se corrigió una suma')).toBeTruthy()
    fireEvent.click(within(criterios).getByRole('button', { name: /^Plan de trabajo/ }))
    expect(within(criterios).getByText('El porqué está en su informe.')).toBeTruthy()
    expect(presupuesto.getAttribute('aria-expanded')).toBe('false')
    // Al cambiar de etapa se cierra; pulsar la que ya está no la quita.
    fireEvent.click(etapas[2]!)
    fireEvent.click(etapas[2]!)
    expect(within(criterios).getByRole('button', { name: /^Resultados demostrables/ }).getAttribute('aria-expanded')).toBe('false')
  })

  it('uno frente al siguiente: se elige la pareja, y lo que no hay no sale', async () => {
    await abrir()
    const frente = parte('Uno frente al siguiente')
    expect(within(frente).getByText('En qué es mejor Bruno')).toBeTruthy()
    fireEvent.click(within(frente).getByRole('button', { name: /^Bruno y Carla/ }))
    expect(await within(frente).findByText('Bruno ya pasó la validación.')).toBeTruthy()
    await waitFor(() => expect(within(frente).queryByText('Qué cambiaría el orden')).toBeNull())
  })

  it('prioridades, respuestas completas y guía de entrevista', async () => {
    await abrir()
    const importa = parte('Según lo que más te importe')
    expect(within(importa).getAllByRole('listitem')[1]!.textContent).toContain('Si necesitas orden en los costosCarlava 3.º')

    const respuestas = parte('La misma pregunta, distintas respuestas')
    expect(within(respuestas).getAllByRole('article')).toHaveLength(4)
    expect(within(respuestas).getByText('Elena todavía no responde la prueba.')).toBeTruthy()
    fireEvent.click(within(respuestas).getByRole('radio', { name: 'Pregunta 2' }))
    expect(within(respuestas).getByText('Carla, Diego y Elena todavía no responden la prueba.')).toBeTruthy()

    const guia = parte('Guía de entrevista')
    expect(within(guia).getByText('Las mismas para todos')).toBeTruthy()
    // Elena no tiene preguntas propias: no se ofrece un hueco.
    expect(within(guia).getAllByRole('button').map((b) => b.textContent)).toEqual(['Ana', 'Bruno', 'Carla', 'Diego'])
    fireEvent.click(within(guia).getByRole('button', { name: 'Diego' }))
    expect(within(guia).getByText('¿Qué fechas son las correctas?')).toBeTruthy()
  })

  it('el índice lleva a cada parte, y no nombra las que no están', async () => {
    await abrir(informe({ preguntas: [], textos: { ...TEXTOS, prioridades: [], paraTodos: [], porPersona: [[], [], [], [], []] } }))
    const indice = within(screen.getByRole('navigation', { name: 'Partes del informe' }))
    expect(indice.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Para decidir', 'Lado a lado', 'Criterio por criterio', 'Uno frente al siguiente'])
    fireEvent.click(indice.getByRole('button', { name: 'Lado a lado' }))
    expect(vi.mocked(Element.prototype.scrollIntoView)).toHaveBeenCalledWith({ behavior: 'smooth' })
    expect(screen.queryByRole('region', { name: 'Guía de entrevista' })).toBeNull()
  })

  it('AC-05 · solo CV: una etapa, sin ponderada aparte, sin selector y sin nombrar lo demás', async () => {
    const base = informe()
    await abrir(informe({
      soloCv: true,
      preguntas: [],
      avisos: [],
      etapas: [{ codigo: 'PERFIL_INTEGRAL', nombre: 'CV', corto: 'CV', peso: 'es la única etapa', pesa: true }],
      criterios: base.criterios.slice(-1).map((c) => ({ ...c, etapa: 'PERFIL_INTEGRAL' })),
      personas: base.personas.slice(0, 2).map((p) => ({ ...p, notas: [p.notas[0]!] })),
      calificados: 2,
      textos: { ...TEXTOS, duelos: TEXTOS.duelos.slice(0, 1) },
    }))
    expect(screen.getByText(/Los 2 calificados\./)).toBeTruthy()
    expect(within(parte('Lado a lado')).queryByRole('rowheader', { name: /^Nota ponderada/ })).toBeNull()
    expect(within(parte('Criterio por criterio')).queryByRole('radio')).toBeNull()
    expect(document.body.textContent).not.toMatch(/evaluación|la prueba|Prueba del puesto/)
    // Con dos personas hay una sola pareja: se dice la ventaja sin botones para elegir.
    expect(within(parte('Uno frente al siguiente')).queryByRole('button')).toBeNull()
    expect(within(parte('Uno frente al siguiente')).getByText('Casi empatados · 2,3 puntos')).toBeTruthy()
  })

  it('sin pesos en la vacante no se inventa una ponderada y las barras son de todas las etapas', async () => {
    const base = informe()
    await abrir(informe({
      etapas: base.etapas.map((e) => ({ ...e, peso: null, pesa: false })),
      personas: base.personas.map((p) => ({ ...p, ponderada: null, ponderadaValor: null })),
    }))
    expect(within(parte('Lado a lado')).queryByRole('rowheader', { name: /^Nota ponderada/ })).toBeNull()
    expect(within(within(parte('Para decidir')).getAllByRole('listitem')[0]!).getAllByRole('img')).toHaveLength(5)
  })
})

describe('Generar', () => {
  it('AC-07 · sin generar se ven la tabla y los criterios, y no se pide nada a la IA', async () => {
    await abrir(informe({ estado: 'SIN_GENERAR', ...SIN_TEXTOS }))
    expect(parte('Lado a lado')).toBeTruthy()
    expect(parte('Criterio por criterio')).toBeTruthy()
    expect(screen.getByText('Lo que falta escribir')).toBeTruthy()
    // Sin la línea de la IA, lo más fuerte de cada persona.
    expect(within(parte('Para decidir')).getAllByText('Convierte datos sueltos en un plan con fechas y responsables.')).toHaveLength(5)
    expect((screen.getByRole('button', { name: 'Descargar PDF' }) as HTMLButtonElement).disabled).toBe(true)
    expect(generarInformeGeneral).not.toHaveBeenCalled()
  })

  it('AC-08 · al pulsar se escribe, se puede salir y los textos llegan solos', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    await abrir(informe({ estado: 'SIN_GENERAR', ...SIN_TEXTOS }))
    vi.mocked(generarInformeGeneral).mockResolvedValue(informe({ estado: 'ESCRIBIENDO', ...SIN_TEXTOS }))
    vi.mocked(verInformeGeneral).mockResolvedValue(informe({ estado: 'ESCRIBIENDO', ...SIN_TEXTOS }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Generar informe' })[0]!)

    expect(await screen.findByText('Escribiendo la comparación…')).toBeTruthy()
    expect(generarInformeGeneral).toHaveBeenCalledWith(3, null)
    expect(screen.getByText('Puedes salir de esta página. El informe se guarda al terminar.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Generar informe' })).toBeNull()
    expect((screen.getByRole('button', { name: 'Cambiar personas' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('Leyendo notas y respuestas…')).toBeTruthy()
    await vi.advanceTimersByTimeAsync(8_000)
    expect(await screen.findByText('Comparando a cada uno con el siguiente…')).toBeTruthy()

    vi.mocked(verInformeGeneral).mockResolvedValue(informe())
    await vi.advanceTimersByTimeAsync(4_500)
    expect(await screen.findByText(TEXTOS.porQueVaPrimero!)).toBeTruthy()
    expect(generarInformeGeneral).toHaveBeenCalledTimes(1)
  })

  it('si ya se estaba escribiendo el de otras personas, lleva a ese', async () => {
    const otras = [informe().personas[0]!, informe().personas[2]!]
    const elOtro = informe({ estado: 'ESCRIBIENDO', ...SIN_TEXTOS, sonLosPrimeros: false, personas: otras })
    vi.mocked(verInformeGeneral).mockImplementation(async (_, personas) =>
      personas ? elOtro : informe({ estado: 'SIN_GENERAR', ...SIN_TEXTOS }))
    vi.mocked(generarInformeGeneral).mockResolvedValue(elOtro)
    montar()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Generar informe' }))[0]!)
    await waitFor(() => expect(screen.getByTestId('donde').textContent).toBe('?personas=11%2C13'))
    expect(screen.getByText(/2 personas elegidas de 8 calificados\./)).toBeTruthy()
  })

  it('AC-11 · desactualizado: dice qué cambió, conserva los textos y ofrece volver a generar', async () => {
    await abrir(informe({ cambios: ['La prueba de Ana pasó de 89 a 79.', 'Ahora Bruno va antes que Ana.'] }))
    const aviso = screen.getByRole('status')
    expect(aviso.textContent).toContain('Desactualizado. La prueba de Ana pasó de 89 a 79. Ahora Bruno va antes que Ana. Los textos siguen siendo los de antes.')
    expect(screen.getByText(TEXTOS.porQueVaPrimero!)).toBeTruthy()
    vi.mocked(generarInformeGeneral).mockResolvedValue(informe())
    fireEvent.click(within(aviso).getByRole('button', { name: 'Volver a generar' }))
    await waitFor(() => expect(generarInformeGeneral).toHaveBeenCalledTimes(1))
  })

  it('AC-17 · si la IA falló, lo dice, deja reintentar y la comparación sigue a la vista', async () => {
    await abrir(informe({ estado: 'ERROR', motivo: 'No se pudo terminar de escribir.', ...SIN_TEXTOS }))
    const aviso = screen.getByRole('alert')
    expect(aviso.textContent).toContain('No se pudo escribir la comparación. No se pudo terminar de escribir. Las notas de abajo están completas; solo faltan los textos.')
    expect(parte('Lado a lado')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Generar informe' })).toBeNull()

    // Sin cupo, el backend rechaza el pedido: se dice por qué, en el mismo sitio.
    vi.mocked(generarInformeGeneral).mockRejectedValue(new ErrorApi(409, 'La empresa llegó a su tope de IA de este mes.'))
    fireEvent.click(within(aviso).getByRole('button', { name: 'Reintentar' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('La empresa llegó a su tope de IA de este mes.'))
  })

  it('AC-17 · si falla al volver a generar, los textos de antes siguen y hay un solo botón', async () => {
    await abrir(informe({ motivo: 'No se pudo terminar de escribir.', cambios: ['Ahora Bruno va antes que Ana.'] }))
    expect(screen.getByRole('alert').textContent).toContain('No se pudo volver a escribir la comparación.')
    expect(screen.queryByRole('button', { name: 'Volver a generar' })).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Reintentar' })).toHaveLength(1)
    expect(screen.getByText(TEXTOS.porQueVaPrimero!)).toBeTruthy()
  })

  it('si ya no quedan dos en el proceso, no se puede volver a generar', async () => {
    await abrir(informe({ cambios: ['Bruno ya no continúa en el proceso.'], paraGenerar: [11] }))
    expect((screen.getByRole('button', { name: 'Volver a generar' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('Cambiar personas', () => {
  const abrirElDialogo = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar personas' }))
    return within(await screen.findByRole('dialog', { name: 'Cambiar personas' }))
  }

  it('AC-13 · con cinco no cabe otra; quitar a una deja poner a la séptima, y no usa la IA', async () => {
    await abrir()
    const dialogo = await abrirElDialogo()
    const gina = dialogo.getByRole('checkbox', { name: /Gina Vela Soto/ }) as HTMLButtonElement
    expect(dialogo.getByRole('status').textContent).toBe('5 de 5')
    expect(gina.disabled).toBe(true)
    expect((dialogo.getByRole('button', { name: 'Comparar' }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(dialogo.getByRole('checkbox', { name: /Elena Rojas Vidal/ }))
    expect(dialogo.getByRole('status').textContent).toBe('4 de 5')
    fireEvent.click(gina)
    fireEvent.click(dialogo.getByRole('button', { name: 'Comparar' }))
    await waitFor(() => expect(verInformeGeneral).toHaveBeenLastCalledWith(3, [11, 12, 13, 14, 17]))
    expect(screen.getByTestId('donde').textContent).toBe('?personas=11%2C12%2C13%2C14%2C17')
    expect(generarInformeGeneral).not.toHaveBeenCalled()
  })

  it('AC-13 · no deja menos de dos, y «Volver a los 5 primeros» deshace los cambios', async () => {
    const elegidas = informe({ sonLosPrimeros: false, paraGenerar: [11, 13], personas: [informe().personas[0]!, informe().personas[2]!] })
    await abrir(elegidas, '/admin/vacantes/3/informe-general?personas=11,13')
    expect(verInformeGeneral).toHaveBeenCalledWith(3, [11, 13])
    const dialogo = await abrirElDialogo()
    fireEvent.click(dialogo.getByRole('checkbox', { name: /Carla/ }))
    expect((dialogo.getByRole('button', { name: 'Comparar' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(dialogo.getByRole('button', { name: 'Volver a los 5 primeros' }))
    expect(dialogo.getByRole('status').textContent).toBe('5 de 5')
    fireEvent.click(dialogo.getByRole('button', { name: 'Comparar' }))
    await waitFor(() => expect(screen.getByTestId('donde').textContent).toBe(''))
    expect(verInformeGeneral).toHaveBeenLastCalledWith(3, null)
  })

  it('cancelar no cambia nada, y al volver a abrir no queda lo marcado', async () => {
    await abrir()
    let dialogo = await abrirElDialogo()
    fireEvent.click(dialogo.getByRole('checkbox', { name: /Elena/ }))
    fireEvent.click(dialogo.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    dialogo = await abrirElDialogo()
    expect(dialogo.getByRole('status').textContent).toBe('5 de 5')
    expect(verInformeGeneral).toHaveBeenCalledTimes(1)
  })

  it('con dos calificados no hay a quién cambiar', async () => {
    await abrir(informe({ candidatos: informe().candidatos.slice(0, 2) }))
    expect((screen.getByRole('button', { name: 'Cambiar personas' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('una dirección con alguien que no está entre los calificados vuelve a los primeros', async () => {
    vi.mocked(verInformeGeneral).mockImplementation(async (_, personas) => {
      if (personas) throw new ErrorApi(400, 'Alguna de esas personas no está calificada.')
      return informe()
    })
    montar('/admin/vacantes/3/informe-general?personas=11,99')
    expect(await screen.findByText(/Los 5 primeros de 8 calificados/)).toBeTruthy()
    expect(screen.getByTestId('donde').textContent).toBe('')
  })

  it('lee de la dirección solo números', () => {
    expect(personasDe(null)).toBeNull()
    expect(personasDe('')).toBeNull()
    expect(personasDe('hola,-3,1.5')).toBeNull()
    expect(personasDe('11,x,12')).toEqual([11, 12])
  })
})

describe('Descargar', () => {
  const elegirEnElMenu = async (opcion: RegExp) => {
    fireEvent.keyDown(screen.getByRole('button', { name: 'Descargar PDF' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: opcion }))
  }

  it('AC-14 y AC-15 · «Completo» o «Solo la comparación», del grupo que se está viendo', async () => {
    const archivo = { contenido: new Blob(['%PDF']), nombre: 'Informe general - Analista - 2026-12-30.pdf' }
    vi.mocked(descargarInformeGeneral).mockResolvedValue(archivo)
    await abrir()
    await elegirEnElMenu(/^Completo/)
    await waitFor(() => expect(guardarArchivo).toHaveBeenCalledWith(archivo, 'Informe general.pdf'))
    expect(descargarInformeGeneral).toHaveBeenCalledWith(3, null, 'completo')
    cleanup()

    const dos = informe({ sonLosPrimeros: false, personas: informe().personas.slice(0, 2) })
    await abrir(dos, '/admin/vacantes/3/informe-general?personas=11,12')
    await elegirEnElMenu(/^Solo la comparación/)
    await waitFor(() => expect(descargarInformeGeneral).toHaveBeenLastCalledWith(3, [11, 12], 'comparacion'))
  })

  it('si no se puede preparar, lo dice', async () => {
    vi.mocked(descargarInformeGeneral).mockRejectedValue(new ErrorApi(500, 'El sistema tuvo un problema.'))
    await abrir()
    await elegirEnElMenu(/^Completo/)
    expect((await screen.findByRole('alert')).textContent).toBe('El sistema tuvo un problema.')
    expect(guardarArchivo).not.toHaveBeenCalled()
  })
})

describe('En el teléfono', () => {
  it('AC-19 · compara a dos, las que se elijan, con la diferencia entre ellas', async () => {
    enElTelefono()
    await abrir()
    const cabeceras = () =>
      within(parte('Lado a lado')).getAllByRole('columnheader').map((c) => c.textContent)
    expect(cabeceras()).toEqual(['1.ºAna', '2.ºBruno'])
    fireEvent.change(screen.getByRole('combobox', { name: 'con' }), { target: { value: '3' } })
    expect(cabeceras()).toEqual(['1.ºAna', '4.ºDiego'])
    // Elegir a quien ya está al otro lado las intercambia; las columnas siguen en su orden.
    fireEvent.change(screen.getByRole('combobox', { name: 'Comparar a' }), { target: { value: '3' } })
    expect((screen.getByRole('combobox', { name: 'con' }) as HTMLSelectElement).value).toBe('0')
    expect(cabeceras()).toEqual(['1.ºAna', '4.ºDiego'])

    const criterios = parte('Criterio por criterio')
    fireEvent.click(within(criterios).getByRole('radio', { name: 'Prueba' }))
    const filas = within(criterios).getAllByRole('rowheader')
    expect(filas.map((f) => f.textContent)).toEqual([
      'Plan de trabajo20 puntos de diferencia', 'Presupuesto10 puntos de diferencia', 'CostosVersión 20 puntos de diferencia'])
    fireEvent.click(within(filas[1]!).getByRole('button'))
    expect(within(criterios).getByText('Explicación de la nota 60.').textContent).toBe('Ana. Explicación de la nota 60.')
  })

  it('si a ninguna de las dos le toca esa etapa, sus filas dicen «Aún sin nota»', async () => {
    enElTelefono()
    await abrir()
    fireEvent.change(screen.getByRole('combobox', { name: 'Comparar a' }), { target: { value: '3' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'con' }), { target: { value: '4' } })
    expect(fila(parte('Criterio por criterio'), /^Cumple lo acordado/)).toEqual(['Aún sin nota', 'Aún sin nota'])
  })

  it('con dos personas no hace falta elegir', async () => {
    enElTelefono()
    await abrir(informe({ personas: informe().personas.slice(0, 2) }))
    expect(screen.queryByRole('combobox')).toBeNull()
  })
})

describe('Cuando no se puede abrir', () => {
  it('dice lo que contesta el servidor y deja volver', async () => {
    vi.mocked(verInformeGeneral).mockRejectedValue(new ErrorApi(409, 'Hacen falta al menos dos postulantes calificados.'))
    montar()
    expect((await screen.findByRole('alert')).textContent).toBe('Hacen falta al menos dos postulantes calificados.')
    expect(screen.getByRole('link', { name: /Volver a Informes/ }).getAttribute('href')).toBe('/admin/vacantes/3/informes')
  })
})

describe('El botón de entrada', () => {
  const montarBoton = (entrada: { puedeVerlo: boolean; calificados: number }) => {
    vi.mocked(verEntradaAlInformeGeneral).mockResolvedValue(entrada)
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <BotonInformeGeneral vacanteId={3} />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it('AC-01 · lleva al informe general de la vacante', async () => {
    montarBoton({ puedeVerlo: true, calificados: 2 })
    expect((await screen.findByRole('link', { name: 'Informe general' })).getAttribute('href')).toBe(rutas.adminInformeGeneral(3))
  })

  it('con menos de dos calificados sale desactivado y dice por qué', async () => {
    montarBoton({ puedeVerlo: true, calificados: 1 })
    const boton = (await screen.findByRole('button', { name: 'Informe general' })) as HTMLButtonElement
    expect(boton.disabled).toBe(true)
    expect(document.getElementById(boton.getAttribute('aria-describedby')!)!.textContent).toBe(
      'Hacen falta al menos dos postulantes calificados')
  })

  it('AC-18 · a quien no puede verlo no le sale', async () => {
    montarBoton({ puedeVerlo: false, calificados: 0 })
    await waitFor(() => expect(verEntradaAlInformeGeneral).toHaveBeenCalled())
    await Promise.resolve()
    expect(screen.queryByText('Informe general')).toBeNull()
  })
})

it('une los nombres como se dicen', () => {
  expect(juntos(['Ana'])).toBe('Ana')
  expect(juntos(['Ana', 'Bruno'])).toBe('Ana y Bruno')
  expect(juntos(['Ana', 'Bruno', 'Carla'])).toBe('Ana, Bruno y Carla')
})
