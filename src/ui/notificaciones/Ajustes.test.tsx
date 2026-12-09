/**
 * «Ajustes de avisos» (V92; la tuerca de la campana desde el 25/11/2026): la ventana con los
 * tres canales, lo que la guía le pide (abrir y activar, abrir en el número) y el puntito de
 * la tuerca. Desde el 09/12/2026 WhatsApp se enciende siempre con un clic y sin abrir ningún
 * chat (spec whatsapp-con-un-interruptor): los seis estados de su «Referencia visual» y
 * «¿Tienes dudas?», con sus textos.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRef } from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { ErrorApi } from '@/api/cliente'
import type { Notificaciones, WhatsappDeLaCuenta } from '@/api/tipos'
import {
  CLAVE_NOTIFICACIONES,
  CONFIRMACION_ENVIADA,
  CONSENTIMIENTO_WHATSAPP_CUENTA,
  diaCorto,
  NO_SE_PUDO_ACTIVAR,
  VentanaDeAjustes,
  whatsappPorActivar,
  type ManejoDeAjustes,
} from './Ajustes'

vi.mock('@/api/portal', () => ({
  misNotificaciones: vi.fn(),
  activarWhatsapp: vi.fn(),
  apagarWhatsapp: vi.fn(),
  cambiarNotificaciones: vi.fn(),
  cambiarCelular: vi.fn(),
}))

import { activarWhatsapp, apagarWhatsapp, cambiarCelular, cambiarNotificaciones, misNotificaciones } from '@/api/portal'

const NUMERO = '+51 987 654 321'

function whatsapp(cambios: Partial<WhatsappDeLaCuenta> = {}): WhatsappDeLaCuenta {
  return {
    disponible: true,
    estado: 'APAGADO',
    numero: NUMERO,
    comprobado: false,
    porBaja: false,
    bajaEn: null,
    cambioDeNumero: false,
    ...cambios,
  }
}

function notificaciones(
  wa: Partial<WhatsappDeLaCuenta> = {},
  otras: Partial<Omit<Notificaciones, 'whatsapp'>> = {},
): Notificaciones {
  return {
    whatsapp: whatsapp(wa),
    correo: { activo: true, destino: 'lucia.paredes@correo.com' },
    portal: { activo: true },
    mensaje: { mostrar: false, situacion: 'PRIMERA_VEZ' },
    guiaVista: true,
    ...otras,
  }
}

/** Lo que hace la campana con la ventana: abrirla, o abrirla y activar, o en el número. */
function Mandos({ alVolver }: { alVolver: () => void }) {
  const ajustes = useRef<ManejoDeAjustes>(null)
  return (
    <>
      <button type="button" onClick={() => ajustes.current?.abrir()}>
        Tuerca
      </button>
      <button type="button" onClick={() => ajustes.current?.abrirYActivar()}>
        Activar desde la guía
      </button>
      <button type="button" onClick={() => ajustes.current?.abrirEnElNumero()}>
        Al número desde la guía
      </button>
      <VentanaDeAjustes ref={ajustes} alVolverALosAvisos={alVolver} />
    </>
  )
}

function montar(datos: Notificaciones, { yaCargados = false, alVolver = vi.fn() } = {}) {
  vi.mocked(misNotificaciones).mockResolvedValue(datos)
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // Desde la guía los datos ya están: los pidió la campana para decidir qué paso enseñar.
  if (yaCargados) cache.setQueryData(CLAVE_NOTIFICACIONES, datos)
  render(
    <QueryClientProvider client={cache}>
      <MemoryRouter>
        <Mandos alVolver={alVolver} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { cache, alVolver }
}

const dialogo = () => document.querySelector('dialog') as HTMLDialogElement

/** Abre la ventana con la tuerca y devuelve su contenido, ya cargado. */
async function abrirLaVentana() {
  fireEvent.click(screen.getByRole('button', { name: 'Tuerca' }))
  const ventana = within(dialogo())
  await ventana.findByRole('switch', { name: 'Notificaciones por correo' })
  return ventana
}

const CHAT_DE_DUDAS = 'https://wa.me/51928439930?text=Hola%2C%20tengo%20una%20duda%20sobre%20mi%20postulaci%C3%B3n'

/** Encendido, como lo devuelve el backend: el número entero y el chat de «¿Tienes dudas?». */
const encendido = (cambios: Partial<WhatsappDeLaCuenta> = {}) =>
  notificaciones({ estado: 'ACTIVO', comprobado: true, chatDeDudas: CHAT_DE_DUDAS, ...cambios })

beforeEach(() => {
  // jsdom todavía no implementa `showModal` ni `close` de `<dialog>`.
  const prototipo = window.HTMLDialogElement.prototype
  if (typeof prototipo.showModal !== 'function') {
    prototipo.showModal = function abrir(this: HTMLDialogElement) {
      this.open = true
    }
    prototipo.close = function cerrar(this: HTMLDialogElement) {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
})
afterEach(cleanup)

describe('el puntito de la tuerca', () => {
  it('sale cuando WhatsApp se puede activar: apagado, sin número, por BAJA o con número nuevo', () => {
    expect(whatsappPorActivar(notificaciones())).toBe(true)
    expect(whatsappPorActivar(notificaciones({ estado: 'SIN_NUMERO', numero: null }))).toBe(true)
    expect(whatsappPorActivar(notificaciones({ porBaja: true, comprobado: true }))).toBe(true)
    expect(whatsappPorActivar(notificaciones({ cambioDeNumero: true }))).toBe(true)
  })

  it('no sale con WhatsApp encendido, sin la beta, ni sin datos', () => {
    expect(whatsappPorActivar(encendido())).toBe(false)
    expect(whatsappPorActivar(notificaciones({ disponible: false }))).toBe(false)
    expect(whatsappPorActivar(undefined)).toBe(false)
  })

  it('la fecha de la BAJA se lee por partes: un día suelto no cae en el anterior', () => {
    expect(diaCorto('2026-11-12')).toBe('12 nov')
    expect(diaCorto('2026-09-01')).toBe('1 set')
    expect(diaCorto(null)).toBeNull()
  })
})

describe('la ventana', () => {
  it('se llama «Ajustes de avisos», vale para todos sus procesos y no pide nada hasta abrirse', async () => {
    montar(notificaciones())
    expect(misNotificaciones).not.toHaveBeenCalled()

    const ventana = await abrirLaVentana()

    expect(dialogo().open).toBe(true)
    expect(ventana.getByRole('heading', { name: 'Ajustes de avisos' })).toBeTruthy()
    expect(ventana.getByText('Para todos tus procesos.')).toBeTruthy()
    expect(misNotificaciones).toHaveBeenCalledTimes(1)
  })

  it('ya no lleva la línea final «Te avisamos cuando cambia tu proceso…»', async () => {
    montar(encendido())
    const ventana = await abrirLaVentana()

    expect(ventana.queryByText(/Te avisamos cuando cambia tu proceso/)).toBeNull()
    expect(ventana.queryByText(/Nunca publicidad/)).toBeNull()
  })

  it('la × la cierra; en el teléfono, la flecha la cierra y vuelve a los avisos', async () => {
    const { alVolver } = montar(notificaciones())
    let ventana = await abrirLaVentana()
    fireEvent.click(ventana.getByRole('button', { name: 'Cerrar' }))
    expect(dialogo().open).toBe(false)
    expect(alVolver).not.toHaveBeenCalled()

    ventana = await abrirLaVentana()
    fireEvent.click(ventana.getByRole('button', { name: 'Volver a tus avisos' }))
    expect(dialogo().open).toBe(false)
    expect(alVolver).toHaveBeenCalledTimes(1)
  })
})

describe('los seis estados de la fila de WhatsApp', () => {
  it('apagado: interruptor gris, su número y el texto del consentimiento, sin «¿Tienes dudas?»', async () => {
    montar(notificaciones())
    const ventana = await abrirLaVentana()

    expect(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }).getAttribute('aria-checked')).toBe(
      'false',
    )
    expect(ventana.getByText(NUMERO)).toBeTruthy()
    expect(ventana.getByText(CONSENTIMIENTO_WHATSAPP_CUENTA)).toBeTruthy()
    expect(ventana.queryByRole('heading', { name: '¿Tienes dudas?' })).toBeNull()
    expect(ventana.queryByText(/Te llegan al/)).toBeNull()
  })

  it('AC-01 · activando y recién activado: encendido y quieto con «Activando…», luego la confirmación, su número y «¿Tienes dudas?»; ningún chat', async () => {
    const abrir = vi.spyOn(window, 'open')
    let terminar: (n: Awaited<ReturnType<typeof activarWhatsapp>>) => void = () => undefined
    vi.mocked(activarWhatsapp).mockReturnValue(new Promise((r) => (terminar = r)))
    montar(notificaciones())
    const ventana = await abrirLaVentana()

    fireEvent.click(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }))

    expect(await ventana.findByText('Activando…')).toBeTruthy()
    const activando = ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }) as HTMLButtonElement
    expect(activando.getAttribute('aria-checked')).toBe('true')
    expect(activando.disabled).toBe(true)
    expect(ventana.queryByRole('heading', { name: '¿Tienes dudas?' })).toBeNull()

    terminar({ resultado: 'ACTIVADO', confirmacionEnviada: true, notificaciones: encendido() })

    expect(await ventana.findByText(CONFIRMACION_ENVIADA)).toBeTruthy()
    const interruptor = ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }) as HTMLButtonElement
    expect(interruptor.getAttribute('aria-checked')).toBe('true')
    expect(interruptor.disabled).toBe(false)
    expect(ventana.getByText(/Te llegan al/).textContent).toBe(`Te llegan al ${NUMERO}`)
    expect(ventana.getByRole('link', { name: 'Cambiar número' }).getAttribute('href')).toBe('/perfil#celular')
    expect(ventana.getByRole('heading', { name: '¿Tienes dudas?' })).toBeTruthy()
    expect(abrir).not.toHaveBeenCalled()
    expect(activarWhatsapp).toHaveBeenCalledTimes(1)
  })

  it('AC-10 · encendido sin confirmación (sin procesos vivos u otro día): su número sin «Te mandamos…»', async () => {
    vi.mocked(activarWhatsapp).mockResolvedValue({
      resultado: 'ACTIVADO',
      confirmacionEnviada: false,
      notificaciones: encendido(),
    })
    montar(notificaciones())
    const ventana = await abrirLaVentana()

    fireEvent.click(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }))

    expect(await ventana.findByText(/Te llegan al/)).toBeTruthy()
    expect(ventana.queryByText(CONFIRMACION_ENVIADA)).toBeNull()
    expect(ventana.getByRole('heading', { name: '¿Tienes dudas?' })).toBeTruthy()
  })

  it('encendido al abrir: su número una sola vez, en el recuadro, y «¿Tienes dudas?»', async () => {
    montar(encendido())
    const ventana = await abrirLaVentana()

    expect(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }).getAttribute('aria-checked')).toBe(
      'true',
    )
    expect(ventana.getAllByText(NUMERO)).toHaveLength(1)
    expect(ventana.queryByText(CONFIRMACION_ENVIADA)).toBeNull()
    expect(ventana.queryByText(CONSENTIMIENTO_WHATSAPP_CUENTA)).toBeNull()
  })

  it('AC-16 · error del bot: vuelve a apagado con «No pudimos activarlo…» en rojo y sin «¿Tienes dudas?»', async () => {
    vi.mocked(activarWhatsapp).mockRejectedValue(
      new ErrorApi(503, 'No pudimos activarlo. Vuelve a intentarlo en un momento.', { codigo: 'NO_SE_PUDO_ACTIVAR' }),
    )
    montar(notificaciones())
    const ventana = await abrirLaVentana()

    fireEvent.click(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }))

    expect((await ventana.findByRole('alert')).textContent).toBe(NO_SE_PUDO_ACTIVAR)
    expect(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }).getAttribute('aria-checked')).toBe(
      'false',
    )
    expect(ventana.queryByRole('heading', { name: '¿Tienes dudas?' })).toBeNull()
  })

  it('AC-17 · sin celular: sin interruptor, el campo y «Guardar»; un número de otra cuenta se dice junto al campo', async () => {
    vi.mocked(cambiarCelular).mockRejectedValue(
      new ErrorApi(409, 'Ese número ya está en otra cuenta. Usa otro o entra con esa cuenta.', {
        codigo: 'TELEFONO_EN_USO',
      }),
    )
    montar(notificaciones({ estado: 'SIN_NUMERO', numero: null }))
    const ventana = await abrirLaVentana()

    expect(ventana.queryByRole('switch', { name: 'Notificaciones por WhatsApp' })).toBeNull()
    expect(ventana.getByText('Sin número')).toBeTruthy()
    expect(ventana.queryByRole('heading', { name: '¿Tienes dudas?' })).toBeNull()
    fireEvent.change(ventana.getByLabelText(/Agrega tu celular para recibir avisos por WhatsApp/), {
      target: { value: '987654321' },
    })
    fireEvent.click(ventana.getByRole('button', { name: 'Guardar' }))

    expect(await ventana.findByText('Ese número ya está en otra cuenta. Usa otro o entra con esa cuenta.')).toBeTruthy()
    expect(cambiarCelular).toHaveBeenCalledTimes(1)
  })

  it('AC-17 · al guardar el celular aparece el interruptor apagado', async () => {
    vi.mocked(cambiarCelular).mockResolvedValue(undefined as never)
    vi.mocked(misNotificaciones)
      .mockResolvedValueOnce(notificaciones({ estado: 'SIN_NUMERO', numero: null }))
      .mockResolvedValue(notificaciones())
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={cache}>
        <MemoryRouter>
          <Mandos alVolver={vi.fn()} />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    const ventana = await abrirLaVentana()
    fireEvent.change(ventana.getByLabelText(/Agrega tu celular para recibir avisos por WhatsApp/), {
      target: { value: '987654321' },
    })
    fireEvent.click(ventana.getByRole('button', { name: 'Guardar' }))

    const interruptor = await ventana.findByRole('switch', { name: 'Notificaciones por WhatsApp' })
    expect(interruptor.getAttribute('aria-checked')).toBe('false')
  })

  it('AC-09 · por BAJA: apagado con «Lo apagaste escribiendo BAJA», como hoy', async () => {
    montar(notificaciones({ porBaja: true, comprobado: true, bajaEn: '2026-11-12' }))
    const ventana = await abrirLaVentana()

    expect(ventana.getByText(/Lo apagaste escribiendo BAJA el 12 nov/)).toBeTruthy()
    expect(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }).getAttribute('aria-checked')).toBe(
      'false',
    )
  })

  it('con un número nuevo, apagado con el texto de siempre: ya no se pide escribir desde él', async () => {
    montar(notificaciones({ cambioDeNumero: true, numero: '+51 912 345 678' }))
    const ventana = await abrirLaVentana()

    expect(ventana.getByText(CONSENTIMIENTO_WHATSAPP_CUENTA)).toBeTruthy()
    expect(ventana.queryByText(/envía un mensaje/i)).toBeNull()
  })
})

describe('«Cambiar número» y «¿Tienes dudas?»', () => {
  it('AC-18 · «Cambiar número» lleva al celular de «Mi cuenta» y cierra la ventana en el mismo clic', async () => {
    montar(encendido())
    const ventana = await abrirLaVentana()

    const enlace = ventana.getByRole('link', { name: 'Cambiar número' })
    expect(enlace.getAttribute('href')).toBe('/perfil#celular')
    fireEvent.click(enlace)

    expect(dialogo().open).toBe(false)
  })

  it('AC-20 · «Abrir chat» abre el chat del bot en otra pestaña, deja la ventana abierta y no toca el interruptor', async () => {
    montar(encendido())
    const ventana = await abrirLaVentana()

    expect(ventana.getByText('Escríbenos por WhatsApp.')).toBeTruthy()
    const chat = ventana.getByRole('link', { name: /Abrir chat/ })
    expect(chat.getAttribute('href')).toBe(CHAT_DE_DUDAS)
    expect(decodeURIComponent(chat.getAttribute('href')!.split('text=')[1]!)).toBe(
      'Hola, tengo una duda sobre mi postulación',
    )
    expect(chat.getAttribute('target')).toBe('_blank')
    // jsdom no sabe abrir pestañas: el clic se queda en la página.
    const sinIrse = (evento: Event) => evento.preventDefault()
    document.addEventListener('click', sinIrse, true)
    try {
      fireEvent.click(chat)
    } finally {
      document.removeEventListener('click', sinIrse, true)
    }

    expect(dialogo().open).toBe(true)
    expect(activarWhatsapp).not.toHaveBeenCalled()
    expect(apagarWhatsapp).not.toHaveBeenCalled()
    expect(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }).getAttribute('aria-checked')).toBe(
      'true',
    )
  })

  it('AC-21 · sin la beta no hay fila de WhatsApp ni «¿Tienes dudas?»; correo y portal siguen', async () => {
    montar(notificaciones({ disponible: false, estado: 'ACTIVO', chatDeDudas: CHAT_DE_DUDAS }))
    const ventana = await abrirLaVentana()

    expect(ventana.queryByRole('switch', { name: 'Notificaciones por WhatsApp' })).toBeNull()
    expect(ventana.queryByRole('heading', { name: '¿Tienes dudas?' })).toBeNull()
    expect(ventana.getByRole('switch', { name: 'Notificaciones por correo' })).toBeTruthy()
    expect(ventana.getByRole('switch', { name: 'Notificaciones en el portal' })).toBeTruthy()
  })
})

describe('desde la guía', () => {
  it('AC-25 · abre la ventana y activa en el mismo clic, sin pedir ninguna pestaña', async () => {
    const abrir = vi.spyOn(window, 'open')
    let terminar: (n: Awaited<ReturnType<typeof activarWhatsapp>>) => void = () => undefined
    vi.mocked(activarWhatsapp).mockReturnValue(new Promise((r) => (terminar = r)))
    montar(notificaciones(), { yaCargados: true })

    fireEvent.click(screen.getByRole('button', { name: 'Activar desde la guía' }))

    expect(dialogo().open).toBe(true)
    expect(activarWhatsapp).toHaveBeenCalledTimes(1)
    // Al abrirse la ventana vuelve a pedir el estado; esa lectura, anterior al cambio, no pisa
    // lo que contesta la activación aunque llegue después.
    await waitFor(() => expect(misNotificaciones).toHaveBeenCalled())
    terminar({ resultado: 'ACTIVADO', confirmacionEnviada: true, notificaciones: encendido() })

    expect(await within(dialogo()).findByText(CONFIRMACION_ENVIADA)).toBeTruthy()
    expect(within(dialogo()).getByRole('heading', { name: '¿Tienes dudas?' })).toBeTruthy()
    expect(abrir).not.toHaveBeenCalled()
  })

  it('sin número: abre la ventana con el foco en el campo del celular y no activa nada', async () => {
    montar(notificaciones({ estado: 'SIN_NUMERO', numero: null }), { yaCargados: true })

    fireEvent.click(screen.getByRole('button', { name: 'Al número desde la guía' }))

    const campo = await within(dialogo()).findByLabelText(/Agrega tu celular para recibir avisos por WhatsApp/)
    await waitFor(() => expect(document.activeElement).toBe(campo))
    expect(activarWhatsapp).not.toHaveBeenCalled()
  })
})

describe('apagar y los otros canales', () => {
  it('AC-08 · apagar WhatsApp lo cierra para todos sus procesos y se va «¿Tienes dudas?»', async () => {
    vi.mocked(apagarWhatsapp).mockResolvedValue(notificaciones({ comprobado: true }))
    montar(encendido())
    const ventana = await abrirLaVentana()
    const interruptor = ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' })
    expect(interruptor.getAttribute('aria-checked')).toBe('true')

    fireEvent.click(interruptor)

    await waitFor(() => expect(apagarWhatsapp).toHaveBeenCalledTimes(1))
    expect(ventana.queryByText('Activando…')).toBeNull()
    await waitFor(() =>
      expect(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }).getAttribute('aria-checked')).toBe(
        'false',
      ),
    )
    expect(ventana.getByText(CONSENTIMIENTO_WHATSAPP_CUENTA)).toBeTruthy()
    expect(ventana.queryByRole('heading', { name: '¿Tienes dudas?' })).toBeNull()
    expect(activarWhatsapp).not.toHaveBeenCalled()
  })

  it('si apagar falla, sigue encendido y lo dice, sin hablar de activarlo', async () => {
    vi.mocked(apagarWhatsapp).mockRejectedValue(new ErrorApi(500, 'Falló', {}))
    montar(encendido())
    const ventana = await abrirLaVentana()

    fireEvent.click(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }))

    expect((await ventana.findByRole('alert')).textContent).toBe(
      'No pudimos apagarlo. Vuelve a intentarlo en un momento.',
    )
    expect(ventana.getByRole('switch', { name: 'Notificaciones por WhatsApp' }).getAttribute('aria-checked')).toBe(
      'true',
    )
  })

  it('AC-08 · apagar el correo lo guarda y dice qué deja de llegar', async () => {
    vi.mocked(cambiarNotificaciones).mockResolvedValue(
      notificaciones({}, { correo: { activo: false, destino: 'lucia.paredes@correo.com' } }),
    )
    montar(notificaciones())
    const ventana = await abrirLaVentana()
    expect(ventana.getByText('lucia.paredes@correo.com')).toBeTruthy()

    fireEvent.click(ventana.getByRole('switch', { name: 'Notificaciones por correo' }))

    expect(cambiarNotificaciones).toHaveBeenCalledWith({ correo: false })
    expect(
      await ventana.findByText('No te llegarán por correo los plazos de tus pruebas. Los verás aquí, en el portal.'),
    ).toBeTruthy()
  })

  it('con la campana apagada, lo dice', async () => {
    montar(notificaciones({}, { portal: { activo: false } }))
    const ventana = await abrirLaVentana()

    expect(
      ventana.getByText('La campana dejará de marcar novedades. Tus procesos siguen mostrando su estado.'),
    ).toBeTruthy()
  })
})
