import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ProveedorAvisos } from '@/ui/Avisos'
import { Postular } from './Postular'

const VACANTE = {
  id: 7,
  titulo: 'Analista de Datos',
  nombreEmpresa: 'Clínica San Juan',
  descripcion: null,
  proposito: null,
  responsabilidades: null,
  requisitos: null,
  modalidad: null,
  horario: null,
  ubicacion: null,
  compensacionPublica: null,
  requisitosObjetivos: [{ id: 1, descripcion: 'Vivo en Lima.' }],
}

const enviados: unknown[] = []

vi.mock('@/api/portal', () => ({
  verVacante: () => Promise.resolve(VACANTE),
  consentimientoDeVacante: () =>
    Promise.resolve({ nombreEmpresa: 'Clínica San Juan', version: '1.0', texto: 'El texto legal.' }),
  postular: (datos: unknown) => {
    enviados.push(datos)
    return Promise.resolve({ codigo: 'uuid-de-prueba' })
  },
}))

function Destino() {
  const { state } = useLocation()
  return <p>Mis procesos · {state?.postulacionEnviada}</p>
}

function montar() {
  const datos = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={datos}>
      <ProveedorAvisos>
        <MemoryRouter initialEntries={['/vacantes/7/postular']}>
          <Routes>
            <Route path="/vacantes/:vacanteId/postular" element={<Postular />} />
            <Route path="/procesos" element={<Destino />} />
          </Routes>
        </MemoryRouter>
      </ProveedorAvisos>
    </QueryClientProvider>,
  )
}

/** Todo lo obligatorio para poder enviar. */
async function rellenarElFormulario() {
  const archivo = new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' })
  const campoArchivo = document.querySelector<HTMLInputElement>('input[type=file]')!
  fireEvent.change(campoArchivo, { target: { files: [archivo] } })

  fireEvent.change(screen.getByRole('textbox', { name: /cuéntalo con tus palabras/i }), {
    target: { value: 'Ordené el reporte semanal que antes tardaba tres horas.' },
  })

  fireEvent.click(screen.getByRole('radio', { name: 'Sí' }))
}

beforeEach(() => {
  enviados.length = 0

  // jsdom 30 todavia no implementa `showModal` ni `close` de `<dialog>`, y la
  // pantalla usa el elemento nativo a proposito —foco atrapado y tecla de
  // escape gratis—. Sin esto el envio revienta con «close is not a function»,
  // que es un hueco del entorno de pruebas y no un fallo del producto.
  const dialogo = window.HTMLDialogElement.prototype
  if (typeof dialogo.showModal !== 'function') {
    dialogo.showModal = function abrir(this: HTMLDialogElement) {
      this.open = true
    }
    dialogo.close = function cerrar(this: HTMLDialogElement) {
      this.open = false
    }
  }
})
afterEach(cleanup)

describe('el permiso de tratamiento de datos', () => {
  it('identifica al destinatario sin repetir los avisos del formulario', async () => {
    montar()
    await screen.findByRole('button', { name: 'Enviar mi postulación a Clínica San Juan' })
    expect(screen.queryByText(/quedará registrado tu permiso|Guardamos ambas versiones|Si respondes «No»/i)).toBeNull()
    expect(screen.getByText(/Ocultamos tu edad/i)).toBeTruthy()
    const enlace = screen.getByRole('link', { name: /Clínica San Juan · Política de privacidad/i })
    expect(enlace.getAttribute('target')).toBe('_blank')
    expect(enlace.getAttribute('href')).toBe(
      '/politica-de-privacidad?vacante=7#el-texto-que-aceptas',
    )
  })

  it('ya no hay casilla que marcar', async () => {
    montar()
    await screen.findByRole('button', { name: /enviar mi postulación/i })

    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByText(/Permiso para tratar tus datos/i)).toBeNull()
  })

  it('el permiso viaja igual: sin él no hay constancia de quién consintió', async () => {
    montar()
    await screen.findByRole('button', { name: /enviar mi postulación/i })
    await rellenarElFormulario()

    fireEvent.click(screen.getByRole('button', { name: /enviar mi postulación/i }))

    await waitFor(() => expect(enviados).toHaveLength(1))
    // El backend firma con este dato la fecha y la IP, y guarda el texto que se
    // enseñó. Quitar la casilla cambió CÓMO se da el permiso, no que se dé.
    expect(enviados[0]).toMatchObject({ aceptaTratamiento: true })
  })

  it('el aviso de los requisitos sigue interceptando el envío', async () => {
    // Era la prueba de que el permiso ganaba a este aviso. Sin casilla, este aviso
    // es el único que se interpone, y tiene que seguir haciéndolo: quien dice que
    // no cumple un indispensable merece saber que su postulación se cerrará.
    montar()
    await screen.findByRole('button', { name: /enviar mi postulación/i })

    const archivo = new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' })
    fireEvent.change(document.querySelector<HTMLInputElement>('input[type=file]')!, {
      target: { files: [archivo] },
    })
    fireEvent.change(screen.getByRole('textbox', { name: /cuéntalo con tus palabras/i }), {
      target: { value: 'Ordené el reporte semanal que antes tardaba tres horas.' },
    })
    fireEvent.click(screen.getByRole('radio', { name: 'No' }))

    fireEvent.click(screen.getByRole('button', { name: /enviar mi postulación/i }))

    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: /Esta postulación se va a cerrar/i })).toBeTruthy(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Volver y revisar' }))
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'No' }))
    expect(enviados).toHaveLength(0)
  })
})

describe('el avance de esta vacante', () => {
  it('incluye los requisitos y dirige al primer campo pendiente de cada apartado', async () => {
    montar()
    const avance = await screen.findByRole('progressbar')
    expect(avance.getAttribute('aria-valuemax')).toBe('3')
    expect(avance.getAttribute('aria-valuenow')).toBe('0')
    fireEvent.click(screen.getByRole('button', { name: 'Currículum, pendiente' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Buscar en mi equipo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Logro, pendiente' }))
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /cuéntalo/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Requisitos, pendiente' }))
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Sí' }))

    await rellenarElFormulario()
    expect(avance.getAttribute('aria-valuenow')).toBe('3')
    expect(avance.closest('[data-listo]')?.getAttribute('data-listo')).toBe('true')
    fireEvent.click(screen.getByRole('radio', { name: 'No' }))
    expect(avance.closest('[data-listo]')?.getAttribute('data-listo')).toBe('false')
    expect(enviados).toHaveLength(0)
  })

  it('conserva los enlaces al plegar y confirma el envío al volver a Mis procesos', async () => {
    montar()
    await screen.findByRole('progressbar')
    await rellenarElFormulario()
    fireEvent.click(screen.getByText('Enlaces opcionales'))
    fireEvent.change(screen.getByLabelText('Portafolio'), { target: { value: 'https://ejemplo.test/' } })
    fireEvent.click(screen.getByText('Enlaces opcionales'))
    expect(screen.getByText('1 enlace incluido')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /enviar mi postulación/i }))

    expect(await screen.findByText('Mis procesos · uuid-de-prueba')).toBeTruthy()
    expect(enviados[0]).toMatchObject({ portafolio: 'https://ejemplo.test/' })
  })
})
