/**
 * El recorrido de la vacante en el portal (V95): cuántos tramos, en qué orden, qué va
 * cumplido y qué número lleva cada rótulo «Etapa N /».
 */

import { describe, expect, it } from 'vitest'
import {
  entradillaDelRecorrido,
  etapasDelRecorrido,
  numeroDeEtapa,
  recorridoDe,
  rotuloDeEtapa,
  tramosCompletados,
} from './estados'

const de = (...codigos: string[]) => codigos.map((codigo) => ({ codigo }))
const TRES = de('PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION')
const REORDENADO = de('PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO', 'DECISION')

describe('el recorrido de la vacante', () => {
  it('sin recorrido (un backend anterior) son las cinco de siempre', () => {
    expect(etapasDelRecorrido(undefined).map((e) => e.clave)).toEqual([
      'PERFIL',
      'PRUEBA',
      'SIMULACION',
      'VALIDACION',
      'DECISION',
    ])
    expect(recorridoDe('PERFIL_POR_CONFIRMAR')).toHaveLength(5)
  })

  it('con tres etapas son tres tramos, en el orden de la vacante (AC-13)', () => {
    const hitos = recorridoDe('PRUEBA_TURNO_CANDIDATO', TRES)

    expect(hitos.map((h) => h.clave)).toEqual(['PERFIL', 'PRUEBA', 'DECISION'])
    expect(hitos.map((h) => h.paso)).toEqual(['cumplida', 'en_curso', 'pendiente'])
  })

  it('reordenado, cumplida o pendiente sale de la posición en SU recorrido', () => {
    // En Perfil → Simulación → Prueba, estar en la Prueba deja hecha la Simulación.
    const hitos = recorridoDe('PRUEBA_TURNO_CANDIDATO', REORDENADO)

    expect(hitos.map((h) => h.clave)).toEqual(['PERFIL', 'SIMULACION', 'PRUEBA', 'DECISION'])
    expect(hitos.map((h) => h.paso)).toEqual(['cumplida', 'cumplida', 'en_curso', 'pendiente'])
  })

  it('Perfil → Decisión: en la Decisión, el Perfil cumplido y nada más', () => {
    const hitos = recorridoDe('DECISION_POR_CONFIRMAR', de('PERFIL_INTEGRAL', 'DECISION'))

    expect(hitos.map((h) => [h.clave, h.paso])).toEqual([
      ['PERFIL', 'cumplida'],
      ['DECISION', 'en_curso'],
    ])
  })

  it('una contratada llena todos los tramos de su recorrido, ni uno más', () => {
    expect(tramosCompletados('CONTRATADO', undefined, TRES)).toBe(3)
    expect(recorridoDe('CONTRATADO', TRES).every((h) => h.paso === 'cumplida')).toBe(true)
  })

  it('un código que el portal no conoce no se pinta', () => {
    expect(etapasDelRecorrido(de('PERFIL_INTEGRAL', 'ENTREVISTA', 'DECISION')).map((e) => e.clave)).toEqual([
      'PERFIL',
      'DECISION',
    ])
  })
})

describe('el número de los rótulos «Etapa N /» (AC-21)', () => {
  it('en Perfil → Simulación → Prueba, la prueba es la etapa 3', () => {
    expect(rotuloDeEtapa(numeroDeEtapa('PRUEBA', REORDENADO), 'Prueba del puesto')).toBe(
      'Etapa 3 / Prueba del puesto',
    )
  })

  it('con el predeterminado, la prueba es la etapa 2', () => {
    expect(rotuloDeEtapa(numeroDeEtapa('PRUEBA', TRES), 'Prueba del puesto')).toBe('Etapa 2 / Prueba del puesto')
  })

  it('mientras el recorrido no llega, o si la etapa no está, va sin número', () => {
    expect(rotuloDeEtapa(numeroDeEtapa('PRUEBA', undefined), 'Prueba del puesto')).toBe('Prueba del puesto')
    expect(rotuloDeEtapa(numeroDeEtapa('SIMULACION', TRES), 'Simulación')).toBe('Simulación')
  })
})

describe('el texto bajo «Tu recorrido»', () => {
  it('cuenta las etapas en palabras, y con una sola habla en singular', () => {
    expect(entradillaDelRecorrido(3)).toBe('Las tres etapas del proceso, con la fecha en que llegaste a cada una.')
    expect(entradillaDelRecorrido(5)).toBe('Las cinco etapas del proceso, con la fecha en que llegaste a cada una.')
    expect(entradillaDelRecorrido(2)).toBe('Las dos etapas del proceso, con la fecha en que llegaste a cada una.')
    expect(entradillaDelRecorrido(1)).toBe('La etapa del proceso, con la fecha en que llegaste.')
  })
})
