/** Un informe general de mentira para las pruebas: los datos de la maqueta aprobada. */

import type {
  CriterioComparado,
  InformeGeneral,
  NotaDeCriterio,
  PersonaComparada,
  TextosDelInforme,
} from '@/panel/api/informeGeneral'

export function persona(cambios: Partial<PersonaComparada> & Pick<PersonaComparada, 'postulacionId' | 'nombre'>): PersonaComparada {
  return {
    corto: cambios.nombre.split(' ')[0]!,
    lugar: 1,
    ponderada: null,
    ponderadaValor: null,
    etapasHechas: null,
    completa: true,
    frente: null,
    parejos: false,
    notas: [],
    experiencia: '5 años',
    ultimoPuesto: 'Analista de selección',
    ultimoDetalle: 'cadena de tiendas',
    formacion: 'Administración, titulada',
    masFuerte: 'Convierte datos sueltos en un plan con fechas y responsables',
    masRiesgoso: 'Explica poco de dónde salen los costos',
    fuertes: [],
    fortalecer: [],
    criticos: [],
    porVerificar: [{ texto: 'De dónde salen los costos', detalle: null, estado: null }],
    requisitos: [],
    pretension: 'S/ 3800',
    sigue: true,
    ...cambios,
  }
}

const nota = (porcentaje: number, resto: Partial<NotaDeCriterio> = {}): NotaDeCriterio => ({
  nota: String(porcentaje),
  sobre: null,
  porcentaje,
  ajustada: false,
  motivoAjuste: null,
  porque: `Explicación de la nota ${porcentaje}.`,
  ...resto,
})

function criterio(etapa: string, nombre: string, notas: (NotaDeCriterio | null)[], version: string | null = null): CriterioComparado {
  const cifras = notas.flatMap((n) => (n ? [n.porcentaje] : []))
  return {
    etapa,
    clave: `${etapa}.${nombre}.${version ?? ''}`,
    nombre,
    version,
    diferencia: Math.max(...cifras) - Math.min(...cifras),
    notas,
    sinNota: notas.map((n) => (n ? null : version ? 'Otra versión' : 'Aún sin nota')),
  }
}

const pregunta = (texto: string) => ({ pregunta: texto, aclara: `Qué aclara: ${texto}`, buenaRespuesta: 'Un ejemplo concreto.' })

export const TEXTOS: TextosDelInforme = {
  porQueVaPrimero: 'Ana mantuvo el nivel en todas las etapas. Bruno le sigue de cerca.',
  lineas: ['Constante en todas las etapas.', 'Tiene más experiencia.', 'Muy buen manejo de números.', 'Conoce el rubro.', null],
  duelos: [
    { va: 11, sigue: 12, nombreVa: 'Ana', nombreSigue: 'Bruno', ventaja: 'Casi empatados · 2,3 puntos',
      porque: 'Ana resolvió sola lo que se movió en la simulación.', mejorDelOtro: 'Bruno entrevista mejor.',
      cambiaria: 'Que Bruno muestre una decisión tomada sin consultar.' },
    { va: 12, sigue: 13, nombreVa: 'Bruno', nombreSigue: 'Carla', ventaja: 'A Carla le falta la Validación; su lugar puede cambiar',
      porque: 'Bruno ya pasó la validación.', mejorDelOtro: null, cambiaria: null },
  ],
  prioridades: [
    { necesitas: 'que arranque sin acompañamiento', quien: 11, nombre: 'Ana', lugar: 1, motivo: 'Su plan ya trae el primer mes resuelto.' },
    { necesitas: 'orden en los costos', quien: 13, nombre: 'Carla', lugar: 3, motivo: 'Escribió los supuestos de cada monto.' },
  ],
  paraTodos: [pregunta('Cuéntame de una contratación que salió mal.'), pregunta('Un jefe quiere contratar a alguien que no cumple.')],
  porPersona: [
    [pregunta('¿Cómo llegaste al monto de tu presupuesto?')],
    [pregunta('¿Qué tienda cubrirías primero?')],
    [pregunta('¿A cuántas personas entrevistaste?')],
    [pregunta('¿Qué fechas son las correctas?')],
    [],
  ],
}

const PERSONAS: PersonaComparada[] = [
  persona({ postulacionId: 11, nombre: 'Ana Torres Quispe', lugar: 1, ponderada: '86,4', ponderadaValor: 86.42, notas: [82, 84, 89, 86, 88] }),
  persona({ postulacionId: 12, nombre: 'Bruno Salas Medina', lugar: 2, ponderada: '84,1', ponderadaValor: 84.1, notas: [91, 88, 80, 84, 82],
    frente: 'Casi empata con Ana, a 2,3 puntos', parejos: true, pretension: null }),
  persona({ postulacionId: 13, nombre: 'Carla Huamán Ríos', lugar: 3, ponderada: '79,4', ponderadaValor: 79.4, completa: false,
    etapasHechas: '3 de 4 etapas', notas: [74, 78, 81, 80, null], frente: 'A Carla le falta la Validación; su lugar puede cambiar' }),
  persona({ postulacionId: 14, nombre: 'Diego Paredes León', lugar: 4, ponderada: '77,1', ponderadaValor: 77.1, completa: false,
    etapasHechas: '2 de 4 etapas', notas: [85, 81, 72, null, null], masRiesgoso: 'Las fechas de su último empleo no coinciden',
    criticos: [{ texto: 'Las fechas de su último empleo no coinciden', detalle: null, estado: null }],
    requisitos: ['Disponibilidad para viajar'] }),
  persona({ postulacionId: 15, nombre: 'Elena Rojas Vidal', lugar: 5, ponderada: '90,0', ponderadaValor: 90, completa: false,
    etapasHechas: '1 de 4 etapas', notas: [88, 90, null, null, null], masRiesgoso: null, porVerificar: [] }),
]

const etapa = (codigo: string, nombre: string, corto: string, peso: string, pesa = true) => ({ codigo, nombre, corto, peso, pesa })

export function informe(cambios: Partial<InformeGeneral> = {}): InformeGeneral {
  return {
    vacanteId: 3,
    vacante: 'Analista de Recursos Humanos',
    empresa: 'Comercial Andina',
    estado: 'GENERADO',
    motivo: null,
    generadoEn: '2026-12-30T19:32:00Z',
    generadoPor: 'Lucía Paredes',
    cambios: [],
    sonLosPrimeros: true,
    primeros: [11, 12, 13, 14, 15],
    paraGenerar: [11, 12, 13, 14, 15],
    calificados: 8,
    vePretension: true,
    soloCv: false,
    titular: 'Ana va en primer lugar, con 2,3 puntos sobre Bruno',
    avisos: ['A Carla le falta la Validación; su lugar puede cambiar'],
    etapas: [
      etapa('CV', 'CV', 'CV', 'ya cuenta en Perfil Integral', false),
      etapa('PERFIL_INTEGRAL', 'Perfil Integral', 'Perfil', 'pesa 40 %'),
      etapa('PRUEBA_PUESTO', 'Prueba del puesto', 'Prueba', 'pesa 30 %'),
      etapa('SIMULACION', 'Simulación', 'Simul.', 'pesa 15 %'),
      etapa('VALIDACION', 'Validación', 'Valid.', 'pesa 15 %'),
    ],
    personas: PERSONAS,
    criterios: [
      criterio('VALIDACION', 'Cumple lo acordado', [nota(92), nota(78), null, null, null]),
      criterio('PRUEBA_PUESTO', 'Presupuesto', [nota(60), nota(90, { nota: '23', sobre: '/ 25', ajustada: true, motivoAjuste: 'Se corrigió una suma' }), nota(95), nota(50), null]),
      criterio('PRUEBA_PUESTO', 'Plan de trabajo', [nota(90, { porque: null }), nota(50), nota(80), nota(70), null]),
      criterio('PRUEBA_PUESTO', 'Costos', [null, null, nota(80), nota(65), null], 'Versión 2'),
      criterio('CV', 'Resultados demostrables', [nota(82), nota(91), nota(74), nota(85), nota(88)]),
    ],
    preguntas: [
      { clave: 'p1', deQue: 'la prueba', criterio: 'Plan de trabajo', enunciado: '¿Cómo sabrías que tu plan está funcionando?',
        respuestas: [
          { respuesta: 'Revisaría tres cosas cada semana.', demostro: 'Mide y pone un límite.' },
          { respuesta: 'Con un reporte quincenal.', demostro: null },
          { respuesta: 'Compararía lo gastado contra lo presupuestado.', demostro: 'Controla el gasto.' },
          { respuesta: 'Haría seguimiento constante.', demostro: 'No dice qué mediría.' },
          null,
        ] },
      { clave: 'p2', deQue: 'la prueba', criterio: 'Presupuesto', enunciado: '¿Cómo repartirías el presupuesto?',
        respuestas: [{ respuesta: 'Por tienda.', demostro: null }, { respuesta: 'Por mes.', demostro: null }, null, null, null] },
    ],
    textos: TEXTOS,
    candidatos: [
      ...PERSONAS.map((p) => ({ postulacionId: p.postulacionId, nombre: p.nombre, lugar: p.lugar, ponderada: p.ponderada, falta: p.completa ? null : 'Le falta la Validación' })),
      { postulacionId: 16, nombre: 'Fabio Ruiz Luna', lugar: 6, ponderada: '70,2', falta: 'Le faltan 3 etapas' },
      { postulacionId: 17, nombre: 'Gina Vela Soto', lugar: 7, ponderada: '66,0', falta: 'Le faltan 3 etapas' },
      { postulacionId: 18, nombre: 'Hugo Paz Lara', lugar: 8, ponderada: null, falta: 'Le faltan 3 etapas' },
    ],
    ...cambios,
  }
}
