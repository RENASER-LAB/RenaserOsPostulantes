import { describe, expect, it } from 'vitest'
import { etapasDeLaFila, repartoDelEmbudo, tramosDelAnillo } from './repartoDelEmbudo'

describe('repartoDelEmbudo', () => {
  it('reparte por etapa, deja fuera del total a quien terminó y cuenta lo que espera al equipo', () => {
    const r = repartoDelEmbudo({
      porEstado: {
        POSTULADA: 2,
        PERFIL_TURNO_CANDIDATO: 1,
        PERFIL_POR_CONFIRMAR: 3,
        PRUEBA_POR_CONFIRMAR: 1,
        SIMULACION_POR_HABILITAR: 1,
        DECISION_TURNO_CANDIDATO: 1,
        NO_CONTINUA: 4,
        CONTRATADO: 1,
      },
    })
    expect(r).toEqual({ total: 9, porEtapa: [6, 1, 1, 0, 1], terminadas: 5, porRevisar: 5 })
  })

  it('sin postulaciones, todo en cero', () => {
    expect(repartoDelEmbudo({ porEstado: {} })).toEqual({
      total: 0,
      porEtapa: [0, 0, 0, 0, 0],
      terminadas: 0,
      porRevisar: 0,
    })
  })

  it('ignora conteos negativos o que no son número', () => {
    const r = repartoDelEmbudo({ porEstado: { POSTULADA: -1, PRUEBA_X: Number.NaN, PRUEBA_Y: 2 } })
    expect(r.total).toBe(2)
  })
})

describe('tramosDelAnillo', () => {
  it('un tramo solo cierra la vuelta entera, sin rendija', () => {
    const t = tramosDelAnillo(repartoDelEmbudo({ porEstado: { POSTULADA: 3 } }))
    expect(t).toEqual([{ etapa: 0, n: 3, desde: 0, largo: 100 }])
  })

  it('los tramos siguen el orden de las etapas y las terminadas no dibujan tramo', () => {
    const t = tramosDelAnillo(
      repartoDelEmbudo({ porEstado: { NO_CONTINUA: 1, PRUEBA_TURNO_CANDIDATO: 1, POSTULADA: 2 } }),
      0,
    )
    expect(t.map((x) => [x.etapa, x.desde, x.largo])).toEqual([
      [0, 0, 66.66666666666666],
      [1, 66.66666666666666, 33.33333333333333],
    ])
  })

  it('sin gente no hay tramos', () => {
    expect(tramosDelAnillo(repartoDelEmbudo({ porEstado: {} }))).toEqual([])
  })
})

describe('etapasDeLaFila', () => {
  const vacio = repartoDelEmbudo({ porEstado: {} })

  it('solo las etapas del recorrido, en su orden, como índices de ETAPAS_PANEL', () => {
    expect(etapasDeLaFila(['PERFIL_INTEGRAL', 'DECISION'], vacio)).toEqual([0, 4])
    expect(
      etapasDeLaFila(['PERFIL_INTEGRAL', 'SIMULACION', 'PRUEBA_PUESTO', 'DECISION'], vacio),
    ).toEqual([0, 2, 1, 4])
    expect(etapasDeLaFila(['PERFIL_INTEGRAL'], null)).toEqual([0])
  })

  it('una etapa que el panel no conoce no se pinta', () => {
    expect(etapasDeLaFila(['PERFIL_INTEGRAL', 'ENTREVISTA_GRUPAL', 'DECISION'], vacio)).toEqual([0, 4])
  })

  it('si alguien está en una etapa fuera del recorrido, va detrás para que la fila sume el total', () => {
    const r = repartoDelEmbudo({ porEstado: { POSTULADA: 1, VALIDACION_TURNO_CANDIDATO: 2 } })
    expect(etapasDeLaFila(['PERFIL_INTEGRAL', 'DECISION'], r)).toEqual([0, 4, 3])
  })
})

describe('tramosDelAnillo con el recorrido de la vacante', () => {
  it('los tramos siguen el orden del recorrido, no el del catálogo', () => {
    const r = repartoDelEmbudo({ porEstado: { POSTULADA: 2, PRUEBA_TURNO_CANDIDATO: 1, SIMULACION_POR_HABILITAR: 1 } })
    const t = tramosDelAnillo(r, 0, [0, 2, 1, 4])
    expect(t.map((x) => [x.etapa, x.desde, x.largo])).toEqual([
      [0, 0, 50],
      [2, 50, 25],
      [1, 75, 25],
    ])
  })
})
