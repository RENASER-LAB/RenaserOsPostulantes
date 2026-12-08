/**
 * El recorrido de la vacante en el panel (V95): las pestañas, el texto del pase, cuándo ya no
 * se avanza y el orden de las filas de «Etapas de esta vacante».
 */

import { describe, expect, it } from 'vitest'
import type { EtapaCatalogo, EtapaDeLaVacante } from '../api/tipos'
import {
  ayudaDeSinEvaluacion,
  conLaUltimaAlFinal,
  etapaQueVaUltima,
  etapaTrasElPerfil,
  etapasDelRanking,
  etapasOfrecidas,
  filasDeLaLista,
  noLeFaltanEtapas,
  recorridoDe,
  sinEtapaSiguiente,
  textoDelPase,
  tieneEtapa,
} from './etapasDeLaVacante'

const etapa = (codigo: string, nombre = codigo): EtapaDeLaVacante => ({
  codigo,
  nombre,
  descripcion: '…',
  fija: codigo === 'PERFIL_INTEGRAL',
})
const conEtapas = (...codigos: string[]) => ({ etapas: codigos.map((c) => etapa(c)) })
const CATALOGO = ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'SIMULACION', 'VALIDACION', 'DECISION']

describe('el recorrido de la vacante en el panel', () => {
  it('sin etapas (un backend anterior) son las cinco de siempre', () => {
    expect(recorridoDe({})).toEqual(CATALOGO)
    expect(recorridoDe(undefined)).toEqual(CATALOGO)
  })

  it('las pestañas del ranking son las del recorrido, en su orden (AC-15)', () => {
    expect(etapasDelRanking(conEtapas('PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION')).map((e) => e.nombre))
      .toEqual(['Perfil integral', 'Prueba del puesto', 'Decisión'])
    expect(etapasDelRanking(conEtapas('PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO')).map((e) => e.codigo))
      .toEqual(['PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO'])
  })

  it('sabe si la vacante tiene la prueba', () => {
    expect(tieneEtapa(conEtapas('PERFIL_INTEGRAL', 'DECISION'), 'PRUEBA_PUESTO')).toBe(false)
    expect(tieneEtapa({}, 'PRUEBA_PUESTO')).toBe(true)
  })
})

describe('«Calificar y avanzar sola» nombra la etapa que sigue al Perfil (AC-17)', () => {
  it('con la simulación detrás del Perfil, «pasa a la simulación de trabajo»', () => {
    const vacante = { ...conEtapas('PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO'), calificacionAutomatica: true }

    expect(etapaTrasElPerfil(vacante)).toBe('SIMULACION')
    expect(textoDelPase(vacante)).toBe(
      'Encendido: cada persona que postule se califica sola y, si llega a la nota mínima, pasa a la simulación de trabajo sin que nadie intervenga. Tú decides el resto, cuando ya tienes sus notas',
    )
  })

  it('sin nada detrás del Perfil, «queda lista para que la contrates o descartes desde su ficha»', () => {
    const vacante = { ...conEtapas('PERFIL_INTEGRAL'), calificacionAutomatica: true }

    expect(etapaTrasElPerfil(vacante)).toBeNull()
    expect(textoDelPase(vacante)).toContain('queda lista para que la contrates o descartes desde su ficha')
  })

  it('con el recorrido de siempre dice lo de siempre, y apagado no cambia', () => {
    expect(textoDelPase({ calificacionAutomatica: true })).toContain('pasa a la prueba del puesto sin que nadie intervenga')
    expect(textoDelPase({ calificacionAutomatica: false })).toBe('Apagado: cada paso lo pides tú desde esta pantalla')
  })
})

describe('«Sin evaluación» nombra la etapa que sigue al Perfil (QA-ETP-02)', () => {
  it('con la prueba detrás del Perfil, la nombra como el pase', () => {
    expect(ayudaDeSinEvaluacion({})).toBe('Quien postule no responde preguntas: lo siguiente es la prueba del puesto.')
    expect(ayudaDeSinEvaluacion(conEtapas('PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'))).toBe(
      'Quien postule no responde preguntas: lo siguiente es la prueba del puesto.',
    )
  })

  it('sin la prueba, la etapa que va detrás en su recorrido, y nunca «la etapa técnica»', () => {
    expect(ayudaDeSinEvaluacion(conEtapas('PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO'))).toBe(
      'Quien postule no responde preguntas: lo siguiente es la simulación de trabajo.',
    )
    expect(ayudaDeSinEvaluacion(conEtapas('PERFIL_INTEGRAL', 'VALIDACION'))).toBe(
      'Quien postule no responde preguntas: lo siguiente es la validación práctica.',
    )
    expect(ayudaDeSinEvaluacion(conEtapas('PERFIL_INTEGRAL', 'DECISION'))).toBe(
      'Quien postule no responde preguntas: lo siguiente es la decisión.',
    )
    for (const recorrido of [['PERFIL_INTEGRAL', 'DECISION'], ['PERFIL_INTEGRAL', 'VALIDACION'], ['PERFIL_INTEGRAL']]) {
      expect(ayudaDeSinEvaluacion(conEtapas(...recorrido))).not.toMatch(/etapa técnica|prueba/)
    }
  })

  it('sin nada detrás del Perfil, lo que queda es contratar o descartar desde la ficha', () => {
    expect(ayudaDeSinEvaluacion(conEtapas('PERFIL_INTEGRAL'))).toBe(
      'Quien postule no responde preguntas: tras el Perfil Integral, la contratas o descartas desde su ficha.',
    )
  })
})

describe('desde la última etapa no se avanza (AC-09)', () => {
  const sinDecision = ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'VALIDACION']

  it('en el «por confirmar» de la última etapa ya no hay a dónde', () => {
    expect(sinEtapaSiguiente(sinDecision, 'VALIDACION_POR_CONFIRMAR')).toBe(true)
    expect(sinEtapaSiguiente(sinDecision, 'VALIDACION_TURNO_CANDIDATO')).toBe(false)
    expect(sinEtapaSiguiente(sinDecision, 'PRUEBA_POR_CONFIRMAR')).toBe(false)
    expect(sinEtapaSiguiente(['PERFIL_INTEGRAL'], 'PERFIL_POR_CONFIRMAR')).toBe(true)
  })

  it('«Contratar» no avisa de etapas que faltan en la Decisión ni en el final del recorrido', () => {
    expect(noLeFaltanEtapas(CATALOGO, 'DECISION_TURNO_CANDIDATO')).toBe(true)
    expect(noLeFaltanEtapas(sinDecision, 'VALIDACION_POR_CONFIRMAR')).toBe(true)
    expect(noLeFaltanEtapas(sinDecision, 'PRUEBA_POR_CONFIRMAR')).toBe(false)
    expect(noLeFaltanEtapas(CATALOGO, 'NO_CONTINUA')).toBe(false)
  })
})

describe('las filas de «Etapas de esta vacante»', () => {
  it('con el predeterminado, las apagadas en su sitio del catálogo', () => {
    expect(filasDeLaLista(CATALOGO, ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'])).toEqual(CATALOGO)
  })

  it('las encendidas mandan su orden; las apagadas, antes de la primera encendida que va después', () => {
    expect(filasDeLaLista(CATALOGO, ['PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO', 'DECISION'])).toEqual([
      'PERFIL_INTEGRAL',
      'SIMULACION',
      'PRUEBA_PUESTO',
      'VALIDACION',
      'DECISION',
    ])
    expect(filasDeLaLista(CATALOGO, ['PERFIL_INTEGRAL'])).toEqual(CATALOGO)
  })
})

describe('la Decisión, si está, va siempre la última (decision-siempre-al-final, V98)', () => {
  /** Un catálogo en el que la Decisión no es la última por su orden: la marca manda, no el sitio. */
  const CON_OTRA_DETRAS = ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION', 'ENTREVISTA']

  it('las filas la dejan abajo del todo, encendida o apagada (AC-04)', () => {
    expect(filasDeLaLista(CATALOGO, ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO', 'DECISION'], 'DECISION')).toEqual(CATALOGO)
    expect(filasDeLaLista(CATALOGO, ['PERFIL_INTEGRAL', 'PRUEBA_PUESTO'], 'DECISION')).toEqual(CATALOGO)
    expect(filasDeLaLista(CON_OTRA_DETRAS, ['PERFIL_INTEGRAL', 'ENTREVISTA'], 'DECISION')).toEqual([
      'PERFIL_INTEGRAL',
      'PRUEBA_PUESTO',
      'ENTREVISTA',
      'DECISION',
    ])
    expect(filasDeLaLista(CON_OTRA_DETRAS, ['PERFIL_INTEGRAL', 'DECISION'], 'DECISION')).toEqual([
      'PERFIL_INTEGRAL',
      'PRUEBA_PUESTO',
      'ENTREVISTA',
      'DECISION',
    ])
  })

  it('sin etapa marcada como última, las filas son las de siempre', () => {
    expect(filasDeLaLista(CON_OTRA_DETRAS, ['PERFIL_INTEGRAL', 'DECISION'])).toEqual(CON_OTRA_DETRAS)
  })

  it('al encender cualquier otra detrás de ella, la Decisión vuelve abajo (AC-05)', () => {
    expect(conLaUltimaAlFinal(['PERFIL_INTEGRAL', 'DECISION', 'SIMULACION'], 'DECISION')).toEqual([
      'PERFIL_INTEGRAL',
      'SIMULACION',
      'DECISION',
    ])
    expect(conLaUltimaAlFinal(['PERFIL_INTEGRAL', 'SIMULACION'], 'DECISION')).toEqual(['PERFIL_INTEGRAL', 'SIMULACION'])
    expect(conLaUltimaAlFinal(['PERFIL_INTEGRAL', 'DECISION', 'SIMULACION'], null)).toEqual([
      'PERFIL_INTEGRAL',
      'DECISION',
      'SIMULACION',
    ])
  })

  it('la marca llega del catálogo y, de un backend anterior sin ella en el recorrido, se toma del catálogo', () => {
    const catalogo: EtapaCatalogo[] = [
      { codigo: 'PERFIL_INTEGRAL', nombre: 'Perfil Integral', descripcion: '…', fijaPrimera: true },
      { codigo: 'PRUEBA_PUESTO', nombre: 'Prueba del puesto', descripcion: '…' },
      { codigo: 'DECISION', nombre: 'Decisión', descripcion: '…', fijaUltima: true },
    ]
    const ofrecidas = etapasOfrecidas(catalogo, [etapa('PERFIL_INTEGRAL'), etapa('DECISION', 'Decisión')])

    expect(ofrecidas.map((e) => [e.codigo, e.fija, e.fijaUltima])).toEqual([
      ['PERFIL_INTEGRAL', true, false],
      ['PRUEBA_PUESTO', false, false],
      ['DECISION', false, true],
    ])
    expect(etapaQueVaUltima(ofrecidas)).toBe('DECISION')
  })

  it('sin la marca en ningún sitio (un backend anterior), ninguna va siempre la última', () => {
    const ofrecidas = etapasOfrecidas(undefined, [etapa('PERFIL_INTEGRAL'), etapa('DECISION')])

    expect(ofrecidas.every((e) => !e.fijaUltima)).toBe(true)
    expect(etapaQueVaUltima(ofrecidas)).toBeNull()
  })
})
