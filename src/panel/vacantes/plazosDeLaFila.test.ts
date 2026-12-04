import { describe, expect, it } from 'vitest'
import { plazoDePostulacion, plazoDePrueba } from './plazosDeLaFila'

// Mediodía en Lima del 4 dic 2026.
const AHORA = Date.parse('2026-12-04T17:00:00Z')

/** El cierre de una vacante: las 23:59:59 de ese día en Lima, como lo guarda el backend. */
const finDelDia = (dia: string) => `${dia}T23:59:59-05:00`
/** Una hora concreta en Lima, como la de la prueba. */
const enLima = (dia: string, hora: string) => `${dia}T${hora}:00-05:00`
const enMinutos = (m: number) => new Date(AHORA + m * 60_000).toISOString()

const publicada = (cierraEn: string | null, pruebaCierraEn?: string | null) => ({
  estado: 'PUBLICADA',
  cierraEn,
  pruebaCierraEn,
})

describe('plazoDePostulacion', () => {
  it('dice la fecha y lo que falta, sin rojo con más de 3 días', () => {
    expect(plazoDePostulacion(publicada(finDelDia('2026-12-12')), AHORA)).toEqual({
      texto: 'Postulación cierra el 12 dic · en 8 días',
      urge: false,
    })
  })

  it('se pone en rojo con 3 días o menos', () => {
    expect(plazoDePostulacion(publicada(finDelDia('2026-12-07')), AHORA)).toEqual({
      texto: 'Postulación cierra el 7 dic · en 3 días',
      urge: true,
    })
    expect(plazoDePostulacion(publicada(finDelDia('2026-12-08')), AHORA)?.urge).toBe(false)
  })

  it('mañana se dice con su nombre', () => {
    expect(plazoDePostulacion(publicada(finDelDia('2026-12-05')), AHORA)).toEqual({
      texto: 'Postulación cierra mañana · en 1 día',
      urge: true,
    })
  })

  it('el último día cuenta horas', () => {
    expect(plazoDePostulacion(publicada(finDelDia('2026-12-04')), AHORA)).toEqual({
      texto: 'Postulación cierra hoy · en 11 h',
      urge: true,
    })
  })

  it('la última hora cuenta minutos', () => {
    expect(plazoDePostulacion(publicada(enMinutos(40)), AHORA)).toEqual({
      texto: 'Postulación cierra hoy, 12:40 · en 40 min',
      urge: true,
    })
  })

  it('pasada y aún publicada: en rojo', () => {
    expect(plazoDePostulacion(publicada(finDelDia('2026-12-03')), AHORA)).toEqual({
      texto: 'Postulación cerrada el 3 dic',
      urge: true,
    })
  })

  it('un borrador dice la fecha sin cuenta atrás', () => {
    expect(plazoDePostulacion({ estado: 'BORRADOR', cierraEn: finDelDia('2026-12-06') }, AHORA)).toEqual({
      texto: 'Postulación cierra el 6 dic',
      urge: false,
    })
  })

  it('un borrador con la fecha vencida avisa en rojo', () => {
    expect(plazoDePostulacion({ estado: 'BORRADOR', cierraEn: finDelDia('2026-12-03') }, AHORA)).toEqual({
      texto: 'Postulación: la fecha de cierre (3 dic) ya pasó',
      urge: true,
    })
  })

  it('una cerrada solo recuerda la fecha pasada', () => {
    expect(plazoDePostulacion({ estado: 'CERRADA', cierraEn: finDelDia('2026-11-24') }, AHORA)).toEqual({
      texto: 'Postulación cerró el 24 nov',
      urge: false,
    })
    expect(plazoDePostulacion({ estado: 'CERRADA', cierraEn: finDelDia('2026-12-09') }, AHORA)).toBeNull()
  })

  it('sin fecha no dice nada', () => {
    expect(plazoDePostulacion(publicada(null), AHORA)).toBeNull()
  })

  it('con otro año, lo escribe', () => {
    expect(plazoDePostulacion(publicada(finDelDia('2027-01-13')), AHORA)?.texto).toBe(
      'Postulación cierra el 13 ene 2027 · en 40 días',
    )
  })
})

describe('plazoDePrueba', () => {
  it('sin prueba en el recorrido no dice nada', () => {
    expect(plazoDePrueba(publicada(null, enLima('2026-12-09', '18:00')), false, AHORA)).toBeNull()
  })

  it('un backend que no manda el campo no dice nada', () => {
    expect(plazoDePrueba(publicada(null, undefined), true, AHORA)).toBeNull()
  })

  it('sin fecha común: plazo por persona', () => {
    expect(plazoDePrueba(publicada(null, null), true, AHORA)).toEqual({
      texto: 'Prueba: plazo por persona',
      urge: false,
    })
  })

  it('con fecha común dice también su hora', () => {
    expect(plazoDePrueba(publicada(null, enLima('2026-12-15', '18:00')), true, AHORA)).toEqual({
      texto: 'Prueba cierra el 15 dic, 18:00 · en 11 días',
      urge: false,
    })
    expect(plazoDePrueba(publicada(null, enLima('2026-12-05', '09:00')), true, AHORA)).toEqual({
      texto: 'Prueba cierra mañana, 09:00 · en 21 h',
      urge: true,
    })
  })

  it('vencida con la vacante publicada: en rojo', () => {
    expect(plazoDePrueba(publicada(null, enLima('2026-12-03', '18:00')), true, AHORA)).toEqual({
      texto: 'Prueba vencida el 3 dic, 18:00',
      urge: true,
    })
  })

  it('una cerrada sin fecha común no dice nada', () => {
    expect(plazoDePrueba({ estado: 'CERRADA', cierraEn: null, pruebaCierraEn: null }, true, AHORA)).toBeNull()
  })
})
