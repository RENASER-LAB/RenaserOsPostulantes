/**
 * «Mis procesos» con una prueba del editor que quedó sin completar (V67, AC-11).
 *
 * El intento ya se cerró y la postulación espera a que el equipo cierre su proceso:
 * ni «Abrir prueba», ni «te toca a ti», ni una cosa pendiente en el titular.
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import type { MiPostulacion, PasoHistorial, VacantePublica } from '@/api/tipos'
import { otrasVacantes } from './Momentos'
import { olvidarLaGuia, useGuiaPedida } from '@/ui/notificaciones/guiaPedida'
import { Proceso } from './Proceso'
import { Procesos } from './Procesos'
import { Seguimiento } from './Seguimiento'

let lista: MiPostulacion[] = []
let historial: PasoHistorial[] = []
/** `undefined`: un backend sin la V93, que no manda el campo. */
let guiaVista: boolean | undefined = true
vi.mock('@/app/Sesion', () => ({ useSesion: () => ({ saludo: 'Ana' }) }))
// La guía de los avisos (V93) pregunta si ya se vio: aquí, todo por defecto.
vi.mock('@/api/portal', () => ({
  listarVacantes: vi.fn(async () => []),
  misPostulaciones: vi.fn(async () => lista),
  verPostulacion: vi.fn(async (uuid: string) => ({ resumen: lista.find((p) => p.uuid === uuid), historial })),
  misNotificaciones: vi.fn(async () => ({
    whatsapp: {
      disponible: true, estado: 'APAGADO', numero: '+51 987 654 321', comprobado: false,
      porBaja: false, bajaEn: null, cambioDeNumero: false,
    },
    correo: { activo: true, destino: 'ana@correo.pe' },
    portal: { activo: true },
    mensaje: { mostrar: false, situacion: 'PRIMERA_VEZ' },
    ...(guiaVista === undefined ? {} : { guiaVista }),
  })),
}))

import { listarVacantes, misNotificaciones } from '@/api/portal'

/** Lo que mira la campana: si «Mis procesos» pidió la guía. */
function Testigo() {
  return <p data-testid="guia">{useGuiaPedida() ? 'pedida' : 'no'}</p>
}

const enLaPrueba = (pruebaSinCompletar?: boolean): MiPostulacion => ({
  uuid: 'p1',
  vacante: 'Analista contable',
  empresa: 'Acme S.A.C.',
  estado: 'PRUEBA_TURNO_CANDIDATO',
  estadoNombre: 'Prueba: turno del candidato',
  grupoPrioridad: null,
  diasSinCambio: 0,
  creadoEn: '2026-09-20T15:00:00Z',
  instrumentoEtapaTecnica: 'PRUEBA_PROPIA',
  avisosSinLeer: 0,
  remuneracion: { tipo: 'OCULTA', min: null, max: null, moneda: null, texto: 'No publicado', actualizadaEn: null },
  miPretension: null,
  ...(pruebaSinCompletar === undefined ? {} : { pruebaSinCompletar }),
}) as MiPostulacion

function montarLista(ruta = '/procesos') {
  const datos = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={datos}>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/enviar" element={
            <Link to="/procesos" state={{ postulacionEnviada: 'nueva' }}>Enviar</Link>
          } />
          <Route path="/procesos" element={<Procesos />} />
          <Route path="/procesos/:uuid" element={<Proceso />} />
        </Routes>
        <Testigo />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  historial = []
  olvidarLaGuia()
  guiaVista = true
})

describe('el resultado de cada postulación', () => {
  const anuncio = (id: number, titulo: string, nombreEmpresa = 'Acme S.A.C.'): VacantePublica => ({
    id, titulo, nombreEmpresa, publicadaEn: '2026-02-0' + id + 'T00:00:00Z',
    descripcion: null, proposito: null, responsabilidades: null, requisitos: null,
    modalidad: null, horario: null, ubicacion: null, ciudad: null, requisitosObjetivos: [],
    remuneracion: enLaPrueba().remuneracion,
  })

  it('celebra la contratación y evita consultar el catálogo', async () => {
    vi.mocked(listarVacantes).mockClear()
    lista = [{ ...enLaPrueba(), estado: 'CONTRATADO' }]
    montarLista('/procesos/p1')
    expect(await screen.findByRole('heading', { name: /Felicidades.*Ana/ })).toBeTruthy()
    expect(screen.getByText(/Te contrataron para el puesto/).textContent).toContain('Analista contable en Acme')
    expect(screen.getByText(/Te contrataron para el puesto/).textContent).not.toContain('S.A.C..')
    expect(listarVacantes).not.toHaveBeenCalled()
  })

  it('ofrece vacantes abiertas si no continúa, manteniendo el recorrido', async () => {
    lista = [{ ...enLaPrueba(), estado: 'NO_CONTINUA' }]
    vi.mocked(listarVacantes).mockResolvedValueOnce([anuncio(1, 'Analista contable'), anuncio(2, 'Tesorería')])
    montarLista('/procesos/p1')
    const ofertas = await screen.findByRole('region', { name: 'Otras oportunidades' })
    const alternativa = await within(ofertas).findByRole('link', { name: /Tesorería/ })
    expect(alternativa.getAttribute('href')).toBe('/vacantes/2')
    expect(within(ofertas).queryByText('Analista contable')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Tu recorrido' })).toBeTruthy()
  })

  it('conserva el enlace al catálogo si falla la consulta de vacantes', async () => {
    lista = [{ ...enLaPrueba(), estado: 'NO_CONTINUA' }]
    vi.mocked(listarVacantes).mockRejectedValueOnce(new Error('sin red'))
    montarLista('/procesos/p1')
    expect(await screen.findByRole('heading', { name: 'Gracias por participar' })).toBeTruthy()
    const catalogo = await screen.findByRole('region', { name: 'Sigue buscando' })
    expect(within(catalogo).getByRole('link', { name: 'Ver todas las vacantes' }).getAttribute('href')).toBe('/vacantes')
  })

  it('distingue el cierre de la vacante de una decisión individual', async () => {
    vi.mocked(listarVacantes).mockClear()
    lista = [{ ...enLaPrueba(), estado: 'CERRADA' }]
    montarLista('/procesos/p1')
    expect(await screen.findByRole('heading', { name: 'Analista contable' })).toBeTruthy()
    expect(screen.queryByText('Gracias por participar')).toBeNull()
    expect(listarVacantes).not.toHaveBeenCalled()
  })

  it('ordena por fecha y evita los puestos repetidos o ya solicitados en esa empresa', () => {
    const vacantes = [
      anuncio(1, 'Compras'), anuncio(3, 'Ventas'), anuncio(2, 'Marketing'), anuncio(4, 'VENTAS'),
      anuncio(6, 'Analista contable', 'Otra empresa'), anuncio(5, 'Finanzas'), anuncio(7, 'Analista CONTABLE'),
    ]
    expect(otrasVacantes(vacantes, [enLaPrueba()]).map(v => v.id)).toEqual([6, 5, 4])
  })
})

describe('al volver del formulario de postulación', () => {
  it('mantiene la confirmación al abrir la guía y enlaza solo el código recién recibido', async () => {
    guiaVista = false
    lista = [enLaPrueba(), { ...enLaPrueba(), uuid: 'nueva', vacante: 'Analista de datos' }]
    montarLista('/enviar')
    const usuario = userEvent.setup()
    await usuario.click(screen.getByText('Enviar'))
    const guia = await screen.findByRole('button', { name: 'Cómo recibir avisos' })
    expect(screen.getByTestId('guia').textContent).toBe('no')
    await usuario.click(guia)
    await waitFor(() => expect(screen.getByTestId('guia').textContent).toBe('pedida'))
    expect(screen.getByRole('status').textContent).toContain('Analista de datos · Acme S.A.C.')
    expect(screen.getByRole('link', { name: 'Seguir mi postulación' }).getAttribute('href')).toBe('/procesos/nueva')
    await usuario.click(screen.getByRole('button', { name: /Pendientes/ }))
    expect(screen.queryByText('Postulación enviada')).toBeNull()
  })

  it('confirma sin enlazar otro proceso si el nuevo todavía no está en la lista', async () => {
    lista = [enLaPrueba()]
    montarLista('/enviar')
    await userEvent.setup().click(screen.getByText('Enviar'))
    await screen.findByRole('heading', { name: 'Mis procesos' })
    expect(screen.getByText('Postulación enviada')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Seguir mi postulación' })).toBeNull()
  })

  it('si el proceso ya terminó, ofrece consultar el resultado sin celebrar', async () => {
    lista = [{ ...enLaPrueba(), uuid: 'nueva', estado: 'NO_CONTINUA' }]
    const { container } = montarLista('/enviar')
    await userEvent.setup().click(screen.getByText('Enviar'))
    expect((await screen.findByRole('link', { name: 'Ver resultado' })).getAttribute('href')).toBe('/procesos/nueva')
    expect(container.querySelector('[data-escena="enviada"]')).toBeNull()
  })
})

describe('los avisos, fuera de «Mis procesos» (25/11/2026)', () => {
  it('ni botón «Notificaciones», ni línea de estado, ni mensaje flotante, ni tarjeta de WhatsApp en ningún proceso', async () => {
    lista = [enLaPrueba(false)]
    montarLista()

    expect(await screen.findByRole('heading', { level: 1, name: 'Mis procesos' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Notificaciones/ })).toBeNull()
    expect(screen.queryByText(/WhatsApp (activo|apagado)|Correo y portal|Esperando tu mensaje/)).toBeNull()
    expect(screen.queryByRole('dialog', { name: 'Avisos por WhatsApp' })).toBeNull()
    expect(screen.queryByText(/Recibe tus (novedades|avisos) por WhatsApp/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Escribir por WhatsApp/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Dejar de recibir' })).toBeNull()
  })
})

describe('la guía de los avisos (V93)', () => {
  it('con alguna postulación y la guía sin ver, «Mis procesos» la pide', async () => {
    guiaVista = false
    lista = [enLaPrueba(false)]
    montarLista()

    await waitFor(() => expect(screen.getByTestId('guia').textContent).toBe('pedida'))
  })

  it('ya vista, no la pide', async () => {
    lista = [enLaPrueba(false)]
    montarLista()

    await waitFor(() => expect(misNotificaciones).toHaveBeenCalled())
    await screen.findByRole('heading', { level: 1, name: 'Mis procesos' })
    expect(screen.getByTestId('guia').textContent).toBe('no')
  })

  it('sin postulaciones no pregunta ni la pide', async () => {
    guiaVista = false
    lista = []
    montarLista()

    expect(await screen.findByRole('heading', { level: 1, name: 'Mis procesos' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver vacantes abiertas' }).getAttribute('href')).toBe('/vacantes')
    expect(screen.queryByRole('group', { name: 'Filtrar postulaciones' })).toBeNull()
    expect(misNotificaciones).not.toHaveBeenCalled()
    expect(screen.getByTestId('guia').textContent).toBe('no')
  })

  it('contra un backend sin la V93 (sin el campo), no sale', async () => {
    guiaVista = undefined
    lista = [enLaPrueba(false)]
    montarLista()

    await waitFor(() => expect(misNotificaciones).toHaveBeenCalled())
    await screen.findByRole('heading', { level: 1, name: 'Mis procesos' })
    expect(screen.getByTestId('guia').textContent).toBe('no')
  })
})

describe('la prueba del editor que quedó sin completar', () => {
  it('la lista no la cuenta como pendiente ni ofrece abrirla', async () => {
    lista = [enLaPrueba(true)]
    montarLista()

    expect(await screen.findByRole('heading', { level: 1, name: 'Mis procesos' })).toBeTruthy()
    expect(screen.getByText('No tienes nada pendiente.')).toBeTruthy()
    expect(screen.getAllByText('Tu tiempo terminó y la prueba quedó sin completar').length).toBeGreaterThan(0)
    expect(screen.getAllByText('No tienes que hacer nada.').length).toBeGreaterThan(0)
    expect(screen.queryByText(/Tienes una tarea pendiente/)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Abrir prueba' })).toBeNull()
  })

  it('mientras la rinde, sigue siendo lo que le toca', async () => {
    lista = [enLaPrueba(false)]
    montarLista()

    expect(await screen.findByText('Tienes una tarea pendiente.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir prueba' })).toBeTruthy()
  })

  it('el recorrido del detalle dice que espera al equipo, sin botón', () => {
    render(
      <MemoryRouter>
        <Seguimiento postulacion={enLaPrueba(true)} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Tu tiempo terminó y la prueba quedó sin completar' })).toBeTruthy()
    expect(screen.getByText('No tienes que hacer nada.')).toBeTruthy()
    expect(screen.queryByText('Prueba del puesto habilitada')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Abrir prueba' })).toBeNull()
    expect(screen.getByText('Etapa en curso: en revisión del equipo.')).toBeTruthy()
  })

  it('el recorrido tiene un tramo por etapa de su vacante, en su orden, y llenan el ancho (V95, AC-13)', () => {
    const { container } = render(
      <MemoryRouter>
        <Seguimiento
          postulacion={{
            ...enLaPrueba(false),
            etapas: [
              { codigo: 'PERFIL_INTEGRAL', nombre: 'Perfil Integral de Preselección' },
              { codigo: 'SIMULACION', nombre: 'Simulación de trabajo' },
              { codigo: 'PRUEBA_PUESTO', nombre: 'Prueba del puesto' },
            ],
          }}
        />
      </MemoryRouter>,
    )

    const banda = container.querySelector('ol')!
    const tramos = Array.from(banda.querySelectorAll(':scope > li'))
    expect(tramos.map((t) => t.querySelector('p')?.textContent)).toEqual([
      'Tu perfil',
      'La simulación de trabajo',
      'La prueba del puesto',
    ])
    expect(banda.style.getPropertyValue('--tramos')).toBe('3')
    // En la prueba, con la simulación delante: las dos primeras quedan superadas.
    expect(screen.getAllByText('Etapa superada.')).toHaveLength(2)
  })
})

describe('seguimiento de postulaciones', () => {
  it('prioriza las tareas, filtra por estado y conserva la vista al volver del detalle', async () => {
    const usuario = userEvent.setup()
    lista = [
      { ...enLaPrueba(true), uuid: 'p2', vacante: 'Analista comercial' },
      { ...enLaPrueba(), uuid: 'p3', vacante: 'Auditor', estado: 'CONTRATADO' },
      enLaPrueba(),
    ]
    montarLista()

    const tarjetas = await screen.findAllByRole('article')
    expect(tarjetas).toHaveLength(3)
    expect(within(tarjetas[0]!).getByRole('link', { name: 'Abrir prueba' }).getAttribute('href'))
      .toBe('/procesos/p1/prueba')
    await usuario.click(screen.getByRole('button', { name: 'En espera 1' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.queryByRole('link', { name: 'Abrir prueba' })).toBeNull()
    await usuario.click(screen.getByText('Ver el recorrido completo'))
    expect(screen.getByRole('list', { name: 'Etapas de la postulación' })).toBeTruthy()
    await usuario.click(screen.getByRole('link', { name: /Ver el detalle de Analista comercial/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Analista comercial' })).toBeTruthy()
    expect(screen.getByText('Todavía no hay movimientos que mostrar.')).toBeTruthy()
    await usuario.click(screen.getByRole('link', { name: 'Volver a mis procesos' }))
    expect((await screen.findByRole('button', { name: 'En espera 1' })).getAttribute('aria-pressed')).toBe('true')
    await usuario.click(screen.getByRole('button', { name: 'Finalizadas 1' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Te damos la bienvenida')).toBeTruthy()
    await usuario.click(screen.getByRole('button', { name: 'Pendientes 1' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Abrir prueba' })).toBeTruthy()
  })

  it('distingue un filtro sin coincidencias de una cuenta sin postulaciones', async () => {
    const usuario = userEvent.setup()
    lista = [enLaPrueba()]
    montarLista('/procesos?vista=espera')
    expect((await screen.findByRole('status')).textContent).toBe('No tienes postulaciones en espera.')
    await usuario.click(screen.getByRole('button', { name: 'Ver todas las postulaciones' }))
    expect(screen.getByRole('article')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Todas 1' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('muestra el historial y las fechas de las etapas que la vacante eligió en su propio orden', async () => {
    lista = [{
      ...enLaPrueba(),
      etapas: [
        { codigo: 'PERFIL_INTEGRAL', nombre: 'Perfil' },
        { codigo: 'SIMULACION', nombre: 'Simulación' },
        { codigo: 'PRUEBA_PUESTO', nombre: 'Prueba' },
      ],
      remuneracion: {
        tipo: 'FIJA', min: 3000, max: null, moneda: 'PEN', texto: 'S/ 3 000',
        actualizadaEn: '2026-09-22T13:00:00Z',
      },
      miPretension: { monto: 3200, moneda: 'PEN', texto: 'S/ 3 200' },
    }]
    historial = [
      { estadoAnterior: null, estadoNuevo: 'POSTULADA', fueElSistema: true, ocurridaEn: lista[0]!.creadoEn },
      { estadoAnterior: 'SIMULACION_POR_CONFIRMAR', estadoNuevo: lista[0]!.estado, fueElSistema: false, ocurridaEn: '2026-09-21T15:00:00Z' },
    ]
    montarLista('/procesos/p1')

    const banda = await screen.findByRole('list', { name: 'Etapas de la postulación' })
    const etapas = within(banda).getAllByRole('listitem')
    expect(etapas).toHaveLength(3)
    expect(etapas[1]!.querySelector('time')).toBeNull()
    expect(etapas[2]!.getAttribute('aria-current')).toBe('step')
    expect(etapas[2]!.querySelector('time')?.dateTime).toBe(historial[1]!.ocurridaEn)
    const registro = screen.getByRole('region', { name: 'Cómo llegaste hasta aquí' })
    expect(within(registro).getAllByRole('listitem')).toHaveLength(2)
    expect(within(registro).getByText('Registrado por una persona')).toBeTruthy()
    expect(screen.getByText('S/ 3 000')).toBeTruthy()
    expect(screen.getByText('S/ 3 200')).toBeTruthy()
    expect(screen.getByText(/Actualizado el/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir prueba' })).toBeTruthy()
  })

  it('muestra el cierre de una vacante de una etapa sin acciones ni importes ficticios', async () => {
    lista = [{
      ...enLaPrueba(),
      estado: 'NO_CONTINUA',
      etapas: [{ codigo: 'PERFIL_INTEGRAL', nombre: 'Perfil' }],
    }]
    historial = [
      { estadoAnterior: null, estadoNuevo: 'POSTULADA', fueElSistema: true, ocurridaEn: lista[0]!.creadoEn },
      { estadoAnterior: 'POSTULADA', estadoNuevo: 'NO_CONTINUA', fueElSistema: false, ocurridaEn: '2026-09-21T15:00:00Z' },
    ]
    montarLista('/procesos/p1')

    const banda = await screen.findByRole('list', { name: 'Etapas de la postulación' })
    expect(within(banda).getAllByRole('listitem')).toHaveLength(1)
    expect(within(banda).getByText('El proceso terminó aquí.')).toBeTruthy()
    expect(screen.getByText('Gracias por participar')).toBeTruthy()
    expect(screen.getByText('La empresa no publica el sueldo')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Abrir prueba' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Retirar mi postulación' })).toBeNull()
  })
})
