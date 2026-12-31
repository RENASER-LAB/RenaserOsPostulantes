/**
 * El ranking enseña la etapa que dice su pestaña, y nada mas.
 *
 * Lo que compila perfectamente estando mal aqui:
 *
 *   -1. **Enseñar cifras de OTRA etapa junto a la columna de esta.** Las
 *      cuatro del backend —calificados, en curso, fallidos— salen de la cola
 *      que califica el CURRICULUM con IA y son identicas en las cinco
 *      pestañas. En la de la prueba decian «76 calificados» encima de setenta
 *      y ocho guiones, y la lectura natural era que la pantalla estaba rota.
 *   -0.5 **Dejar un guion sin explicar.** Significa cinco cosas distintas y la
 *      mas confusa es justo esa: el curriculum esta calificado y esta etapa no.
 *   0. **Traer a la tanda entera en las cinco pestañas.** Es de donde viene
 *      este archivo: la mesa de la prueba llevaba dentro a quien todavia no la
 *      ha rendido y a quien la paso hace dos semanas, con la nota de la prueba
 *      vacia o vieja al lado. Cinco listas iguales no son cinco mesas de
 *      decidir; son la misma lista cinco veces.
 *   1. **Ocultar sin decirlo.** Filtrar por defecto y dejar encima un resumen
 *      que habla de ocho personas sobre una tabla de tres es el indicador que
 *      miente, la regla que a este producto ya le costo respuestas perdidas.
 *      La cifra sale de contar las filas que se pintan.
 *   2. **Confundir los dos vacios.** «Todavia no hay postulaciones» y «nadie
 *      esta en esta etapa» mandan a buscar en sitios distintos, y el segundo es
 *      el estado NORMAL de Validacion y Decision en casi toda vacante.
 *   3. **Perder de vista a quien termino.** NO_CONTINUA, CONTRATADO y CERRADA
 *      no empiezan por el prefijo de ninguna etapa: con el filtro puesto no
 *      salen en ninguna de las cinco, y la unica forma de llegar a ellas es el
 *      escape. Si el escape no sobrevive a cambiar de pestaña, no sirve.
 *   4. **Avanzar a quien no se ve.** Una marca puesta sin filtro y escondida
 *      despues seguiria contando en el boton de avanzar en tanda.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { VacantePanelDetalle } from './Vacante'
import { ErrorApi } from '../api/cliente'
import type { FilaRanking, VersionBanco } from '../api/tipos'
import {
  ETAPAS_PANEL,
  laEtapaTieneRubrica,
  PONDERADO_EXPLICADO,
  resenasDichas,
  rotuloCortoDelGrupo,
} from './ranking'

const verRanking = vi.fn()
const volverABuscar = vi.fn()
const elegirInstrumento = vi.fn()
const pedirExcel = vi.fn()
const ponerNotaPrueba = vi.fn()
const mover = vi.fn()
/** La reapertura por requisito desde la ficha (diciembre de 2026). */
const reabrirEnLaFicha = vi.fn()
const avanzar = vi.fn()
/* Si la sesión puede mover postulaciones. Apagado por defecto, como un rol que no
   puede: así «Descartar…» no sale salvo en las pruebas que lo encienden. */
let PUEDE_MOVER = false

/**
 * La rubrica de la prueba, con UN criterio sin nota.
 *
 * ⚠️ **Es el caso de verdad y no un extremo inventado.** La rubrica decide
 * criterio por criterio quien lo mira, y los que dice que los mira una persona
 * NUNCA se le mandan a la IA: en la prueba de marketing la sustentacion en
 * video son 10 de los 100 puntos. El agente califica cinco de seis, la nota de
 * la etapa exige los seis, y hasta hoy no habia en toda la pantalla un sitio
 * donde escribir el que falta.
 *
 * ⚠️ **Las filas SIN nota tambien llegan**: `verNotas` recorre la rubrica y le
 * pega encima la nota si la hay. Si un dia devolviera solo lo calificado, el
 * criterio que falta seria justo el unico invisible y el boton no se pintaria
 * nunca — por eso la fixtura trae el nulo.
 */
let NOTAS_PRUEBA = [
  {
    criterioId: 31,
    nombre: 'Objetivo: la campaña está bien planteada',
    puntosMaximos: 22,
    puntaje: 18,
    explicacion: 'Plantea el objetivo con una cifra.',
    origen: 'AGENTE',
  },
  {
    criterioId: 36,
    nombre: 'Sustentación en video',
    puntosMaximos: 10,
    puntaje: null,
    explicacion: null,
    origen: null,
  },
]

/**
 * Una fila con lo justo: lo que la tabla lee de verdad.
 *
 * ⚠️ **`notaEtapa` depende de la etapa que se pida**, y por eso `notasPorEtapa`
 * es un mapa: es el único campo del ranking que cambia con `?etapa=`. Un mock
 * que devolviera la misma nota en las cinco pestañas no puede probar una
 * pantalla que va justamente de eso — y dejaría pasar en verde el fallo que
 * este archivo viene a fijar.
 */
const fila = (
  postulacionId: number,
  candidato: string,
  estado: string,
  notaEtapa: number | null,
  /* Para las pruebas de orden, filtro y descarga: la ciudad, la pretensión y el
     grupo se escriben aquí y el resto de la fila no estorba. */
  extra: Partial<FilaRanking> = {},
): FilaRanking => ({
  puesto: postulacionId - 90,
  postulacionId,
  uuid: `p${postulacionId}`,
  candidato,
  correo: `${candidato.toLowerCase().replaceAll(' ', '.')}@example.com`,
  estado,
  estadoNombre: estado,
  /* ⚠️ Los cuatro de la cola son SIN_EMPEZAR, EN_CURSO, TERMINADA y FALLIDA:
     «CALIFICADA» no existe, y una fixtura con un valor inalcanzable tapa justo
     el fallo que se viene a probar. */
  estadoCalificacion: 'TERMINADA',
  pasada: 'FINA',
  archivoNombre: null,
  grupoPrioridad: null,
  /* ⚠️ Nulas por defecto porque así llega HOY la base entera: la ciudad solo se
     le pide a quien crea cuenta desde ahora. Es el caso que obliga al filtro de
     ciudad a decir que todavía no hay ninguna en vez de abrir una lista vacía. */
  ciudad: null,
  ciudadCodigo: null,
  pretensionMin: null,
  pretensionMax: null,
  pretensionMoneda: null,
  pretensionDeclarada: null,
  pretensionDeclaradaMoneda: null,
  notaEtapa,
  notaCurriculum: null,
  adecuacion: null,
  potencial: null,
  altoRendimiento: null,
  confianzaEvidencia: null,
  resumen: null,
  riesgosCriticos: 0,
  fortalezas: 0,
  alertas: 0,
  actualizadoEn: null,
  notasCriterio: [],
  ...extra,
})

const EN_PERFIL = fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84)
/* La otra mitad de «de quién es la pelota»: tiene la evaluación pendiente y
   hasta que no la entregue no hay nada que decidir sobre ella. */
const LE_TOCA = fila(92, 'Fátima Quispe', 'PERFIL_TURNO_CANDIDATO', null)
/*
 * El caso que provocó todo esto: el currículum calificado —tiene nota de
 * perfil— y ninguna nota de la prueba, que es donde está parada. En la pestaña
 * de la prueba su fila es un guion junto a un contador que dice «calificados».
 */
const EN_PRUEBA = fila(93, 'Camila Reyes', 'PRUEBA_TURNO_CANDIDATO', 75)
const TERMINADA = fila(94, 'Lucía Ferrer', 'NO_CONTINUA', 52)

const TANDA = [EN_PERFIL, EN_PRUEBA, LE_TOCA, TERMINADA]

/**
 * Qué nota tiene cada quien en cada etapa, como en la base de verdad: las
 * cuatro se calificaron del currículum y ninguna llegó a rendir la prueba.
 */
const NOTAS_POR_ETAPA: Record<string, Record<number, number | null>> = {
  PERFIL_INTEGRAL: { 91: 84, 92: null, 93: 75, 94: 52 },
  PRUEBA_PUESTO: { 91: null, 92: null, 93: null, 94: null },
  SIMULACION: { 91: null, 92: null, 93: null, 94: null },
  VALIDACION: { 91: null, 92: null, 93: null, 94: null },
  DECISION: { 91: null, 92: null, 93: null, 94: null },
}

/*
  El banco publicado del nivel de la vacante: lo que de verdad va a responder
  quien postule. Se sirven tres para que el filtro tenga algo que hacer —el
  archivado y el de otro nivel no pueden salir— porque un unico banco pasa
  igual con el filtro roto.
*/
const BANCOS: VersionBanco[] = [
  {
    id: 15,
    tipoBanco: 'NIVEL' as const,
    nivelPuestoCodigo: 'MEDIO',
    etiqueta: 'Banco CAZATALENTOS · Medio',
    estado: 'PUBLICADA' as const,
    minutosObjetivo: 35,
    publicadaEn: '2026-08-28T18:38:57Z',
  },
  {
    id: 6,
    tipoBanco: 'NIVEL' as const,
    nivelPuestoCodigo: 'MEDIO',
    etiqueta: 'Banco RENASER v3 · Medio',
    estado: 'ARCHIVADA' as const,
    minutosObjetivo: null,
    publicadaEn: '2026-04-11T09:00:00Z',
  },
  {
    id: 13,
    tipoBanco: 'NIVEL' as const,
    nivelPuestoCodigo: 'DIRECCION',
    etiqueta: 'Banco CAZATALENTOS · Directivo',
    estado: 'PUBLICADA' as const,
    minutosObjetivo: 60,
    publicadaEn: '2026-08-28T18:38:10Z',
  },
]

const PUESTOS = [
  {
    id: 7,
    codigo: 'INFRA',
    nombre: 'Ingeniero de Infraestructura',
    nivelPuestoCodigo: 'MEDIO',
    familiaCodigo: 'TECNOLOGIA',
  },
]

/*
  Una vacante de verdad: con su puesto —de ahi sale el nivel, y del nivel el
  banco— y la evaluacion encendida.
*/
const VACANTE: {
  id: number
  titulo: string
  estado: string
  puestoId: number
  aplicaEvaluacion: boolean
  plantillaEvaluacionId: number | null
  versionPlantillaPruebaId: number | null
  versionPesosId: number | null
  instrumentoEtapaTecnica: string
  calificacionAutomatica: boolean
  minutosEtapaTecnica: number | null
} = {
  id: 1,
  titulo: 'Ingeniera',
  estado: 'PUBLICADA',
  puestoId: 7,
  aplicaEvaluacion: true,
  plantillaEvaluacionId: null,
  versionPlantillaPruebaId: null,
  versionPesosId: null,
  // Lo que trae toda vacante que ya existía: la prueba del puesto de siempre, con el
  // tiempo que diga su plantilla.
  instrumentoEtapaTecnica: 'PLANTILLA',
  calificacionAutomatica: false,
  minutosEtapaTecnica: null,
}

/* Una prueba generica —sin puesto— y otra escrita para OTRO puesto. */
const PLANTILLAS_PRUEBA = [
  { id: 1, nombre: 'Prueba de talento · convocatoria', puestoId: null, esActiva: true },
  { id: 2, nombre: 'Cuestionario técnico · Administrador General', puestoId: 99, esActiva: true },
]
/*
  Una version por plantilla, publicada, y un borrador que NO se puede elegir.

  ⚠️ Las fixturas llevan los campos de verdad —`estado` incluido— porque el
  desplegable ya los mira: con `{id, plantillaPruebaId, version}` a secas,
  `estado` seria `undefined` y el filtro de publicadas se comeria las tres.
*/
const VERSIONES_DE_SIEMPRE = [
  { id: 1, plantillaPruebaId: 1, version: 1, estado: 'PUBLICADA' },
  { id: 2, plantillaPruebaId: 2, version: 1, estado: 'PUBLICADA' },
  { id: 3, plantillaPruebaId: 1, version: 2, estado: 'BORRADOR' },
]
/* Mutable: una prueba lo cambia para el caso en que TODO sea borrador. */
let VERSIONES_PRUEBA = VERSIONES_DE_SIEMPRE

const listarVersionesBanco = vi.fn(() => Promise.resolve(BANCOS))
/* El plazo de quien se abre en la ficha: lo normal, sin prueba todavia. */
const verPlazoDePrueba = vi.fn(() =>
  Promise.resolve({
    existeIntento: false,
    venceEn: null,
    origen: null,
    iniciadoEn: null,
    entregadoEn: null,
    instrumento: 'PLANTILLA',
  }),
)
const desarchivarVacante = vi.fn((_id: number) => Promise.resolve(undefined))
const asignarPlantillaPrueba = vi.fn((_vacanteId: number, _versionId: number) =>
  Promise.resolve({}),
)
/* El interruptor del pase y su nota mínima: el gesto de la tuerca los manda juntos (QA-F04). */
const activarCalificacionAutomatica = vi.fn((_vacanteId: number, _activa: boolean) =>
  Promise.resolve(undefined),
)
const fijarNotaMinima = vi.fn((_vacanteId: number, _nota: number) => Promise.resolve(undefined))
/* De dónde salen las preguntas, justo debajo de la mínima en la misma tuerca (QA-F05). */
const elegirOrigen = vi.fn((_vacanteId: number, _origen: string) => Promise.resolve(undefined))

const sinRuido = {
  verVacante: () => Promise.resolve(VACANTE),
  /*
    ⚠️ **Las listas van vacias, no ausentes.** El componente las recorre en
    cuanto llega el desglose, y un `{}` pelado revienta con «no es iterable».
  */
  verDesgloseEvaluacion: () =>
    Promise.resolve({
      postulacionId: 91,
      estado: 'ENTREGADA',
      entregadaEn: null,
      notaEvaluacion: 70,
      cerradas: { nota: 80, preguntas: 4 },
      abiertas: [],
      alineacion: [],
      patrones: [],
    }),
  verEmbudo: () => Promise.resolve({ porEstado: {} }),
  /*
    `estados` va tipado y no inferido: como lista vacia sale `never[]`, y
    entonces el doble que SI trae estados —el de descartar sobre una postulacion
    ya cerrada— no le encaja al tipo del campo. Es el `esFinal` de ese catalogo
    lo que decide si se ofrece descartar.
  */
  verCatalogos: () =>
    Promise.resolve({
      areas: [],
      puestos: [],
      nivelesPuesto: [],
      estados: [] as { codigo: string; nombre: string; esFinal: boolean }[],
    }),
  /*
    ⚠️ **Las tres listas van vacías, no ausentes.** El componente las recorre en
    cuanto `perfil.data` existe, y un `{}` pelado revienta con «no es iterable»
    al abrir la primera ficha. Estas son las primeras pruebas que abren una fila,
    así que el doble tiene que parecerse a la respuesta de verdad.
  */
  verPerfilIntegral: () => Promise.resolve(PERFIL),
}

/**
 * El perfil de quien no tiene nada marcado, que es el caso por defecto.
 *
 * ⚠️ **Las tres listas van vacías, no ausentes**, por lo mismo que explica el
 * comentario de arriba. Las pruebas que sí quieren hallazgos pisan `PERFIL`, y
 * el `beforeEach` lo devuelve aquí para que no se lo lleven a la siguiente.
 */
const PERFIL_PELADO = {
  estadoCalificacion: 'TERMINADA',
  resumen: null,
  hallazgos: [] as unknown[],
  notasCriterio: [] as unknown[],
  alertas: [] as unknown[],
}

let PERFIL: typeof PERFIL_PELADO = PERFIL_PELADO

/**
 * La ficha que devuelve el doble.
 *
 * ⚠️ **`enlaces` tiene que ser una lista** —la ficha hace `.length` sin guarda—
 * y `puedeMoverPostulacion` se deja **fuera** del caso por defecto a proposito:
 * asi el boton de descartar no aparece en los noventa y tantos tests que abren
 * una ficha para mirar otra cosa, que es tambien lo que pasa de verdad con un
 * rol que no puede mover a nadie. Los tests que lo quieren lo encienden.
 */
const FICHA_PELADA = { candidato: 'Rodrigo Ayala', estado: 'PERFIL_POR_CONFIRMAR', enlaces: [] }

let FICHA: Record<string, unknown> = FICHA_PELADA

/*
  La ficha monta el bloque de las reseñas de empresas (V63). Por defecto quien
  mira no tiene ninguno de sus dos permisos —403—, que es cuando no se pinta
  nada: así las pruebas de la ficha siguen mirando lo que miraban.
*/
vi.mock('../api/resenas', async () => {
  const { ErrorApi } = await import('../api/cliente')
  return {
    verResenas: () => Promise.reject(new ErrorApi(403, 'Permiso denegado')),
    publicarResena: vi.fn(),
    editarResena: vi.fn(),
    borrarResena: vi.fn(),
    reportarRespuesta: vi.fn(),
  }
})

/* La entrada al informe general: por defecto quien mira no puede verlo y el botón no sale. */
let ENTRADA_AL_INFORME = { puedeVerlo: false, calificados: 0 }
vi.mock('../api/informeGeneral', () => ({
  verEntradaAlInformeGeneral: () => Promise.resolve(ENTRADA_AL_INFORME),
}))

vi.mock('../api/panel', () => ({
  verVacante: () => sinRuido.verVacante(),
  verEmbudo: () => sinRuido.verEmbudo(),
  verCatalogos: () => sinRuido.verCatalogos(),
  verRanking: (id: number, etapa?: string) => verRanking(id, etapa),
  descargarExcelDelRanking: (id: number, datos: unknown) => pedirExcel(id, datos),
  /*
    ⚠️ **Las tres del bloque de entregables tienen que estar.** `EntregablesDePrueba`
    se monta dentro de la ficha en la pestaña de la prueba, asi que sin ellas el
    doble no exporta lo que el componente importa y revientan los tests de esta
    ficha — que no van de entregables.
  */
  verEntregablesDePrueba: () => Promise.resolve([]),
  enlaceDeArchivo: () => Promise.reject(new Error('sin enlace en las pruebas')),
  descargarArchivo: () => Promise.reject(new Error('sin descarga en las pruebas')),
  listarRequisitos: () => Promise.resolve([]),
  listarPuestos: () => Promise.resolve(PUESTOS),
  listarVersionesBanco: () => listarVersionesBanco(),
  listarPlantillasPrueba: () => Promise.resolve(PLANTILLAS_PRUEBA),
  listarVersionesPesos: () => Promise.resolve([]),
  /*
    ⚠️ **Filtra por plantilla, como la ruta de verdad.** Devolviendo la lista
    entera a cada llamada, el desplegable salia con cada version repetida una
    vez por plantilla: el doble mentia sobre la forma del endpoint.
  */
  listarVersionesPrueba: (plantillaId: number) =>
    Promise.resolve(VERSIONES_PRUEBA.filter((v) => v.plantillaPruebaId === plantillaId)),
  verVersionDePrueba: (id: number) =>
    Promise.resolve({ version: VERSIONES_PRUEBA.find((v) => v.id === id) }),
  aplicarEvaluacion: () => Promise.resolve({}),
  asignarPlantillaEvaluacion: () => Promise.resolve({}),
  asignarPlantillaPrueba: (vacanteId: number, versionId: number) =>
    asignarPlantillaPrueba(vacanteId, versionId),
  asignarVersionPesos: () => Promise.resolve({ versionPesosId: 9, personasRecalculadas: 0 }),
  preverCambioDePesos: () =>
    Promise.resolve({ personasConNota: 0, cambia: true, versionNuevaId: 9, etapas: [] }),
  elegirInstrumentoTecnico: (vacanteId: number, datos: unknown) =>
    elegirInstrumento(vacanteId, datos),
  cerrarVacante: () => Promise.resolve({}),
  desarchivarVacante: (id: number) => desarchivarVacante(id),
  confirmarAvance: (postulacionId: number, motivo: string) => avanzar(postulacionId, motivo),
  crearRequisito: () => Promise.resolve({}),
  publicarVacante: () => Promise.resolve({}),
  quitarRequisito: () => Promise.resolve({}),
  activarCalificacionAutomatica: (vacanteId: number, activa: boolean) =>
    activarCalificacionAutomatica(vacanteId, activa),
  fijarNotaMinima: (vacanteId: number, nota: number) => fijarNotaMinima(vacanteId, nota),
  /*
    ⚠️ **`enlaces` tiene que ser una lista, no faltar.** La ficha hace
    `ficha.data.enlaces.length` sin guarda, así que un `{}` la revienta entera
    —y con ella la columna donde vive la rúbrica—. Estuvo así todo este tiempo
    porque hasta ahora ningún test abría una ficha.
  */
  verFicha: () => Promise.resolve(FICHA),
  reabrirPorRequisito: (postulacionId: number, motivo: string) => reabrirEnLaFicha(postulacionId, motivo),
  transicionar: (postulacionId: number, estadoDestino: string, motivo: string) =>
    mover(postulacionId, estadoDestino, motivo),
  verHistorial: () => Promise.resolve([]),
  volverABuscarEnElCv: (id: number) => volverABuscar(id),
  verPerfilIntegral: () => sinRuido.verPerfilIntegral(),
  verDesgloseEvaluacion: () => sinRuido.verDesgloseEvaluacion(),
  verMetricasValidacion: () => Promise.resolve([]),
  verNotasPrueba: () => Promise.resolve(NOTAS_PRUEBA),
  verNotasSimulacion: () => Promise.resolve([]),
  ponerNotaCriterioPrueba: (
    postulacionId: number,
    criterioId: number,
    puntaje: number,
    explicacion: string,
  ) => ponerNotaPrueba(postulacionId, criterioId, puntaje, explicacion),
  ponerNotaCriterioSimulacion: () => Promise.resolve(),
  verValidacion: () => Promise.resolve({}),
  calificarPruebaConIa: () => Promise.resolve({ estado: 'ENCOLADA' }),
  calificarPerfilIntegralConIa: () => Promise.resolve({ estado: 'ENCOLADA' }),
  cribaRapida: () => Promise.resolve({ estado: 'ENCOLADA' }),
  cribaFina: () => Promise.resolve({ estado: 'ENCOLADA' }),
  /*
    ⚠️ **Tiene que estar, aunque estas pruebas no vayan del plazo.**
    `PlazoDeUnaPersona` se monta dentro de la ficha en la pestaña de la prueba y
    lo PIDE al pintarse: sin este doble, el modulo falso no exporta lo que el
    componente importa y revienta la ficha entera.
  */
  verPlazoDePrueba: () => verPlazoDePrueba(),
  verCierrePrueba: () => Promise.resolve({}),
  fijarCierrePrueba: () => Promise.resolve({}),
  quitarCierrePrueba: () => Promise.resolve({}),
  fijarPlazoPropio: () => Promise.resolve({}),
  verRespuestasDePrueba: () => Promise.resolve([]),
  // La tarjeta de la prueba tecnica: sin ficha (404 = null) y sin cuestionario.
  verFichaDelPuesto: () => Promise.reject(new ErrorApi(404, 'No encontramos eso, o no es tuyo.')),
  verCuestionarioTecnico: () =>
    Promise.resolve({
      versionBancoId: null,
      estado: null,
      desactualizado: false,
      generacion: 'SIN_PEDIR',
      preguntas: [],
    }),
}))

const tanda = (filas: FilaRanking[], puedeVerPretension = true) => ({
  vacanteId: 1,
  vacante: 'Ingeniera',
  puesto: 'Ingeniera',
  nivelPuesto: 'MEDIO',
  total: filas.length,
  conPasadaFina: filas.length,
  calificados: filas.length,
  enCurso: 0,
  fallidos: 0,
  puedeVerPretension,
  puedeMoverPostulacion: PUEDE_MOVER,
  filas,
})

async function pintar(
  filas: FilaRanking[] = TANDA,
  puedeVerPretension = true,
  /** Lo que la tanda trae además: `puedeVerResenas`, por ejemplo. */
  extra: Record<string, unknown> = {},
  /** La dirección con la que se entra: «Abrir ficha» del visor llega con `?etapa=…&postulante=…`. */
  ruta = '/admin/vacantes/1',
) {
  verRanking.mockImplementation((_id: number, etapa = 'PERFIL_INTEGRAL') => {
    const notas = NOTAS_POR_ETAPA[etapa] ?? {}
    return Promise.resolve({
      ...tanda(
        filas.map((f) =>
          f.postulacionId in notas ? { ...f, notaEtapa: notas[f.postulacionId]! } : f,
        ),
        puedeVerPretension,
      ),
      ...extra,
    })
  })
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/admin/vacantes/:id" element={<VacantePanelDetalle />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: 'Ranking' })
  await waitFor(() => expect(losCortes()).toBeTruthy())

  /*
    La tuerca se abre aquí, para todas las pruebas.

    Desde la V53 la configuración vive detrás de un botón y se oculta con
    `hidden`, que sí saca su contenido del árbol accesible. Antes era un
    `<details>` cerrado, cuyo contenido jsdom deja igualmente accesible: las
    pruebas de la configuración funcionaban sin abrir nada, y en un navegador de
    verdad ese contenido no estaba a la vista. Abrirla aquí las deja probando lo
    mismo que ve una persona. Lo que la tuerca hace por sí misma —abrirse y
    cerrarse— se prueba aparte.
  */
  // Una vacante archivada no la tiene: dentro no hay nada que se pueda guardar,
  // así que el botón no se pinta. Ver «el detalle de una vacante archivada».
  const tuerca = screen.queryByRole('button', { name: 'Configuración de la vacante' })
  if (tuerca?.getAttribute('aria-expanded') === 'false') fireEvent.click(tuerca)
}

/** La del ranking es la primera de la pantalla; el `!` es de `noUncheckedIndexedAccess`. */
const laTabla = () => screen.getAllByRole('table')[0]!
const irA = (etapa: string) => fireEvent.click(screen.getByRole('tab', { name: etapa }))

/* Los tres cortes. Cada boton lleva su cifra pegada al rotulo, asi que se busca
   por lo que empieza y no por el texto entero. */
const losCortes = () => screen.getByRole('group', { name: 'Qué filas se ven' })
const elCorte = (empiezaPor: string) =>
  within(losCortes())
    .getAllByRole('button')
    .find((b) => (b.textContent ?? '').startsWith(empiezaPor))!
const verCorte = (empiezaPor: string) => fireEvent.click(elCorte(empiezaPor))
/** La cifra que lleva dentro cada corte. */
const cuantasEn = (empiezaPor: string) =>
  Number((elCorte(empiezaPor).textContent ?? '').match(/(\d+)$/)?.[1])

/**
 * Los nombres de la columna «Candidato», en el orden en el que se pintan.
 *
 * El botón del nombre y no la celda entera: debajo del nombre va el correo, y
 * `textContent` de la celda los pegaría los dos en una cadena. (El grupo de
 * prioridad vivía aquí y ya no: subió a su propia columna, «Veredicto».)
 */
const elOrdenDeLaTabla = () =>
  Array.from(laTabla().querySelectorAll('tbody tr')).map(
    (f) => f.querySelector('td:nth-child(3) button')?.textContent ?? '',
  )

/** La cabecera pulsable de una columna: el `<th>`, que es quien lleva `aria-sort`. */
const laCabecera = (nombre: string) =>
  within(laTabla()).getByRole('button', { name: new RegExp(nombre) }).closest('th')!
const ordenarPor = (nombre: string) =>
  fireEvent.click(within(laTabla()).getByRole('button', { name: new RegExp(nombre) }))

beforeEach(() => {
  verRanking.mockReset()
  pedirExcel.mockReset()
  pedirExcel.mockResolvedValue({ contenido: new Blob(['x']), nombre: 'ranking.xlsx' })
  /*
    jsdom no trae ninguna de las dos, y sin ellas la descarga revienta antes de
    que se pueda comprobar qué se mandó. Se sustituyen por espías: lo que este
    archivo prueba es la PETICIÓN —los ids y su orden—, no que el navegador sepa
    guardar un archivo.
  */
  URL.createObjectURL = vi.fn(() => 'blob:de-mentira')
  URL.revokeObjectURL = vi.fn()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  // Los espias y la vacante vuelven a su estado feliz: dos de estas pruebas los
  // cambian para su caso, y sin esto se lo llevarian a la siguiente.
  listarVersionesBanco.mockReset()
  listarVersionesBanco.mockResolvedValue(BANCOS)
  asignarPlantillaPrueba.mockReset()
  activarCalificacionAutomatica.mockReset()
  activarCalificacionAutomatica.mockResolvedValue(undefined)
  fijarNotaMinima.mockReset()
  fijarNotaMinima.mockResolvedValue(undefined)
  elegirOrigen.mockReset()
  elegirOrigen.mockResolvedValue(undefined)
  ponerNotaPrueba.mockReset()
  ponerNotaPrueba.mockResolvedValue(undefined)
  VERSIONES_PRUEBA = VERSIONES_DE_SIEMPRE
  PERFIL = PERFIL_PELADO
  FICHA = FICHA_PELADA
  mover.mockReset()
  mover.mockResolvedValue(undefined)
  avanzar.mockReset()
  avanzar.mockResolvedValue({})
  PUEDE_MOVER = false
  sinRuido.verCatalogos = () =>
    Promise.resolve({
      areas: [],
      puestos: [],
      nivelesPuesto: [],
      estados: [] as { codigo: string; nombre: string; esFinal: boolean }[],
    })
  sinRuido.verVacante = () => Promise.resolve(VACANTE)
})
afterEach(() => cleanup())

describe('el ranking filtra por la etapa de su pestaña', () => {
  /*
   * ⚠️ **Camila es el caso que trajo este corte.** Tiene nota del perfil —75— y
   * ya está rindiendo la prueba del puesto: sobre ella no hay nada que decidir
   * aquí, y el corte viejo la sacaba en esta misma pestaña por tener nota.
   */
  it('abre por quien espera una decisión, no por quien tiene nota', async () => {
    await pintar()
    const tabla = within(laTabla())
    expect(elCorte('Pendiente')).toHaveProperty('ariaPressed', 'true')
    expect(tabla.queryByText('Rodrigo Ayala')).toBeTruthy() // PERFIL_POR_CONFIRMAR
    expect(tabla.queryByText('Camila Reyes')).toBeNull() // con nota, pero ya en la prueba
    expect(tabla.queryByText('Fátima Quispe')).toBeNull() // en la etapa, pero le toca a ella
  })

  it('«le toca al candidato» enseña a quien tiene algo pendiente, y solo a ese', async () => {
    await pintar()
    verCorte('Le toca al candidato')
    await waitFor(() => expect(within(laTabla()).queryByText('Fátima Quispe')).toBeTruthy())
    const tabla = within(laTabla())
    // Rodrigo ya hizo lo suyo: espera decisión, y eso es el OTRO corte.
    expect(tabla.queryByText('Rodrigo Ayala')).toBeNull()
    expect(tabla.queryByText('Camila Reyes')).toBeNull()
  })

  /*
   * El motivo de que hagan falta los dos: son las dos mitades de «de quién es
   * la pelota». «Pendiente» se vacía en cuanto decides; el otro no se mueve
   * hasta que el candidato haga lo suyo, y perseguirlo es otro trabajo.
   */
  it('los dos primeros cortes reparten a la gente, no la repiten', async () => {
    await pintar()
    expect(cuantasEn('Pendiente')).toBe(1) // Rodrigo, «por confirmar»
    expect(cuantasEn('Le toca al candidato')).toBe(1) // Fátima, con su evaluación

    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    // Camila está rindiendo: nadie espera decisión, pero hay a quién perseguir.
    expect(cuantasEn('Pendiente')).toBe(0)
    expect(cuantasEn('Le toca al candidato')).toBe(1)
    verCorte('Le toca al candidato')
    await waitFor(() => expect(within(laTabla()).queryByText('Camila Reyes')).toBeTruthy())
    expect(within(laTabla()).queryByText('Rodrigo Ayala')).toBeNull()
  })

  /*
    ⚠️ **Una vacante recién abierta abre con los dos primeros cortes a cero**, y
    eso es la consecuencia aceptada de tener dos botones y no cuatro: quien
    acaba de postular espera al SISTEMA —que comprueba los requisitos—, así que
    ni hay decisión que tomar ni hay nada que reclamarle.

    Se pincha aquí para que sea una decisión y no un accidente: si un día se
    quiere que POSTULADA salga en algún corte, este caso se pone en rojo y se
    cambia a la vista, en vez de descubrirlo con una tanda de treinta que
    parece vacía.
  */
  it('quien acaba de postular no sale en ninguno de los dos primeros cortes', async () => {
    await pintar([fila(96, 'Recién Llegada', 'POSTULADA', null)])
    expect(cuantasEn('Pendiente')).toBe(0)
    expect(cuantasEn('Le toca al candidato')).toBe(0)
    expect(cuantasEn('Toda la tanda')).toBe(1)
    // Y el vacío manda al único sitio donde está.
    expect(within(laTabla()).getByText(/Toda la tanda/)).toBeTruthy()
    verCorte('Toda la tanda')
    await waitFor(() => expect(within(laTabla()).queryByText('Recién Llegada')).toBeTruthy())
  })

  it('con la plantilla, la pestaña de la prueba sí trae el lote de sus notas', async () => {
    // Rita entregó y sigue sin nota: es a quien alcanza el lote.
    await pintar([...TANDA, fila(97, 'Rita Entregó', 'PRUEBA_CALIFICANDO', null)])
    irA('Prueba del puesto')
    expect(await screen.findByRole('heading', { name: 'Las notas de la prueba' })).toBeTruthy()
  })

  it('cambia de gente al cambiar de pestaña', async () => {
    await pintar()
    verCorte('Le toca al candidato')
    await waitFor(() => expect(within(laTabla()).queryByText('Fátima Quispe')).toBeTruthy())
    irA('Prueba del puesto')
    await waitFor(() => expect(within(laTabla()).queryByText('Camila Reyes')).toBeTruthy())
    expect(within(laTabla()).queryByText('Rodrigo Ayala')).toBeNull()
  })

  it('cada corte lleva su cifra, contada de las filas y no de lo que se pinta', async () => {
    await pintar()
    expect(cuantasEn('Pendiente')).toBe(1)
    expect(cuantasEn('Le toca al candidato')).toBe(1)
    expect(cuantasEn('Toda la tanda')).toBe(4)
    // Con el corte puesto, la cifra de los otros dos no se mueve: si saliera de
    // lo visible, «Pendiente» diría siempre lo mismo que la tabla.
    verCorte('Toda la tanda')
    await waitFor(() => expect(cuantasEn('Pendiente')).toBe(1))
  })

  /*
   * ⚠️ Lo que provocó todo esto: las cuatro cifras del backend son de la cola
   * que califica el CURRÍCULUM y no cambian con la pestaña. En la de la prueba
   * decían «calificados» junto a una columna de guiones.
   */
  it('la cifra de arriba es de la etapa, y la del currículum dice que lo es', async () => {
    await pintar()
    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    // Ninguna tiene nota de la prueba, y la cifra del currículum sigue en 4.
    expect(screen.getByText(/0 de 4 con nota de la prueba/)).toBeTruthy()
    expect(screen.getByText(/eso es del currículum, no de esta etapa/)).toBeTruthy()
  })

  it('cada guion dice por qué está vacío', async () => {
    await pintar()
    irA('Prueba del puesto')
    await waitFor(() => expect(elCorte('Toda la tanda')).toBeTruthy())
    verCorte('Toda la tanda')
    const tabla = within(laTabla())
    await waitFor(() => expect(tabla.queryByText('Fátima Quispe')).toBeTruthy())
    /*
      ⚠️ **En la celda va el rótulo corto y la frase entera en el título.** El
      párrafo completo decidía el ancho de la columna Nota —diecinueve caracteres
      bajo dos dígitos— y en esta pestaña sale en casi todas las filas.
    */
    // Fátima y Rodrigo están en el perfil. Dice dónde están y no si ya pasaron
    // por la prueba: el estado retrocede, así que eso no se puede afirmar.
    const enOtra = tabla.getAllByText('en otra etapa')
    expect(enOtra).toHaveLength(2)
    expect(enOtra[0]!.title).toBe('Su proceso está en Perfil integral')
    // Camila SÍ está parada en la prueba, y le toca a ella.
    expect(tabla.getByText('no la ha hecho').title).toBe(
      'Le toca a la persona: aún no la ha hecho',
    )
    // Lucía terminó su proceso, que no es ninguna de las dos.
    expect(tabla.getByText('proceso cerrado').title).toBe(
      'Terminó su proceso sin nota de esta etapa',
    )
  })

  it('«le toca al candidato» deja fuera de las cinco pestañas a quien ya terminó', async () => {
    await pintar()
    verCorte('Le toca al candidato')
    for (const etapa of [
      'Perfil integral',
      'Prueba del puesto',
      'Simulación',
      'Validación',
      'Decisión',
    ]) {
      irA(etapa)
      await waitFor(() => expect(losCortes()).toBeTruthy())
      expect(within(laTabla()).queryByText('Lucía Ferrer')).toBeNull()
    }
  })
})

describe('el escape a la tanda entera', () => {
  it('trae de vuelta a todos, incluida la terminada', async () => {
    await pintar()
    verCorte('Le toca al candidato')
    await waitFor(() => expect(within(laTabla()).queryByText('Lucía Ferrer')).toBeNull())
    verCorte('Toda la tanda')
    await waitFor(() => expect(within(laTabla()).queryByText('Lucía Ferrer')).toBeTruthy())
    expect(within(laTabla()).queryByText('Camila Reyes')).toBeTruthy()
  })

  /*
   * Sobrevive al cambio de pestaña, y por eso el filtro vive en el padre: la
   * tabla se remonta entera con `key={etapa}`. Un escape que se cierra solo al
   * mirar la etapa siguiente obliga a volver a pedirlo cinco veces.
   */
  it('el corte elegido sigue puesto al cambiar de pestaña', async () => {
    await pintar()
    verCorte('Toda la tanda')
    await waitFor(() => expect(within(laTabla()).queryByText('Lucía Ferrer')).toBeTruthy())
    irA('Decisión')
    await waitFor(() => expect(elCorte('Toda la tanda')).toHaveProperty('ariaPressed', 'true'))
    expect(within(laTabla()).queryByText('Lucía Ferrer')).toBeTruthy()
  })
})

/*
 * «Abrir ficha» del visor de informes llega con `?etapa=…&postulante=…` (F-4).
 * La ficha tiene que abrirse aunque la persona no espere una decisión: con el
 * corte por defecto su fila no existía y la pantalla decía «Nadie espera tu
 * decisión…».
 */
describe('«Informe general», junto a «Ver informes» (spec informe-del-grupo)', () => {
  afterEach(() => {
    ENTRADA_AL_INFORME = { puedeVerlo: false, calificados: 0 }
  })

  it('AC-01 · sale en el ranking y sigue ahí al cambiar de pestaña', async () => {
    ENTRADA_AL_INFORME = { puedeVerlo: true, calificados: 3 }
    await pintar()
    const boton = await screen.findByRole('link', { name: 'Informe general' })
    expect(boton.getAttribute('href')).toBe('/admin/vacantes/1/informe-general')
    expect(boton.parentElement).toBe(screen.getByRole('link', { name: 'Ver informes' }).parentElement)
    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    expect(screen.getByRole('link', { name: 'Informe general' })).toBeTruthy()
  })

  it('AC-18 · a quien le falta un permiso no le sale', async () => {
    await pintar()
    expect(screen.getByRole('link', { name: 'Ver informes' })).toBeTruthy()
    expect(screen.queryByText('Informe general')).toBeNull()
  })
})

describe('«Abrir ficha» desde el visor de informes', () => {
  const desdeElVisor = (postulante: number, etapa = 'PERFIL_INTEGRAL') =>
    pintar(TANDA, true, {}, `/admin/vacantes/1?etapa=${etapa}&postulante=${postulante}`)

  it('a quien espera una decisión lo abre en «Pendiente»', async () => {
    await desdeElVisor(91)
    await waitFor(() => expect(document.getElementById('ficha-91')).toBeTruthy())
    expect(elCorte('Pendiente')).toHaveProperty('ariaPressed', 'true')
  })

  it('a quien le toca algo lo abre en «Le toca al candidato», con su ficha abierta', async () => {
    await desdeElVisor(92)
    await waitFor(() => expect(document.getElementById('ficha-92')).toBeTruthy())
    expect(elCorte('Le toca al candidato')).toHaveProperty('ariaPressed', 'true')
    expect(screen.queryByText(/Nadie espera tu decisión/)).toBeNull()
  })

  it('a quien no está en ninguno de los dos lo abre en «Toda la tanda»', async () => {
    await desdeElVisor(94)
    await waitFor(() => expect(document.getElementById('ficha-94')).toBeTruthy())
    expect(elCorte('Toda la tanda')).toHaveProperty('ariaPressed', 'true')
  })

  /*
   * F-6: la ficha abierta mide más que la pantalla, y centrarla dejaba la fila
   * con el nombre y la barra de informes por encima. Se trae arriba la FILA de
   * la persona, que tiene la ficha justo debajo, y una sola vez.
   */
  const filasLlevadas = () => {
    const llevadas: { fila: Element; opciones: unknown }[] = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (
      this: Element,
      opciones?: boolean | ScrollIntoViewOptions,
    ) {
      if (this.tagName === 'TR') llevadas.push({ fila: this, opciones })
    })
    return llevadas
  }

  it('trae arriba de la pantalla la fila de la persona, con su ficha debajo (F-6)', async () => {
    const llevadas = filasLlevadas()
    await desdeElVisor(94)
    await waitFor(() => expect(llevadas).toHaveLength(1))
    const { fila, opciones } = llevadas[0]!
    expect(opciones).toEqual({ block: 'start' })
    expect(within(fila as HTMLElement).getByText('Lucía Ferrer')).toBeTruthy()
    expect(fila.nextElementSibling?.querySelector('#ficha-94')).toBeTruthy()
    // Cuando la ficha termina de cargar no se vuelve a mover la pantalla.
    await within(document.getElementById('ficha-94')!).findByText(/Postuló el/)
    expect(llevadas).toHaveLength(1)
  })

  it('sin venir del visor no mueve la pantalla', async () => {
    const llevadas = filasLlevadas()
    await pintar(TANDA)
    await waitFor(() => expect(within(laTabla()).getByText('Rodrigo Ayala')).toBeTruthy())
    expect(llevadas).toHaveLength(0)
  })

  it('después, el corte es de quien lo pulsa', async () => {
    await desdeElVisor(94)
    await waitFor(() => expect(elCorte('Toda la tanda')).toHaveProperty('ariaPressed', 'true'))
    verCorte('Pendiente')
    await waitFor(() => expect(elCorte('Pendiente')).toHaveProperty('ariaPressed', 'true'))
    expect(within(laTabla()).queryByText('Lucía Ferrer')).toBeNull()
  })
})

describe('la celda de la prueba del puesto dice en qué punto está', () => {
  /*
    ⚠️ **El guion de esta columna tenía tres significados y escribía uno solo:
    «sin cerrar».** No se parecen: no la terminó, el sistema la cerró al vencer
    el plazo, o la entregó una persona y falta calificarla. Solo la última es
    trabajo del equipo, y confundirlas manda a perseguir a quien ya hizo lo suyo.

    ⚠️ **El caso no se deduce aquí**: llega decidido del backend en
    `estadoPrueba`, porque desde el navegador los tres se ven igual —una nota
    vacía—. Estas filas traen el campo y ninguna nota, que es la situación real.
  */
  const enLaPrueba = (
    id: number,
    nombre: string,
    estado: string,
    estadoPrueba: FilaRanking['estadoPrueba'],
    notaEtapa: number | null = null,
  ) => fila(id, nombre, estado, notaEtapa, { estadoPrueba })

  /** La tabla de la pestaña de la prueba, con la tanda entera a la vista. */
  const laPestanaDeLaPrueba = async (filas: FilaRanking[]) => {
    await pintar(filas)
    irA('Prueba del puesto')
    // La tabla se remonta entera al cambiar de pestaña (`key={etapa}`): hasta que
    // no vuelve la botonera no hay corte que pulsar.
    await waitFor(() => expect(losCortes()).toBeTruthy())
    verCorte('Toda la tanda')
    await waitFor(() => expect(within(laTabla()).queryByText(filas[0]!.candidato)).toBeTruthy())
    return within(laTabla())
  }

  it('cada fila dice en qué va su prueba, y ninguna «Prueba incompleta» (V89, AC-03, AC-04)', async () => {
    const tabla = await laPestanaDeLaPrueba([
      enLaPrueba(95, 'Sin Abrir', 'PRUEBA_TURNO_CANDIDATO', 'SIN_EMPEZAR'),
      enLaPrueba(96, 'Entregada A Mano', 'PRUEBA_POR_CONFIRMAR', 'PENDIENTE_CALIFICACION'),
      enLaPrueba(97, 'La Está Haciendo', 'PRUEBA_TURNO_CANDIDATO', 'EN_CURSO'),
    ])

    expect(tabla.getByText('Sin empezar')).toBeTruthy()
    expect(tabla.getByText('En curso')).toBeTruthy()
    expect(tabla.getByText('Pendiente de calificación')).toBeTruthy()
    // Y las copias anteriores no sobreviven en ninguna fila.
    expect(tabla.queryByText('sin cerrar')).toBeNull()
    expect(tabla.queryByText('Prueba incompleta')).toBeNull()
  })

  /*
    Quien no la completó sale en la tabla, solo en «Toda la tanda» (V89): con
    «No la completó» en tinta y qué le faltó al pasar el ratón.
  */
  it('quien no la completó sale en «Toda la tanda» y no en «Le toca al candidato» (AC-01)', async () => {
    const tabla = await laPestanaDeLaPrueba([
      fila(95, 'Beto Gil', 'PRUEBA_TURNO_CANDIDATO', null, {
        estadoPrueba: 'NO_COMPLETADA',
        detallePrueba: {
          abiertaEn: '2026-11-18T20:00:00Z',
          entregadaEn: '2026-11-18T21:41:00Z',
          venceEn: '2026-11-18T21:40:00Z',
          queFalto: 'le faltaron 4 preguntas y «Tablero.xlsx»',
        },
      }),
      enLaPrueba(96, 'La Está Haciendo', 'PRUEBA_TURNO_CANDIDATO', 'EN_CURSO'),
    ])

    const etiqueta = tabla.getByText('No la completó')
    expect(etiqueta.getAttribute('title')).toMatch(
      /^Se le acabó el tiempo el 18 nov.*: le faltaron 4 preguntas y «Tablero\.xlsx»$/,
    )
    expect(screen.getByText(/1 no la completó/)).toBeTruthy()

    verCorte('Le toca al candidato')
    await waitFor(() => expect(within(laTabla()).queryByText('La Está Haciendo')).toBeTruthy())
    expect(within(laTabla()).queryByText('Beto Gil')).toBeNull()
  })

  /* «Avanzar» no la mueve (V89, AC-06): a los demás marcados sí. */
  it('«Avanzar» no mueve a quien no la completó y la barra dice por qué', async () => {
    avanzar.mockResolvedValue({})
    await laPestanaDeLaPrueba([
      fila(95, 'Beto Gil', 'PRUEBA_TURNO_CANDIDATO', null, { estadoPrueba: 'NO_COMPLETADA' }),
      enLaPrueba(96, 'Ana Calificada', 'PRUEBA_POR_CONFIRMAR', 'CALIFICADA', 80),
    ])
    fireEvent.click(screen.getByRole('checkbox', { name: 'Avanza Beto Gil' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Avanza Ana Calificada' }))
    fireEvent.change(screen.getByLabelText(/^Motivo \(/), { target: { value: 'Pasan' } })
    fireEvent.click(screen.getByRole('button', { name: 'Avanzar a 2 personas' }))

    await waitFor(() =>
      expect(screen.getByText(/No avanzaron: Beto Gil \(no completó la prueba\)/)).toBeTruthy(),
    )
    expect(avanzar.mock.calls.map((c) => c[0])).toEqual([96])
    expect(screen.getByText(/Avanzaron: Ana Calificada\./)).toBeTruthy()
  })

  /*
    Quien no llegó a la etapa técnica conserva el indicador de siempre —el que
    dice dónde está parado— y nunca aparece como trabajo del equipo.
  */
  it('quien no ha llegado a la etapa técnica no entra en la bandeja del equipo', async () => {
    const tabla = await laPestanaDeLaPrueba([
      enLaPrueba(95, 'Aún En Perfil', 'PERFIL_POR_CONFIRMAR', 'NO_APLICA'),
    ])

    expect(tabla.getByText('en otra etapa')).toBeTruthy()
    expect(tabla.queryByText('Pendiente de calificación')).toBeNull()
    expect(tabla.queryByText('Prueba incompleta')).toBeNull()
  })

  /* Con nota se pinta la nota, y un cero es una nota. */
  it('una prueba calificada enseña su número, aunque sea un cero', async () => {
    const tabla = await laPestanaDeLaPrueba([
      enLaPrueba(95, 'Sacó Cero', 'PRUEBA_POR_CONFIRMAR', 'CALIFICADA', 0),
    ])

    expect(tabla.getByText('0')).toBeTruthy()
    expect(tabla.queryByText('Prueba incompleta')).toBeNull()
    expect(tabla.queryByText('Pendiente de calificación')).toBeNull()
  })
})

describe('los tres vacíos no se confunden', () => {
  it('sin nadie a quien perseguir nombra el escape y no dice que no haya postulaciones', async () => {
    await pintar()
    verCorte('Le toca al candidato')
    irA('Validación')
    await waitFor(() =>
      expect(screen.getByText(/Nadie tiene nada pendiente en Validación/)).toBeTruthy(),
    )
    // El escape, nombrado con las palabras que lleva escritas el botón.
    expect(within(laTabla()).getByText(/Toda la tanda/)).toBeTruthy()
    expect(screen.queryByText(/Todavía no hay postulaciones/)).toBeNull()
  })

  /*
   * El tercero es el más frecuente al abrir: nadie espera una decisión. No es
   * lo mismo que «no hay a quién perseguir», así que cada vacío dice lo suyo y
   * los dos mandan al mismo escape: la tanda entera, que es donde está quien no
   * espera a ninguna persona.
   */
  it('sin nadie que revisar lo dice, y no lo confunde con lo pendiente', async () => {
    await pintar()
    irA('Simulación')
    await waitFor(() =>
      expect(screen.getByText(/Nadie espera tu decisión en Simulación/)).toBeTruthy(),
    )
    expect(within(laTabla()).getByText(/Toda la tanda/)).toBeTruthy()
    expect(screen.queryByText(/Nadie tiene nada pendiente en Simulación/)).toBeNull()
  })

  it('sin ninguna postulación lo dice, y no culpa al filtro', async () => {
    await pintar([])
    expect(screen.getByText(/Todavía no hay postulaciones/)).toBeTruthy()
    expect(screen.queryByText(/Nadie está en/)).toBeNull()
  })
})

describe('las cinco cifras de la tanda', () => {
  /** El recuadro cuyo rótulo empieza por lo que se le pasa, y su cifra. */
  const cifraDe = (rotulo: string | RegExp) =>
    Number(screen.getByText(rotulo).closest('div')?.querySelector('b')?.textContent)

  /*
    ⚠️ **Salen de las filas de ESTA etapa, no de los contadores del backend.**
    Los del backend son de la cola que califica el currículum y valen lo mismo en
    las cinco pestañas: la vacante manda `calificados: 4` y en la pestaña de la
    prueba nadie tiene nota. Si las cifras salieran de ahí, los recuadros dirían
    lo mismo en las dos pestañas.
  */
  it('cuentan lo de la pestaña, no lo que manda la cabecera del backend', async () => {
    await pintar()
    verCorte('Toda la tanda')
    // En el perfil: 84, 75 y 52 tienen nota; Fátima no.
    expect(cifraDe(/ya calificados/)).toBe(3)

    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    verCorte('Toda la tanda')
    // En la prueba nadie la tiene, aunque el backend siga diciendo «4 calificados».
    await waitFor(() => expect(cifraDe(/ya calificados/)).toBe(0))
  })

  it('la mediana y la media son las de las notas con nota', async () => {
    await pintar()
    verCorte('Toda la tanda')
    // 52, 75, 84 → mediana 75, media 70,3.
    expect(cifraDe('nota mediana de la tanda /100')).toBe(75)
    expect(cifraDe('nota media de la tanda /100')).toBe(70.3)
  })

  /*
    ⚠️ **El rótulo dice el número.** Es 70 escrito a mano porque la nota mínima
    que la vacante sí declara no viaja por la API. «Con 70 o más» es comprobable;
    «llegan al mínimo» afirmaría conocer un mínimo que la pantalla no ha leído.
  */
  it('el corte se dice en el rótulo, y cuenta a quien lo alcanza', async () => {
    await pintar()
    verCorte('Toda la tanda')
    expect(screen.getByText('con 70 o más')).toBeTruthy()
    expect(cifraDe('con 70 o más')).toBe(2) // 84 y 75; el 52 no.
  })

  it('sin nadie calificado no inventa un cero: pone una raya', async () => {
    await pintar([fila(95, 'Sin nota', 'POSTULADA', null)])
    verCorte('Toda la tanda')
    expect(
      screen.getByText('nota mediana de la tanda /100').closest('div')?.querySelector('b')?.textContent,
    ).toBe('—')
  })
})

describe('los criterios como columnas de color', () => {
  /** Una tanda con los criterios del currículum ya calificados. */
  const CON_CRITERIOS = [
    fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84, {
      notasCriterio: [
        {
          criterio: 'Resultados demostrables',
          codigo: 'CV_RESULTADOS',
          puntaje: 20,
          maximo: 25,
          peso: 25,
          explicacion: 'Cifras concretas en tres puestos.',
          origen: 'AGENTE',
          confianza: 88,
          motivoAjuste: null,
        },
        {
          criterio: 'Complejidad y alcance',
          codigo: 'CV_COMPLEJIDAD',
          puntaje: null,
          maximo: 20,
          peso: 20,
          explicacion: null,
          origen: null,
          confianza: null,
          motivoAjuste: null,
        },
      ],
    }),
  ]

  const encender = () =>
    fireEvent.click(screen.getByRole('checkbox', { name: /Ver los criterios/ }))

  /*
    ⚠️ **En la prueba del puesto las columnas son las de SU rúbrica.**

    Hasta aquí las cinco pestañas enseñaban las mismas ocho del currículum y en
    la técnica se apagaban a propósito, porque eran ocho criterios del CV con
    pinta de ser de la prueba. Ahora el ranking trae los de la plantilla que
    rindió cada candidato —caja, divisas—, así que se pintan.

    Se comprueba lo que decide el ancho: la cabecera es una letra, y el nombre
    entero **con su peso** vive en el título y en la leyenda de debajo.
  */
  const CON_RUBRICA_DE_PRUEBA = [
    fila(95, 'Rodrigo Ayala', 'PRUEBA_POR_CONFIRMAR', 78, {
      notasCriterio: [
        {
          criterio: 'Manejo y control de caja',
          codigo: 'CAJA',
          puntaje: 18,
          // ⚠️ En una rúbrica de prueba el peso y el máximo son el MISMO número:
          // los cien puntos los reparte ella, criterio a criterio.
          maximo: 20,
          peso: 20,
          explicacion: 'Cuadre diario con arqueo, en tres monedas.',
          origen: 'AGENTE',
          confianza: 90,
          motivoAjuste: null,
        },
        {
          criterio: 'Conocimiento del negocio de divisas',
          codigo: 'DIVISAS',
          puntaje: null,
          maximo: 15,
          peso: 15,
          explicacion: null,
          origen: null,
          confianza: null,
          motivoAjuste: null,
        },
      ],
    }),
  ]

  it('en la prueba del puesto se pintan los criterios de su rúbrica', async () => {
    await pintar(CON_RUBRICA_DE_PRUEBA)
    irA('Prueba del puesto')
    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: /Ver los criterios/ })).toBeTruthy(),
    )
    encender()

    const cabecera = within(laTabla()).getByText('C').closest('th')!
    expect(cabecera.textContent).toBe('C')
    expect(cabecera.title).toBe('Manejo y control de caja · peso 20')
    // La nota se escribe sobre su máximo, que aquí es lo que vale el criterio.
    expect(within(laTabla()).getByText('18/20')).toBeTruthy()
    // Y la leyenda traduce la letra sin necesidad de ratón.
    expect(screen.getByText('Caja')).toBeTruthy()
  })

  /*
    ⚠️ **La columna del ponderado es la unica que depende de la PESTAÑA.** Todas
    las demas dependen de lo que traiga la tanda. Si se colara en las otras
    cuatro, ensenaria la misma cifra bajo cinco cabeceras distintas —el fallo del
    «76 calificados encima de setenta y ocho guiones» otra vez—.
  */
  it('el ponderado se ve en la prueba del puesto y en ninguna otra pestana', async () => {
    await pintar([
      fila(95, 'Rodrigo Ayala', 'PRUEBA_POR_CONFIRMAR', 73, {
        ponderado: { sobre100: 78.14, cv: 76.5, perfil: 82, prueba: 73 },
      }),
    ])

    expect(within(laTabla()).queryByText('Ponderado')).toBeNull()

    irA('Prueba del puesto')
    await waitFor(() => expect(within(laTabla()).getByText('Ponderado')).toBeTruthy())
    expect(within(laTabla()).getByText('78.14')).toBeTruthy()
  })

  /** El desglose no ocupa columnas: vive en el titulo de la celda. */
  it('el desglose de las tres notas viaja en el titulo, no en la tabla', async () => {
    await pintar([
      fila(95, 'Rodrigo Ayala', 'PRUEBA_POR_CONFIRMAR', 73, {
        ponderado: { sobre100: 78.14, cv: 76.5, perfil: 82, prueba: 73 },
      }),
    ])
    irA('Prueba del puesto')
    await waitFor(() => expect(within(laTabla()).getByText('Ponderado')).toBeTruthy())

    const celda = within(laTabla()).getByText('78.14')
    expect(celda.title).toContain('perfil integral 82')
    expect(celda.title).toContain('prueba del puesto 73')
    expect(celda.title).toContain('76.5')
  })

  /*
    Sin las dos notas, un guion — y el titulo diciendo CUAL falta, que es lo
    accionable: manda a la pestaña donde esa persona esta parada.
  */
  it('sin las dos notas pinta un guion que dice cual falta', async () => {
    // Rindio la prueba y espera decision —por eso no se cae del corte— y su
    // perfil integral todavia no esta calificado: sin las dos no hay mezcla.
    await pintar([
      fila(95, 'Rodrigo Ayala', 'PRUEBA_POR_CONFIRMAR', 73, {
        ponderado: { sobre100: null, cv: null, perfil: null, prueba: 73 },
      }),
    ])
    irA('Prueba del puesto')
    await waitFor(() => expect(within(laTabla()).getByText('Ponderado')).toBeTruthy())

    const elPorQue = within(laTabla()).getByTitle(/falta la del perfil integral/)
    expect(elPorQue.textContent).toBe('—')
  })

  it('arrancan apagados: la tabla no crece sin que nadie lo pida', async () => {
    await pintar(CON_CRITERIOS)
    expect(screen.getByRole('checkbox', { name: /Ver los criterios/ })).toHaveProperty(
      'checked',
      false,
    )
    expect(within(laTabla()).queryByText(/Resultados demostrables/)).toBeNull()
  })

  /*
    ⚠️ **La cabecera lleva el nombre CORTO, no el largo.** Ese ancho decide si la
    tabla entera cabe en la pantalla: debajo solo hay dos dígitos y encima cabía
    «Resultados demostrables». El largo no se pierde — va en el `title`, que es
    donde se consulta una vez y no una por fila.
  */
  /*
    ⚠️ **La cabecera es SOLO la letra.** El peso vivia aqui debajo y era quien
    decidia el ancho de la columna —«no pondera» la estiraba a 87 px— para un
    dato que se consulta al entender una nota, no al barrer una columna. Baja a
    la leyenda, donde ya se explica cada letra.
  */
  it('encendidos, la cabecera es SOLO una letra: el peso no esta ahi', async () => {
    await pintar(CON_CRITERIOS)
    encender()
    const cabecera = within(laTabla()).getByText('R').closest('th')!
    expect(cabecera.textContent).toBe('R')
    expect(cabecera.textContent).not.toContain('peso')
    // El nombre entero Y su peso: los dos viven en el título, no bajo la letra.
    expect(cabecera.title).toBe('Resultados demostrables · peso 25')
    expect(within(laTabla()).queryByText('Resultados demostrables')).toBeNull()
    expect(within(laTabla()).getByText('20/25')).toBeTruthy()
  })

  it('el peso se lee en la leyenda, junto a su letra', async () => {
    await pintar(CON_CRITERIOS)
    encender()
    const leyenda = screen.getByText('Resultados').closest('span')!
    expect(leyenda.textContent).toContain('peso 25')
    // Y el que no pondera lo dice con palabras, no con un «peso 0».
    const sinPeso = screen.getByText('Complejidad').closest('span')!
    expect(sinPeso.textContent).toContain('peso 20')
  })

  /*
    ⚠️ **Una letra sola no se sostiene sin esto.** Una «R» encima de un 43 no
    dice nada, y dejar su significado solo detras del cursor no existe con
    teclado ni en una impresion. La leyenda va SIEMPRE debajo de la tabla.
  */
  it('la leyenda dice que es cada letra, sin pedir el cursor', async () => {
    await pintar(CON_CRITERIOS)
    encender()
    const leyenda = screen.getByText('Resultados').closest('p')!
    expect(leyenda.textContent).toContain('R')
    expect(leyenda.textContent).toContain('Resultados')
    expect(leyenda.textContent).toContain('Complejidad')
  })

  /*
    ⚠️ **Un hueco no es un cero ni un rojo.** Sin nota puede ser que la IA no
    haya llegado o que ese criterio lo puntúe una persona. El `title` lo dice, y
    la celda no lleva ninguno de los tres tonos.
  */
  it('un criterio sin nota sale como hueco, y el título lo explica', async () => {
    await pintar(CON_CRITERIOS)
    encender()
    const celda = within(laTabla()).getByTitle(/Complejidad y alcance: todavía sin nota/)
    expect(celda.textContent).toBe('—')
  })

  /*
    ⚠️ **Fuera del currículum no salen, y no es por el ancho.** `notasCriterio`
    viene SIEMPRE del currículum: en la pestaña de la prueba serían columnas del
    CV con pinta de ser de la prueba, que es el fallo que el ranking arrastraba.
  */
  it('el interruptor no existe fuera de las etapas del currículum', async () => {
    await pintar(CON_CRITERIOS)
    expect(screen.queryByRole('checkbox', { name: /Ver los criterios/ })).toBeTruthy()
    irA('Prueba del puesto')
    expect(screen.queryByRole('checkbox', { name: /Ver los criterios/ })).toBeNull()
  })

  it('la leyenda solo aparece cuando hay colores que leer', async () => {
    await pintar(CON_CRITERIOS)
    expect(screen.queryByText(/cubre 70 % o más/)).toBeNull()
    encender()
    expect(screen.getByText(/cubre 70 % o más/)).toBeTruthy()
    // El hueco va nombrado con sus dos causas: es lo que impide leerlo como un cero.
    expect(screen.getByText(/ese criterio lo\s+puntúa una persona/)).toBeTruthy()
  })
})

/*
  El selector de columnas y lo que vigila que la tabla siga cuadrada.

  ⚠️ **Contar solo cabeceras no prueba nada.** Así se escaparon las dos pruebas
  de aquí: apagar Veredicto quitaba su `<th>` y dejaba su `<td>` en cada fila,
  así que la cabecera daba la cuenta buena y la tabla salía corrida una columna
  —«No priorizado» bajo ESTADO, el estado bajo CIUDAD y la ciudad sin cabecera—.
  Cada comprobación de aquí mira las FILAS: cuántas celdas tienen y qué hay
  debajo de las cabeceras que se pueden reconocer.
*/

/**
 * Los rótulos de la cabecera de la tabla, en orden. La flecha de orden no tiene
 * texto. Solo los de ESTA tabla: la ficha abierta puede traer otra dentro.
 */
const cabecerasDeLaTabla = () =>
  Array.from(laTabla().querySelectorAll(':scope > thead > tr > th')).map(
    (th) => th.textContent?.trim() ?? '',
  )

/**
 * Las filas de personas, sin la de la ficha abierta ni la del «no hay»: las que
 * empiezan por la casilla de avanzar.
 */
const filasDePersonas = () =>
  Array.from(laTabla().querySelectorAll<HTMLTableRowElement>(':scope > tbody > tr')).filter((tr) =>
    tr.cells[0]?.querySelector('input[aria-label^="Avanza"]'),
  )

/**
 * La tabla cuadra: cada fila tiene tantas celdas como cabeceras, y debajo de
 * cada cabecera que se reconoce por su dato está ese dato y no el de al lado.
 *
 * ⚠️ Las anclas son las columnas cuyo contenido se sabe sin repetir la lógica
 * de la pantalla —el nombre, el puesto, el estado, la ciudad, el veredicto—.
 * Una celda de más o de menos en cualquier punto de la fila corre al menos una
 * de ellas, y el mensaje dice en qué situación pasó.
 */
function laTablaCuadra(tanda: FilaRanking[], situacion: string) {
  const rotulos = cabecerasDeLaTabla()
  const bajo = (rotulo: string) => rotulos.indexOf(rotulo)
  const filas = filasDePersonas()
  expect(filas.length, `${situacion}: la tabla no tiene filas`).toBeGreaterThan(0)
  for (const tr of filas) {
    const celdas = Array.from(tr.cells)
    expect(
      celdas.length,
      `${situacion}: una fila con ${celdas.length} celdas bajo ${rotulos.length} cabeceras (${rotulos.join(' | ')})`,
    ).toBe(rotulos.length)
    const nombre = celdas[bajo('Candidato')]?.querySelector('button')?.textContent
    const persona = tanda.find((f) => f.candidato === nombre)
    expect(persona, `${situacion}: bajo «Candidato» no hay nadie de la tanda`).toBeDefined()
    const dato = (rotulo: string) => celdas[bajo(rotulo)]?.textContent
    if (bajo('#') >= 0) {
      expect(dato('#'), `${situacion}: bajo «#»`).toBe(String(persona!.puesto))
    }
    if (bajo('Veredicto') >= 0) {
      expect(dato('Veredicto'), `${situacion}: bajo «Veredicto»`).toBe(
        rotuloCortoDelGrupo(persona!.grupoPrioridad) ?? '—',
      )
    }
    if (bajo('Estado') >= 0) {
      // Las dos líneas del estado, pegadas: `textContent` no pone el « · ».
      expect(dato('Estado'), `${situacion}: bajo «Estado»`).toBe(
        persona!.estadoNombre.replace(' · ', ''),
      )
    }
    if (bajo('Ciudad') >= 0) {
      expect(dato('Ciudad'), `${situacion}: bajo «Ciudad»`).toBe(persona!.ciudad ?? '—')
    }
    // Las reseñas de empresas (V63): solo existe con el permiso y encendida a mano.
    if (bajo('Reseñas') >= 0) {
      expect(dato('Reseñas'), `${situacion}: bajo «Reseñas»`).toBe(
        resenasDichas(persona!) ?? '—',
      )
    }
  }
}

/** El menú «Columnas» entero: el `<details>` que abre su `summary`. */
const elSelector = () => screen.getByText('Columnas', { selector: 'summary' }).closest('details')!
const abrirSelector = () =>
  fireEvent.click(screen.getByText('Columnas', { selector: 'summary' }))
/** Marca o desmarca una casilla del menú por lo que dice. */
const alternarColumna = (nombre: string) =>
  fireEvent.click(within(elSelector()).getByRole('checkbox', { name: nombre }))
/**
 * Lo que dice cada casilla del menú, sin el interruptor de los criterios.
 *
 * ⚠️ **Sale de la pantalla, no de una lista escrita aquí.** El menú pinta una
 * casilla por cada columna que la tabla marca como ocultable; recorriéndolo, una
 * columna nueva queda cubierta sin tocar esta prueba.
 */
const casillasDelSelector = () =>
  within(elSelector())
    .getAllByRole('checkbox')
    .map((casilla) => casilla.closest('label')?.textContent?.trim() ?? '')
    .filter((rotulo) => !rotulo.startsWith('Ver los criterios'))

/**
 * Una tanda donde existen TODAS las columnas ocultables.
 *
 * Con ciudad y pretensión —si nadie las trae, esas columnas no salen y no se
 * probarían—, con criterios para poder encenderlos, con veredicto y ponderado.
 * Y una persona sin nada de eso: sus guiones también tienen que irse con su
 * columna.
 */
const CRITERIOS_DE_RODRIGO = [
  {
    criterio: 'Resultados demostrables',
    codigo: 'CV_RESULTADOS',
    puntaje: 20,
    maximo: 25,
    peso: 25,
    explicacion: 'Cifras concretas en tres puestos.',
    origen: 'AGENTE',
    confianza: 88,
    motivoAjuste: null,
  },
  {
    criterio: 'Complejidad y alcance',
    codigo: 'CV_COMPLEJIDAD',
    puntaje: null,
    maximo: 20,
    peso: 20,
    explicacion: null,
    origen: null,
    confianza: null,
    motivoAjuste: null,
  },
]
const TANDA_CON_TODO = [
  fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84, {
    estadoNombre: 'Perfil Integral · por confirmar',
    grupoPrioridad: 'ALTA',
    ciudad: 'Lima',
    pretensionDeclarada: 3500,
    pretensionDeclaradaMoneda: 'PEN',
    notasCriterio: CRITERIOS_DE_RODRIGO,
    ponderado: { sobre100: 78.14, cv: 76.5, perfil: 82, prueba: 73 },
    // Solo se ve con `puedeVerResenas` y la columna encendida: ver la red de abajo.
    resenas: { promedio: 4.5, cantidad: 3 },
  }),
  fila(93, 'Camila Reyes', 'PRUEBA_TURNO_CANDIDATO', 75, {
    estadoNombre: 'Prueba del puesto · le toca al candidato',
    grupoPrioridad: 'NO_PRIORIZADO',
    ciudad: 'Arequipa — Camaná',
    ponderado: { sobre100: null, cv: 70, perfil: 75, prueba: null },
  }),
  fila(94, 'Lucía Ferrer', 'NO_CONTINUA', 52, { estadoNombre: 'No continúa' }),
]

/**
 * La tanda entera en la pestaña pedida, con sus tres filas ya pintadas. `extra`
 * es lo que la tanda trae además: `puedeVerResenas`, por ejemplo.
 */
async function pintarConTodo(pestana = 'Perfil integral', extra: Record<string, unknown> = {}) {
  await pintar(TANDA_CON_TODO, true, extra)
  // «Toda la tanda» sobrevive al cambio de pestaña: así las cinco tienen filas.
  verCorte('Toda la tanda')
  if (pestana !== 'Perfil integral') irA(pestana)
  await waitFor(() => expect(filasDePersonas()).toHaveLength(TANDA_CON_TODO.length))
}

describe('elegir qué columnas se ven', () => {
  it('apagar una columna la quita de la cabecera y de todas las filas', async () => {
    await pintarConTodo()
    expect(within(laTabla()).queryByRole('columnheader', { name: 'Estado' })).toBeTruthy()
    abrirSelector()
    alternarColumna('Estado')
    await waitFor(() =>
      expect(within(laTabla()).queryByRole('columnheader', { name: 'Estado' })).toBeNull(),
    )
    // Y de las filas: ninguna celda con el estado de nadie.
    for (const persona of TANDA_CON_TODO) {
      const estado = persona.estadoNombre.split(' · ')[0]!
      expect(within(laTabla()).queryByText(estado)).toBeNull()
    }
    laTablaCuadra(TANDA_CON_TODO, 'sin Estado')
  })

  /*
    ⚠️ **El `colSpan` de la fila de detalle sale de la MISMA lista.** Si se
    filtrara solo la cabecera, la fila abierta mediría más que la tabla y el
    bloque de dentro saldría descuadrado — el fallo clásico de esta pantalla.
  */
  it('el ancho de la fila de detalle sigue a las columnas que quedan', async () => {
    await pintar()
    const columnasAntes = laTabla().querySelectorAll('thead th').length
    abrirSelector()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Estado' }))
    await waitFor(() =>
      expect(laTabla().querySelectorAll('thead th').length).toBe(columnasAntes - 1),
    )
    fireEvent.click(screen.getByText('Rodrigo Ayala'))
    await waitFor(() => {
      const detalle = laTabla().querySelector('td[colspan]')
      expect(detalle?.getAttribute('colspan')).toBe(String(columnasAntes - 1))
    })
  })

  it('«Ver todas» las devuelve de una vez, con sus celdas', async () => {
    await pintarConTodo()
    const columnasAntes = cabecerasDeLaTabla()
    abrirSelector()
    alternarColumna('Estado')
    alternarColumna('Veredicto')
    await waitFor(() => expect(cabecerasDeLaTabla()).toHaveLength(columnasAntes.length - 2))
    laTablaCuadra(TANDA_CON_TODO, 'sin Estado ni Veredicto')
    fireEvent.click(screen.getByRole('button', { name: 'Ver todas' }))
    await waitFor(() => expect(cabecerasDeLaTabla()).toEqual(columnasAntes))
    laTablaCuadra(TANDA_CON_TODO, 'tras «Ver todas»')
  })

  it('el candidato no está entre las que se pueden apagar', async () => {
    await pintar()
    abrirSelector()
    expect(screen.queryByRole('checkbox', { name: 'Candidato' })).toBeNull()
  })

  /*
    Las reseñas de empresas (V63): la única columna que arranca apagada. Ni
    cambia el orden de la tanda ni pesa en ninguna nota: solo se lee.
  */
  it('AC-23: «Reseñas» sale apagada; al encenderla dice «4,5 (3)» o «—»', async () => {
    const conResenas = TANDA.map((f, i) =>
      i === 0 ? { ...f, resenas: { promedio: 4.5, cantidad: 3 } } : f,
    )
    await pintar(conResenas, true, { puedeVerResenas: true })
    // La tanda entera: el corte por defecto deja fuera a quien no espera a la empresa.
    verCorte('Toda la tanda')
    const ordenAntes = elOrdenDeLaTabla()
    expect(within(laTabla()).queryByRole('columnheader', { name: /Reseñas/ })).toBeNull()
    expect(screen.getByText('1 oculta')).toBeTruthy()

    abrirSelector()
    const casilla = screen.getByRole('checkbox', { name: /Reseñas de empresas/ })
    expect((casilla as HTMLInputElement).checked).toBe(false)
    fireEvent.click(casilla)

    await waitFor(() =>
      expect(within(laTabla()).queryByRole('columnheader', { name: /Reseñas/ })).toBeTruthy(),
    )
    expect(within(laTabla()).getByRole('button', { name: /4,5 \(3\)/ })).toBeTruthy()
    expect(within(laTabla()).getAllByTitle('Sin reseñas de empresas').length).toBe(
      TANDA.length - 1,
    )
    // Encenderla no reordena nada: el orden sigue siendo el del servidor.
    expect(elOrdenDeLaTabla()).toEqual(ordenAntes)
  })

  it('AC-27: sin el permiso, ni está en el menú ni cuenta como oculta', async () => {
    await pintar(TANDA, true, { puedeVerResenas: false })
    expect(screen.queryByText(/oculta/)).toBeNull()
    abrirSelector()
    expect(screen.queryByRole('checkbox', { name: /Reseñas/ })).toBeNull()
  })

  /*
    ⚠️ **El fallo de la captura.** La celda del veredicto era la única ocultable
    pintada sin `ve(...)`: al apagarla se iba la cabecera y la celda se quedaba,
    y cada fila corría una columna a la derecha. En «Perfil integral», la única
    pestaña con Veredicto desde la spec `veredicto-solo-en-el-perfil-integral`.
  */
  it('apagar Veredicto se lleva su celda de cada fila, y Estado y Ciudad siguen con lo suyo', async () => {
    await pintarConTodo()
    expect(within(laTabla()).getByText('Alta')).toBeTruthy()
    abrirSelector()
    alternarColumna('Veredicto')

    expect(within(laTabla()).queryByRole('columnheader', { name: 'Veredicto' })).toBeNull()
    // Ni la píldora ni el guion de quien todavía no tiene veredicto.
    expect(within(laTabla()).queryByText('Alta')).toBeNull()
    expect(within(laTabla()).queryByText('No priorizado')).toBeNull()
    laTablaCuadra(TANDA_CON_TODO, 'sin Veredicto')
    // La cabecera acaba donde acaban las filas: Ciudad es la última de las dos,
    // y ninguna celda queda a su derecha sin rótulo.
    expect(cabecerasDeLaTabla().at(-1)).toBe('Ciudad')
  })

  it('con Veredicto apagado la leyenda se va y el botón dice «1 oculta»', async () => {
    await pintarConTodo()
    expect(screen.getByText('Prioridad alta')).toBeTruthy()
    abrirSelector()
    alternarColumna('Veredicto')
    expect(screen.queryByText('Prioridad alta')).toBeNull()
    // En singular desde la V63: exacta, para que «1 ocultas» no pase.
    expect(
      within(screen.getByText('Columnas', { selector: 'summary' })).getByText('1 oculta'),
    ).toBeTruthy()
  })

  /*
    Vuelve a su sitio de siempre en «Perfil integral»: detrás de Nota, delante
    de Estado. Y marcar y desmarcar deprisa no deja la tabla a medias.
  */
  it('Veredicto vuelve a su sitio al marcarlo y con «Ver todas»', async () => {
    await pintarConTodo()
    const deSiempre = cabecerasDeLaTabla()
    expect(deSiempre.indexOf('Veredicto')).toBe(deSiempre.indexOf('Nota') + 1)
    expect(deSiempre.indexOf('Estado')).toBe(deSiempre.indexOf('Veredicto') + 1)
    abrirSelector()

    alternarColumna('Veredicto')
    alternarColumna('Veredicto')
    expect(cabecerasDeLaTabla()).toEqual(deSiempre)
    laTablaCuadra(TANDA_CON_TODO, 'Veredicto marcado otra vez')

    for (let vez = 0; vez < 5; vez++) alternarColumna('Veredicto')
    expect(cabecerasDeLaTabla()).not.toContain('Veredicto')
    laTablaCuadra(TANDA_CON_TODO, 'tras cinco pulsaciones seguidas')

    fireEvent.click(within(elSelector()).getByRole('button', { name: 'Ver todas' }))
    expect(cabecerasDeLaTabla()).toEqual(deSiempre)
    laTablaCuadra(TANDA_CON_TODO, 'Veredicto de vuelta con «Ver todas»')
  })

  it('con Veredicto apagado, la ficha abierta ocupa el ancho entero', async () => {
    await pintarConTodo()
    abrirSelector()
    alternarColumna('Veredicto')
    fireEvent.click(within(laTabla()).getByText('Rodrigo Ayala'))
    await waitFor(() => expect(laTabla().querySelector('#ficha-91')).toBeTruthy())
    const ficha = laTabla().querySelector<HTMLTableCellElement>('#ficha-91')!
    expect(ficha.colSpan).toBe(cabecerasDeLaTabla().length)
    laTablaCuadra(TANDA_CON_TODO, 'sin Veredicto y con la ficha abierta')
  })

  it('con Veredicto apagado, el «no hay» de un filtro ocupa el ancho entero', async () => {
    await pintarConTodo()
    abrirSelector()
    alternarColumna('Veredicto')
    fireEvent.change(screen.getByRole('searchbox', { name: /buscar por nombre/i }), {
      target: { value: 'nadie se llama así' },
    })
    const aviso = await screen.findByText(/Ningún resultado con estos filtros/)
    expect(aviso.closest('td')!.colSpan).toBe(cabecerasDeLaTabla().length)
  })

  /*
    ⚠️ **La casilla del ponderado se leía como un párrafo.** El menú escribe el
    nombre entero de cada columna, y el del ponderado era su explicación: seis
    líneas. La explicación no se pierde: sigue en la cabecera de la tabla.
  */
  it('la casilla del ponderado dice «Ponderado» y ninguna trae la explicación', async () => {
    await pintarConTodo('Prueba del puesto')
    abrirSelector()
    expect(within(elSelector()).getByRole('checkbox', { name: 'Ponderado' })).toBeTruthy()
    expect(casillasDelSelector()).toContain('Ponderado')
    for (const rotulo of casillasDelSelector()) {
      expect(rotulo).not.toContain('No es la nota final')
    }
  })

  it('la explicación del ponderado sale en su cabecera, y el botón solo ordena', async () => {
    await pintarConTodo('Prueba del puesto')
    const boton = within(laTabla()).getByRole('button', { name: 'Ponderado' })
    expect(boton.title).toBe('Ordenar por Ponderado')
    // Sobre la palabra —el botón llena la celda y su título taparía el de ella—.
    expect(within(boton).getByText('Ponderado').title).toBe(PONDERADO_EXPLICADO)
    expect(boton.closest('th')!.title).toBe(PONDERADO_EXPLICADO)
    expect(PONDERADO_EXPLICADO).toContain('No es la nota final')
  })

  it('con los criterios encendidos, el menú los nombra enteros y no por su letra', async () => {
    await pintarConTodo()
    abrirSelector()
    fireEvent.click(within(elSelector()).getByRole('checkbox', { name: /Ver los criterios/ }))
    expect(cabecerasDeLaTabla()).toContain('R')
    const casillas = casillasDelSelector()
    expect(casillas).toContain('Resultados demostrables')
    expect(casillas).toContain('Complejidad y alcance')
    expect(casillas).not.toContain('R')
    expect(casillas).not.toContain('C')
  })

  /*
    ⚠️ **«N ocultas» habla de la tabla que se ve.** Un criterio apagado sigue en
    la memoria del menú al desactivar «Ver los criterios» —para que vuelva oculto
    al encenderlos—, pero su columna ya no existe: el botón decía «1 ocultas» y
    ofrecía «Ver todas» con todas las casillas marcadas. Con una sola, «1 oculta»
    en singular desde la V63.
  */
  it('apagar un criterio y luego los criterios no deja «1 oculta» ni «Ver todas»', async () => {
    await pintarConTodo()
    abrirSelector()
    const interruptor = () =>
      within(elSelector()).getByRole('checkbox', { name: /Ver los criterios/ })
    const resumen = () => screen.getByText('Columnas', { selector: 'summary' })

    fireEvent.click(interruptor())
    alternarColumna('Resultados demostrables')
    expect(within(resumen()).getByText('1 oculta')).toBeTruthy()
    expect(within(elSelector()).queryByRole('button', { name: 'Ver todas' })).toBeTruthy()

    fireEvent.click(interruptor())
    // Ni «1 oculta» ni «N ocultas».
    expect(resumen().textContent).not.toMatch(/oculta/)
    expect(within(elSelector()).queryByRole('button', { name: 'Ver todas' })).toBeNull()
    for (const casilla of within(elSelector()).getAllByRole('checkbox')) {
      if (casilla !== interruptor()) expect((casilla as HTMLInputElement).checked).toBe(true)
    }
    laTablaCuadra(TANDA_CON_TODO, 'criterios apagados con uno oculto dentro')

    // Con otra columna apagada cuenta esa sola, y no la del criterio.
    alternarColumna('Estado')
    expect(within(resumen()).getByText('1 oculta')).toBeTruthy()

    // Al volver a encenderlos, el criterio sigue oculto y vuelve a contar.
    fireEvent.click(interruptor())
    expect(resumen().textContent).toContain('2 ocultas')
    expect(cabecerasDeLaTabla()).not.toContain('R')
    expect(cabecerasDeLaTabla()).toContain('C')
    laTablaCuadra(TANDA_CON_TODO, 'criterios encendidos de nuevo, uno oculto')
  })

  /*
    Las apagadas viven en la tabla de cada pestaña, que se monta de nuevo al
    cambiar: la pestaña nueva lo enseña todo, y el Ponderado apagado en la prueba
    no deja ni celda ni hueco en las otras. El Veredicto no sale en «Decisión»
    porque allí no existe (spec `veredicto-solo-en-el-perfil-integral`), no
    porque se apagara en la prueba, donde tampoco está.
  */
  it('cambiar de pestaña con columnas apagadas no deja rastro', async () => {
    await pintarConTodo('Prueba del puesto')
    abrirSelector()
    alternarColumna('Estado')
    alternarColumna('Ponderado')
    laTablaCuadra(TANDA_CON_TODO, 'prueba sin Estado ni Ponderado')

    irA('Decisión')
    await waitFor(() => expect(filasDePersonas()).toHaveLength(TANDA_CON_TODO.length))
    expect(cabecerasDeLaTabla()).toContain('Estado')
    expect(cabecerasDeLaTabla()).not.toContain('Veredicto')
    expect(cabecerasDeLaTabla()).not.toContain('Ponderado')
    laTablaCuadra(TANDA_CON_TODO, 'Decisión después de apagar en la prueba')

    irA('Prueba del puesto')
    await waitFor(() => expect(filasDePersonas()).toHaveLength(TANDA_CON_TODO.length))
    expect(cabecerasDeLaTabla()).toContain('Ponderado')
    laTablaCuadra(TANDA_CON_TODO, 'de vuelta en la prueba')
  })
})

/*
  ⚠️ **La red que impide que vuelva a pasar, con cualquier columna.** En cada
  pestaña, con los criterios apagados y —donde hay rúbrica— encendidos, apaga
  cada columna del menú de una en una, y luego todas acumuladas; tras cada paso
  la tabla tiene que seguir cuadrada. La lista sale del menú y las pestañas de
  `ETAPAS_PANEL`: una columna o una etapa nueva entra sola.
*/
describe('ninguna columna apagada descuadra la tabla', () => {
  function recorrerElMenu(situacion: string) {
    const nombres = casillasDelSelector()
    expect(nombres.length, `${situacion}: el menú no ofrece columnas`).toBeGreaterThan(0)
    const deSiempre = cabecerasDeLaTabla()
    laTablaCuadra(TANDA_CON_TODO, `${situacion}, con todas`)

    for (const nombre of nombres) {
      alternarColumna(nombre)
      expect(cabecerasDeLaTabla(), `${situacion}: apagar «${nombre}»`).toHaveLength(
        deSiempre.length - 1,
      )
      laTablaCuadra(TANDA_CON_TODO, `${situacion}, sin «${nombre}»`)
      alternarColumna(nombre)
      expect(cabecerasDeLaTabla(), `${situacion}: volver a marcar «${nombre}»`).toEqual(deSiempre)
      laTablaCuadra(TANDA_CON_TODO, `${situacion}, «${nombre}» de vuelta`)
    }

    // Varias a la vez: se acumulan hasta dejar solo las que no se pueden apagar.
    nombres.forEach((nombre, i) => {
      alternarColumna(nombre)
      laTablaCuadra(TANDA_CON_TODO, `${situacion}, sin ${nombres.slice(0, i + 1).join(', ')}`)
    })
    expect(cabecerasDeLaTabla()).toHaveLength(deSiempre.length - nombres.length)

    fireEvent.click(within(elSelector()).getByRole('button', { name: 'Ver todas' }))
    expect(cabecerasDeLaTabla()).toEqual(deSiempre)
    laTablaCuadra(TANDA_CON_TODO, `${situacion}, tras «Ver todas»`)
  }

  it.each(ETAPAS_PANEL.map((e) => [e.nombre, e.codigo] as const))(
    'en «%s», con y sin los criterios',
    async (pestana, codigo) => {
      /*
        Con el permiso de las reseñas (V63), para que su celda —escrita a mano,
        como la del veredicto— entre en la red. Arranca apagada: se enciende
        antes de recorrer, y así el menú parte de «todas a la vista».
      */
      await pintarConTodo(pestana, { puedeVerResenas: true })
      abrirSelector()
      expect(cabecerasDeLaTabla()).not.toContain('Reseñas')
      alternarColumna('Reseñas de empresas')
      expect(cabecerasDeLaTabla().at(-1)).toBe('Reseñas')
      recorrerElMenu(`«${pestana}»`)

      // Donde hay rúbrica el interruptor sale, y con él se recorre otra vez.
      const interruptor = within(elSelector()).queryByRole('checkbox', {
        name: /Ver los criterios/,
      })
      expect(Boolean(interruptor), `«${pestana}»: el interruptor de los criterios`).toBe(
        laEtapaTieneRubrica(codigo),
      )
      if (interruptor) {
        fireEvent.click(interruptor)
        expect(cabecerasDeLaTabla()).toContain('R')
        recorrerElMenu(`«${pestana}» con los criterios`)
      }
    },
  )
})

describe('el veredicto es el grupo de prioridad', () => {
  it('sube a columna propia, y sin semáforo', async () => {
    await pintar([
      fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84, { grupoPrioridad: 'ALTA' }),
    ])
    expect(within(laTabla()).getByRole('columnheader', { name: 'Veredicto' })).toBeTruthy()
    /*
      ⚠️ **La píldora lleva el rótulo corto y el nombre entero en el título.**
      «Potencial con riesgo» son veinte caracteres y decidían el ancho de esta
      columna entera; el nombre completo está en el título y en la leyenda de
      debajo, igual que las letras de los criterios.
    */
    const pildora = within(laTabla()).getByText('Alta')
    expect(pildora.title).toBe('Prioridad alta')
    // Y la leyenda lo traduce sin necesidad de ratón.
    expect(screen.getByText('Prioridad alta')).toBeTruthy()
    /*
      ⚠️ **Y solo el que hay.** La leyenda sale de las filas, no del catálogo:
      `INCOMPATIBLE` existe en el backend y hoy no lo escribe nadie, así que
      explicarlo sería prometer un rótulo que no aparece en ninguna fila.
    */
    expect(screen.queryByText('Incompatible')).toBeNull()
    expect(screen.queryByText('Potencial con riesgo')).toBeNull()
  })

  /*
    El guion es «la IA todavía no ha calificado su currículum»: el grupo se
    asigna al terminar esa pasada, así que una fila recién postulada no lo trae.
  */
  it('sin grupo pone una raya, no una etiqueta inventada', async () => {
    await pintar([fila(92, 'Fátima Quispe', 'POSTULADA', null)])
    verCorte('Toda la tanda')
    const fila92 = laTabla().querySelectorAll('tbody tr td')
    expect(Array.from(fila92).some((c) => c.textContent === '—')).toBe(true)
  })
})

/*
  El Veredicto, solo en «Perfil integral» (spec
  `veredicto-solo-en-el-perfil-integral`).

  ⚠️ **Es el grupo de prioridad, y el backend lo calcula una vez, con la nota
  del PERFIL.** En las otras cuatro pestañas contradecía la nota de al lado —un
  95 en la prueba junto a «No priorizado»—, así que allí no hay cabecera, ni
  celda, ni guion, ni leyenda, ni casilla en «Columnas». `grupoPrioridad` sigue
  llegando en todas: lo que se prueba es que no se pinta.
*/
describe('el Veredicto, solo en «Perfil integral»', () => {
  /** Los cuatro rótulos cortos del catálogo, que en ninguna otra pestaña pueden salir. */
  const ROTULOS_DE_GRUPO = ['Alta', 'Con riesgo', 'No priorizado', 'Incompatible']

  /**
   * La tanda con todas las columnas y los tres grupos que el backend escribe
   * hoy, más quien todavía no tiene: así la leyenda del perfil tiene «Prioridad
   * alta» y «Potencial con riesgo» que echar en falta en las demás.
   */
  const TANDA_CON_LOS_GRUPOS = [
    ...TANDA_CON_TODO,
    fila(95, 'Martín Salas Ugarte', 'PRUEBA_POR_CONFIRMAR', 69, {
      estadoNombre: 'Prueba del puesto · por confirmar',
      grupoPrioridad: 'POTENCIAL_CON_RIESGO',
      riesgosCriticos: 1,
      ciudad: 'Cusco — Cusco',
      notasCriterio: CRITERIOS_DE_RODRIGO,
      ponderado: { sobre100: 71.5, cv: 68, perfil: 69, prueba: 74 },
    }),
  ]

  /** Las cuatro pestañas que ya no lo tienen, con su código. */
  const SIN_VEREDICTO = ETAPAS_PANEL.filter((e) => e.codigo !== 'PERFIL_INTEGRAL').map(
    (e) => [e.nombre, e.codigo] as const,
  )

  /** La tanda entera en la pestaña pedida, con todas sus filas ya pintadas. */
  async function pintarEn(pestana: string, filas: FilaRanking[] = TANDA_CON_LOS_GRUPOS) {
    await pintar(filas)
    // «Toda la tanda» sobrevive al cambio de pestaña: así las cinco tienen filas.
    verCorte('Toda la tanda')
    if (pestana !== 'Perfil integral') irA(pestana)
    await waitFor(() => expect(filasDePersonas()).toHaveLength(filas.length))
  }

  /** Ninguna celda de ninguna fila dice un grupo, ni lo lleva en su título. */
  function sinRotulosDeGrupo(situacion: string) {
    for (const tr of filasDePersonas()) {
      for (const td of Array.from(tr.cells)) {
        expect(ROTULOS_DE_GRUPO, `${situacion}: una celda dice «${td.textContent}»`).not.toContain(
          td.textContent?.trim(),
        )
      }
    }
    expect(laTabla().querySelector('[title="Prioridad alta"]'), situacion).toBeNull()
    expect(laTabla().querySelector('[title="Potencial con riesgo"]'), situacion).toBeNull()
  }

  it('AC-01: en «Perfil integral» sigue igual: cabecera, píldoras, leyenda y casilla', async () => {
    await pintarEn('Perfil integral')
    const cabeceras = cabecerasDeLaTabla()
    expect(cabeceras.indexOf('Veredicto')).toBe(cabeceras.indexOf('Nota') + 1)
    // La píldora con el rótulo corto y el nombre entero en el título emergente.
    expect(within(laTabla()).getByText('Alta').title).toBe('Prioridad alta')
    expect(within(laTabla()).getByText('Con riesgo').title).toBe('Potencial con riesgo')
    expect(within(laTabla()).getByText('No priorizado')).toBeTruthy()
    // La leyenda, con los que hay en la tanda.
    expect(screen.getByText('Prioridad alta')).toBeTruthy()
    expect(screen.getByText('Potencial con riesgo')).toBeTruthy()
    // Quien todavía no tiene grupo lleva un guion bajo «Veredicto».
    laTablaCuadra(TANDA_CON_LOS_GRUPOS, 'perfil integral')
    abrirSelector()
    expect(within(elSelector()).getByRole('checkbox', { name: 'Veredicto' })).toBeTruthy()
    expect(casillasDelSelector()).toContain('Veredicto')
  })

  it.each(SIN_VEREDICTO)(
    'AC-02 a AC-05: en «%s» no hay cabecera, ni rótulos, ni leyenda, ni casilla',
    async (pestana, codigo) => {
      await pintarEn(pestana)
      const cabeceras = cabecerasDeLaTabla()
      expect(cabeceras).not.toContain('Veredicto')
      expect(within(laTabla()).queryByRole('columnheader', { name: 'Veredicto' })).toBeNull()
      sinRotulosDeGrupo(pestana)
      // Cada fila tiene tantas celdas como cabeceras, y Estado y Ciudad bajo las suyas.
      laTablaCuadra(TANDA_CON_LOS_GRUPOS, pestana)
      // AC-04: ni la leyenda, aunque las filas traigan su grupo.
      expect(screen.queryByText('Prioridad alta')).toBeNull()
      expect(screen.queryByText('Potencial con riesgo')).toBeNull()
      // AC-02, solo en la prueba: «Ponderado» justo después de «Nota».
      if (codigo === 'PRUEBA_PUESTO') {
        expect(cabeceras.indexOf('Ponderado')).toBe(cabeceras.indexOf('Nota') + 1)
      } else {
        expect(cabeceras).not.toContain('Ponderado')
      }
      // AC-03: el menú no ofrece Veredicto; en la prueba sí ofrece Ponderado.
      abrirSelector()
      expect(within(elSelector()).queryByRole('checkbox', { name: 'Veredicto' })).toBeNull()
      expect(casillasDelSelector()).not.toContain('Veredicto')
      expect(casillasDelSelector().includes('Ponderado')).toBe(codigo === 'PRUEBA_PUESTO')
    },
  )

  it.each(SIN_VEREDICTO)(
    'AC-07: en «%s», la ficha abierta y el «no hay» de un filtro ocupan el ancho entero',
    async (pestana) => {
      await pintarEn(pestana)
      const ancho = cabecerasDeLaTabla().length
      fireEvent.click(within(laTabla()).getByText('Rodrigo Ayala'))
      await waitFor(() => expect(laTabla().querySelector('#ficha-91')).toBeTruthy())
      expect(laTabla().querySelector<HTMLTableCellElement>('#ficha-91')!.colSpan).toBe(ancho)
      laTablaCuadra(TANDA_CON_LOS_GRUPOS, `${pestana} con la ficha abierta`)

      fireEvent.change(screen.getByRole('searchbox', { name: /buscar por nombre/i }), {
        target: { value: 'nadie se llama así' },
      })
      const aviso = await screen.findByText(/Ningún resultado con estos filtros/)
      expect(aviso.closest('td')!.colSpan).toBe(ancho)
    },
  )

  /*
    Los criterios solo se encienden donde hay rúbrica: de las cuatro, la prueba
    y la decisión.
  */
  it.each(SIN_VEREDICTO.filter(([, codigo]) => laEtapaTieneRubrica(codigo)))(
    'AC-08: en «%s», con los criterios encendidos cada nota queda bajo su letra',
    async (pestana) => {
      await pintarEn(pestana)
      abrirSelector()
      fireEvent.click(within(elSelector()).getByRole('checkbox', { name: /Ver los criterios/ }))
      const cabeceras = cabecerasDeLaTabla()
      expect(cabeceras).toContain('R')
      expect(cabeceras).not.toContain('Veredicto')
      laTablaCuadra(TANDA_CON_LOS_GRUPOS, `${pestana} con los criterios`)
      sinRotulosDeGrupo(`${pestana} con los criterios`)
      for (const tr of filasDePersonas()) {
        const celdas = Array.from(tr.cells)
        expect(celdas[cabeceras.indexOf('R')]!.title).toMatch(/^Resultados demostrables: /)
        expect(celdas[cabeceras.indexOf('C')]!.title).toMatch(/^Complejidad y alcance: /)
      }
    },
  )

  it('AC-06: un 95 en la prueba sin rótulo al lado, y su «No priorizado» sigue en el perfil', async () => {
    const filas = [
      fila(96, 'Sebastián Cárdenas Rojo', 'PRUEBA_POR_CONFIRMAR', 58, {
        estadoNombre: 'Prueba del puesto · por confirmar',
        grupoPrioridad: 'NO_PRIORIZADO',
      }),
    ]
    const NOTA: Record<string, number> = { PERFIL_INTEGRAL: 58, PRUEBA_PUESTO: 95 }
    await pintarEn('Perfil integral', filas)
    verRanking.mockImplementation((_id: number, etapa = 'PERFIL_INTEGRAL') =>
      Promise.resolve(tanda(filas.map((f) => ({ ...f, notaEtapa: NOTA[etapa] ?? null })))),
    )
    const bajo = (rotulo: string) =>
      filasDePersonas()[0]!.cells[cabecerasDeLaTabla().indexOf(rotulo)]?.textContent

    expect(bajo('Veredicto')).toBe('No priorizado')

    irA('Prueba del puesto')
    await waitFor(() => expect(bajo('Nota')).toContain('95'))
    expect(cabecerasDeLaTabla()).not.toContain('Veredicto')
    sinRotulosDeGrupo('la prueba, con un 95')

    irA('Perfil integral')
    await waitFor(() => expect(cabecerasDeLaTabla()).toContain('Veredicto'))
    expect(elCorte('Toda la tanda').getAttribute('aria-pressed')).toBe('true')
    await waitFor(() => expect(bajo('Veredicto')).toBe('No priorizado'))
  })

  it('AC-09: con Veredicto apagado en el perfil, la prueba dice «Columnas» a secas, y al volver está', async () => {
    await pintarEn('Perfil integral')
    abrirSelector()
    alternarColumna('Veredicto')
    const resumen = () => screen.getByText('Columnas', { selector: 'summary' })
    expect(within(resumen()).getByText('1 oculta')).toBeTruthy()

    irA('Prueba del puesto')
    await waitFor(() => expect(cabecerasDeLaTabla()).toContain('Ponderado'))
    expect(resumen().textContent).not.toMatch(/oculta/)
    expect(cabecerasDeLaTabla()).not.toContain('Veredicto')
    laTablaCuadra(TANDA_CON_LOS_GRUPOS, 'la prueba tras apagarlo en el perfil')

    irA('Perfil integral')
    await waitFor(() => expect(cabecerasDeLaTabla()).toContain('Veredicto'))
    expect(resumen().textContent).not.toMatch(/oculta/)
    laTablaCuadra(TANDA_CON_LOS_GRUPOS, 'de vuelta en el perfil')
  })

  /*
    AC-10: quitar una columna no reordena nada. Sin orden puesto, las filas van
    en el orden en que las manda el servidor, en las cinco pestañas.
  */
  it.each(ETAPAS_PANEL.map((e) => [e.nombre] as const))(
    'AC-10: en «%s» las filas van en el orden del servidor',
    async (pestana) => {
      await pintarEn(pestana)
      expect(elOrdenDeLaTabla()).toEqual(TANDA_CON_LOS_GRUPOS.map((f) => f.candidato))
    },
  )

  it('cambiar de pestaña deprisa no deja celdas del veredicto sueltas', async () => {
    await pintarEn('Perfil integral')
    for (const pestana of ['Prueba del puesto', 'Simulación', 'Perfil integral', 'Validación', 'Decisión']) {
      irA(pestana)
    }
    await waitFor(() => expect(filasDePersonas()).toHaveLength(TANDA_CON_LOS_GRUPOS.length))
    expect(cabecerasDeLaTabla()).not.toContain('Veredicto')
    sinRotulosDeGrupo('Decisión tras cambiar deprisa')
    laTablaCuadra(TANDA_CON_LOS_GRUPOS, 'Decisión tras cambiar deprisa')
  })
})

describe('la ficha, al abrir una fila', () => {
  /*
    ⚠️ **Los criterios se pintan de la FILA, no de la petición.** Ya viajan en
    `notasCriterio` del ranking y estaban llegando sin que nadie los leyera. Aquí
    el doble de `verPerfilIntegral` devuelve la lista VACÍA a propósito: si la
    ficha esperase a la petición, no habría nada que ver.
  */
  it('pinta los criterios sin esperar a la petición del perfil', async () => {
    await pintar([
      fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84, {
        notasCriterio: [
          {
            criterio: 'Resultados demostrables',
            codigo: 'CV_RESULTADOS',
            puntaje: 20,
            maximo: 25,
            peso: 25,
            explicacion: 'Cifras concretas en tres puestos.',
            origen: 'AGENTE',
            confianza: 88,
            motivoAjuste: null,
          },
        ],
      }),
    ])
    fireEvent.click(screen.getByText('Rodrigo Ayala'))
    await waitFor(() => expect(screen.getByText('Criterio a criterio')).toBeTruthy())
    expect(screen.getByText('Cifras concretas en tres puestos.')).toBeTruthy()
    expect(screen.getByText(/peso 25/)).toBeTruthy()
    expect(screen.getByText(/confianza 88/)).toBeTruthy()
    expect(screen.getByText(/la puso la IA/)).toBeTruthy()
  })

  /*
    ⚠️ **`motivoAjuste` no nulo significa una sola cosa** —lo garantiza un CHECK
    en la base: sin motivo, la nota ajustada no entra—. Es lo primero que hay que
    ver antes de discutir un número, y hasta ahora no se pintaba en ninguna parte.
  */
  it('dice cuándo una persona corrigió la nota, y por qué', async () => {
    await pintar([
      fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84, {
        notasCriterio: [
          {
            criterio: 'Resultados demostrables',
            codigo: 'CV_RESULTADOS',
            puntaje: 12,
            maximo: 25,
            peso: 25,
            explicacion: 'La IA vio cifras concretas.',
            origen: 'PERSONA',
            confianza: null,
            motivoAjuste: 'Las cifras no se pudieron verificar con la referencia.',
          },
        ],
      }),
    ])
    fireEvent.click(screen.getByText('Rodrigo Ayala'))
    await waitFor(() => expect(screen.getByText('Criterio a criterio')).toBeTruthy())
    expect(screen.getByText(/ajustada a mano/)).toBeTruthy()
    expect(
      screen.getByText(/Las cifras no se pudieron verificar con la referencia/),
    ).toBeTruthy()
    expect(screen.queryByText(/la puso la IA/)).toBeNull()
  })
})

/**
 * Lo que la IA marcó se puede LEER, y no solo contar.
 *
 * Lo que compilaba perfectamente estando mal aquí:
 *
 *   1. **La etiqueta sin su frase.** La interfaz declaraba `texto` y el backend
 *      manda `descripcion`, así que la lista salía como una columna de rótulos
 *      —FORTALEZA, RIESGO CRITICO— con un `undefined` al lado que React no
 *      dibuja. Cuatro etiquetas sin una sola palabra de por qué. El fixture
 *      antiguo mandaba `hallazgos: []`, así que ninguna prueba lo veía: por eso
 *      estas traen hallazgos de verdad, con su descripción y su evidencia.
 *   2. **Enseñarlo todo.** Los cinco tipos, más las alertas, más la sugerencia
 *      de cada uno: siete hallazgos ocupaban veintiuna líneas en una ficha que
 *      se lee mientras se decide. Se recortó a cuatro tipos y a dos líneas.
 *   3. **Mezclar los tipos en el orden que llegaran.** Cuatro fortalezas y dos
 *      riesgos entremezclados obligan a leer la lista entera para saber si hay
 *      algo grave.
 *   4. **Colarlo en la ficha de la prueba del puesto.** Se probó —la columna de
 *      Veredicto sale de la etapa 1 y allí no había forma de saber cuál era el
 *      riesgo— y se decidió que no: en esa pantalla «¿Por qué contratarlo?» y
 *      «Lectura de la prueba» salen ENTEROS de la rúbrica de la prueba, así que
 *      una segunda lista de fortalezas sacada del currículum no añade contexto,
 *      invita a confundir las dos fuentes. El último caso lo deja fijado. Y
 *      desde la spec `veredicto-solo-en-el-perfil-integral` la prueba ya ni
 *      tiene esa columna: el riesgo se consulta en «Perfil integral».
 */
describe('lo que marcó la IA se lee en la ficha', () => {
  const unHallazgo = (tipo: string, descripcion: string, evidencia: string | null = null) => ({
    tipo,
    descripcion,
    evidencia,
    esCanalizable: false,
    sugerencia: 'Preguntarle por un cierre de caja que haya firmado él.',
  })

  const HALLAZGOS = [
    unHallazgo(
      'RIESGO_CRITICO',
      'Nunca ha manejado caja chica sin supervisión.',
      'En los tres empleos reporta a un jefe de tienda.',
    ),
    unHallazgo(
      'FORTALEZA',
      'Cerró tres sedes con inventario cuadrado.',
      'Cifras en el currículum, con mes y monto.',
    ),
    unHallazgo('FALTA_EVIDENCIA', 'No hay datos sobre trabajo en equipo ni liderazgo.'),
    unHallazgo('PREFERENCIA', 'Su motivación está en la parte técnica.'),
  ]

  /** Abre la ficha de quien está en el perfil integral. */
  const abrirLaFicha = async () => {
    await pintar([fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84)])
    fireEvent.click(screen.getByText('Rodrigo Ayala'))
    return await screen.findByText('Hallazgos')
  }

  it('cada etiqueta llega con su frase y con en qué se basa', async () => {
    PERFIL = { ...PERFIL_PELADO, hallazgos: HALLAZGOS }
    await abrirLaFicha()

    expect(screen.getByText('Nunca ha manejado caja chica sin supervisión.')).toBeTruthy()
    expect(screen.getByText('Cerró tres sedes con inventario cuadrado.')).toBeTruthy()
    // La evidencia va debajo: es lo que permite no creerse la afirmación a ciegas.
    expect(screen.getByText(/En los tres empleos reporta a un jefe de tienda/)).toBeTruthy()
  })

  /*
    ⚠️ **La sugerencia llega y no se pinta**, y es a propósito: triplicaba el
    alto de la lista. Sin este caso, quien vea el campo en la respuesta lo añade
    de vuelta creyendo que se quedó a medias.
  */
  it('«qué hacer» no se pinta, aunque el backend lo mande', async () => {
    PERFIL = { ...PERFIL_PELADO, hallazgos: HALLAZGOS }
    await abrirLaFicha()

    expect(screen.queryByText(/Preguntarle por un cierre de caja/)).toBeNull()
  })

  it('la falta de evidencia SÍ sale, y la preferencia no', async () => {
    PERFIL = { ...PERFIL_PELADO, hallazgos: HALLAZGOS }
    await abrirLaFicha()

    // Un hueco no es un defecto, pero es lo que decide qué preguntar en la entrevista.
    expect(screen.getByText('No hay datos sobre trabajo en equipo ni liderazgo.')).toBeTruthy()
    // Una preferencia es contexto, no mueve una decisión: fuera.
    expect(screen.queryByText('Su motivación está en la parte técnica.')).toBeNull()
  })

  it('van agrupados por tipo: primero lo que suma, al final lo que falta', async () => {
    PERFIL = { ...PERFIL_PELADO, hallazgos: HALLAZGOS }
    const titular = await abrirLaFicha()
    const etiquetas = [...titular.nextElementSibling!.querySelectorAll('li')].map(
      (li) => li.querySelector('span')!.textContent,
    )

    expect(etiquetas).toEqual(['fortaleza', 'riesgo critico', 'falta evidencia'])
  })

  /*
    ⚠️ **El titular no se pinta sobre una lista vacía.** Se pintaba: el `<h4>`
    miraba cuántos hallazgos llegaron y la lista cuántos sobreviven al filtro,
    que son dos números distintos. Quien tuviera SOLO tipos de los que no se
    enseñan —una `PREFERENCIA` y nada más— se llevaba un «Hallazgos» con el
    vacío debajo. En la base de hoy no hay ni un perfil así, así que esto no lo
    encuentra mirando datos: lo encuentra este caso.
  */
  /*
    V70: con el pase al instante la persona ya rinde su prueba mientras la IA
    calcula la nota de su perfil. La celda y la ficha lo dicen; ni un guion mudo
    ni «en otra etapa» a secas (AC-5).
  */
  it('con la nota del perfil en camino, la celda y la ficha lo dicen', async () => {
    await pintar([
      fila(197, 'Elena Ruiz', 'PRUEBA_TURNO_CANDIDATO', null, { estadoCalificacion: 'EN_CURSO' }),
    ])
    verCorte('Toda la tanda')
    expect(await screen.findByText('en camino')).toBeTruthy()

    fireEvent.click(screen.getByText('Elena Ruiz'))
    expect(await screen.findByText(/^Nota en camino: la IA la está calculando/)).toBeTruthy()
    expect(screen.queryByText(/Sin retrato todavía/)).toBeNull()
  })

  it('sin ningún hallazgo de los que se enseñan, el titular tampoco sale', async () => {
    PERFIL = {
      ...PERFIL_PELADO,
      hallazgos: [unHallazgo('PREFERENCIA', 'Su motivación está en la parte técnica.')],
    }
    await pintar([fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84)])
    fireEvent.click(screen.getByText('Rodrigo Ayala'))

    /*
      El ancla es el titular de la sección, que sale siempre. «El retrato del
      currículum, en cifras» NO vale: solo se pinta si alguna de las cuatro
      dimensiones tiene valor, y esta fila las trae en nulo.
    */
    await screen.findByRole('heading', { name: 'Lo que calificó la IA' })
    expect(screen.queryByText('Hallazgos')).toBeNull()
  })

  /*
    ⚠️ **Las alertas se quedaron fuera por decisión**: una alerta no descarta a
    nadie (RF-64), es una pregunta para la conversación final. El titular dice
    «Hallazgos» y no «Hallazgos y alertas» justamente para no prometerlas.
  */
  it('las alertas no se pintan, y el titular no las promete', async () => {
    PERFIL = {
      ...PERFIL_PELADO,
      hallazgos: HALLAZGOS,
      alertas: [
        {
          tipo: 'DEMASIADO_IDEAL',
          descripcion: 'Todas las respuestas describen éxitos sin una sola dificultad.',
          creadoEn: '2026-09-01T10:00:00Z',
        },
      ],
    }
    await abrirLaFicha()

    expect(screen.queryByText('Hallazgos y alertas')).toBeNull()
    expect(screen.queryByText(/Todas las respuestas describen éxitos/)).toBeNull()
  })

  /*
    ⚠️ **El retrato de la etapa 1 NO se asoma a la ficha de la prueba**, ni
    siquiera cuando esa persona arrastra un riesgo crítico. Es una decisión, no
    un descuido: la ficha de la prueba habla de la rúbrica de la prueba y de nada
    más. Su «Con riesgo» tampoco sale en la tabla de la prueba —el Veredicto
    solo existe en «Perfil integral»—: quien quiera saberlo lo mira allí.
  */
  it('el retrato del perfil no se cuela en la ficha de la prueba del puesto', async () => {
    PERFIL = { ...PERFIL_PELADO, hallazgos: HALLAZGOS }
    await pintar([
      fila(93, 'Camila Reyes', 'PRUEBA_TURNO_CANDIDATO', 75, {
        grupoPrioridad: 'POTENCIAL_CON_RIESGO',
        riesgosCriticos: 1,
      }),
    ])
    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    verCorte('Le toca al candidato')
    fireEvent.click((await screen.findByText('Camila Reyes')).closest('tr')!)

    await screen.findByRole('heading', { name: 'La prueba del puesto, criterio a criterio' })
    expect(screen.queryByText('Hallazgos')).toBeNull()
    expect(screen.queryByText('Nunca ha manejado caja chica sin supervisión.')).toBeNull()
  })
})

describe('avanzar en tanda', () => {
  /*
   * Una marca escondida por el filtro no puede seguir contando: el boton diria
   * que avanza a alguien que no esta en la pantalla.
   */
  it('solo cuenta a los marcados que se ven', async () => {
    await pintar()
    verCorte('Toda la tanda')
    await waitFor(() => expect(within(laTabla()).queryByText('Fátima Quispe')).toBeTruthy())
    fireEvent.click(screen.getByRole('checkbox', { name: 'Avanza Fátima Quispe' }))
    expect(screen.getByRole('button', { name: /Avanzar a 1 persona/ })).toBeTruthy()
    // Fátima acaba de postular: nadie espera decisión sobre ella, así que al
    // volver al corte por defecto desaparece de la tabla — y con ella, la barra:
    // sin marcadas a la vista no hay a quién avanzar.
    verCorte('Pendiente')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Avanzar a/ })).toBeNull(),
    )
    // La marca no se perdió: al volver a verla, vuelve a contar.
    verCorte('Toda la tanda')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Avanzar a 1 persona/ })).toBeTruthy(),
    )
  })
})

/*
 * La prueba tecnica del puesto vive en su propia pagina; en la vacante queda
 * una tarjeta con el estado y el enlace. No entra en la puerta de publicar: el
 * servidor no lo exige, y el panel no inventa puertas.
 */
describe('la tarjeta de la prueba técnica', () => {
  it('dice en qué va la ficha y el cuestionario, y enlaza a prepararla', async () => {
    await pintar()
    await waitFor(() =>
      expect(screen.getByText(/Ficha: sin empezar · Cuestionario: sin pedir/)).toBeTruthy(),
    )
    const enlace = screen.getByRole('link', { name: 'Preparar la prueba técnica →' })
    expect(enlace.getAttribute('href')).toBe('/admin/vacantes/1/prueba-tecnica')
  })
})

/*
 * Que responde quien postule.
 *
 * Aqui habia un desplegable obligatorio —la plantilla de evaluacion— con una
 * sola respuesta legal: hay una publicada por nivel y el backend rechazaba las
 * de otro. Ahora la vacante no pregunta, y en su sitio dice lo que de verdad va
 * a pasar.
 */
describe('el banco que responderá quien postule', () => {
  it('lo nombra con su tiempo, y no lo pregunta', async () => {
    await pintar()

    expect(screen.getByText('Banco CAZATALENTOS · Medio')).toBeTruthy()
    expect(screen.getByText(/35 minutos/)).toBeTruthy()

    // La afirmacion que da sentido al cambio: ya no hay nada que elegir.
    expect(screen.queryByText('Elige la evaluación…')).toBeNull()
  })

  /*
   * El filtro tiene que hacer trabajo de verdad: se sirven un archivado del
   * mismo nivel y un publicado de otro, y ninguno de los dos puede salir.
   */
  it('no confunde el banco de otro nivel ni uno archivado', async () => {
    await pintar()
    expect(screen.queryByText('Banco CAZATALENTOS · Directivo')).toBeNull()
    expect(screen.queryByText('Banco RENASER v3 · Medio')).toBeNull()
  })

  /*
   * ⚠️ Un backend anterior a la V44 NO manda `minutosObjetivo`, asi que llega
   * `undefined`. Con un `!== null` eso pintaba «undefined minutos» en la cara
   * de quien publica la vacante. Lo encontro el e2e contra el backend viejo,
   * que es exactamente lo que pasa mientras el portal va por delante en un
   * despliegue.
   */
  it('sin minutos nombra el banco igual, y no escribe «undefined»', async () => {
    const { minutosObjetivo: _fuera, ...sinMinutos } = BANCOS[0]!
    listarVersionesBanco.mockResolvedValue([sinMinutos, ...BANCOS.slice(1)])
    await pintar()

    expect(screen.getByText('Banco CAZATALENTOS · Medio')).toBeTruthy()
    expect(screen.queryByText(/undefined/i)).toBeNull()
    // ⚠️ Acotado a la línea del banco. Desde el ciclo 2 hay otro control que habla de
    // minutos con todo derecho —los de la etapa técnica—, así que buscar la palabra en
    // la pantalla entera dejó de significar «el banco no los trae».
    expect(screen.getByText('Banco CAZATALENTOS · Medio').parentElement?.textContent)
      .not.toMatch(/minutos/)
  })

  it('sin banco del nivel avisa, y dice dónde se arregla', async () => {
    // Es lo que impide publicar, asi que callarlo deja la vacante atascada sin
    // explicar en que.
    listarVersionesBanco.mockResolvedValue([])
    await pintar()

    expect(screen.getByText(/No hay ningún banco publicado para este nivel/)).toBeTruthy()
    expect(screen.getByText(/se publica uno en Configuración/i)).toBeTruthy()
    expect(screen.getByText(/No hay ningún banco publicado/).textContent).toMatch(
      /se apaga la evaluación aquí arriba y basta con la prueba del puesto\.$/,
    )
  })

  it('sin banco y sin la prueba en el recorrido, el aviso no ofrece «basta con la prueba» (V95)', async () => {
    listarVersionesBanco.mockResolvedValue([])
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        etapas: ['PERFIL_INTEGRAL', 'DECISION'].map((codigo) => ({
          codigo,
          nombre: codigo,
          descripcion: '…',
          fija: codigo === 'PERFIL_INTEGRAL',
        })),
      })
    await pintar()

    const aviso = await screen.findByText(/No hay ningún banco publicado para este nivel/)
    expect(aviso.textContent).toMatch(/o se apaga la evaluación aquí arriba\.$/)
    expect(aviso.textContent).not.toMatch(/prueba/)
  })

  /*
   * V74: el banco de RENASER ya no sale en la lista de una empresa cliente, pero
   * una vacante vieja lo tiene fijado. Buscarlo en la lista decia «no hay
   * ningun banco publicado» sobre una vacante que si tiene examen.
   */
  it('una vacante vieja con el banco de RENASER fijado lo nombra aunque no salga en la lista (V74)', async () => {
    listarVersionesBanco.mockResolvedValue([])
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        bancoFijo: { id: 16, etiqueta: 'Banco RENASER v3 · Ejecución', minutosObjetivo: 35 },
      })
    await pintar()

    expect(await screen.findByText('Banco RENASER v3 · Ejecución')).toBeTruthy()
    expect(screen.queryByText(/No hay ningún banco publicado para este nivel/)).toBeNull()
  })

  it('con la evaluación apagada no habla de ningún banco', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({ ...VACANTE, aplicaEvaluacion: false })
    await pintar()
    expect(screen.queryByText('Banco CAZATALENTOS · Medio')).toBeNull()
  })
})

describe('los desplegables que siguen existiendo', () => {
  /*
   * ⚠️ `Number('')` es `0`. Volver a «Elige…» mandaba un id 0 y el backend
   * contestaba «not found with id: '0'» sobre una fila que nadie escogio.
   */
  it('volver a la línea vacía no manda ningún id, y elegir sí manda el suyo', async () => {
    /*
      Las dos mitades en una: sin la segunda, un `alElegir` que no llamara nunca
      pasaria en verde y habria roto el desplegable entero.

      ⚠️ Y la vacante llega CON una prueba puesta a proposito. Sobre un `select`
      que ya vale '' el navegador no dispara `change`: el test se quedaba en
      verde sin tocar el codigo que dice probar.
    */
    sinRuido.verVacante = () => Promise.resolve({ ...VACANTE, versionPlantillaPruebaId: 1 })
    await pintar()
    const cual = screen.getByRole('combobox', { name: /prueba del puesto/i })

    fireEvent.change(cual, { target: { value: '' } })
    fireEvent.change(cual, { target: { value: '1' } })

    /*
      ⚠️ Se cuentan las llamadas, no se afirma que no hubo ninguna. `mutate`
      encola: un `expect(...).not.toHaveBeenCalled()` justo despues del evento
      corre ANTES de que la mutacion salga, y pasa en verde tanto si el guardian
      esta como si no. Lo que no puede ocurrir es que salgan dos.
    */
    await waitFor(() => expect(asignarPlantillaPrueba).toHaveBeenCalledWith(1, 1))
    expect(asignarPlantillaPrueba).toHaveBeenCalledTimes(1)
  })

  /*
   * V74: las pruebas de RENASER ya no se listan para una empresa cliente, y pedir
   * su version por id contesta 404. La que una vacante vieja ya tenia asignada
   * la nombra el detalle, y el desplegable la enseña elegida.
   */
  it('la prueba de RENASER que una vacante vieja ya tenía sale elegida con su nombre (V74)', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        versionPlantillaPruebaId: 77,
        pruebaPrestada: {
          versionId: 77,
          plantillaPruebaId: 500,
          nombre: 'Prueba de Administrador',
          version: 2,
        },
      })
    await pintar()

    const cual = screen.getByRole('combobox', { name: /prueba del puesto/i }) as HTMLSelectElement
    await waitFor(() => expect(cual.value).toBe('77'))
    expect(cual.selectedOptions[0]?.textContent).toBe('Prueba de Administrador · v2')
  })

  /*
   * Una prueba escrita para otro puesto no se ofrece: elegirla es escoger la
   * prueba equivocada sin que nada avise.
   */
  it('no ofrece una prueba escrita para otro puesto', async () => {
    await pintar()
    expect(screen.queryByText(/Cuestionario técnico · Administrador/)).toBeNull()
    // La generica —sin puesto— si tiene que salir: filtrarla dejaria a casi
    // toda vacante sin ninguna opcion.
    expect(screen.getByText(/Prueba de talento · convocatoria · v1/)).toBeTruthy()
  })

  /*
   * Un borrador no se puede asignar: el backend contesta 409 («esa version
   * todavia esta en borrador»). Ofrecerlo era mandar a alguien contra un error
   * que se puede ver venir — y ahora se ve, porque el listado trae el estado.
   */
  it('no ofrece una versión en borrador', async () => {
    await pintar()
    expect(screen.getByText(/Prueba de talento · convocatoria · v1/)).toBeTruthy()
    expect(screen.queryByText(/Prueba de talento · convocatoria · v2/)).toBeNull()
  })

  /*
   * El estado que el filtro de borradores creo: hay plantillas escritas y hay
   * versiones, pero **ninguna publicada**. El desplegable se queda sin opciones
   * y el cartel tiene que decir el paso que falta —publicar— y no «ninguna es de
   * este puesto», que mandaria a escribir una prueba que ya existe.
   */
  it('con todas las versiones en borrador dice que falta publicar una', async () => {
    VERSIONES_PRUEBA = [
      { id: 3, plantillaPruebaId: 1, version: 2, estado: 'BORRADOR' },
      { id: 4, plantillaPruebaId: 2, version: 2, estado: 'BORRADOR' },
    ]
    await pintar()

    expect(screen.queryByText(/Prueba de talento · convocatoria · v2/)).toBeNull()
    expect(screen.getByText(/Falta terminar y publicar una versión/)).toBeTruthy()
  })

  /*
   * La sección «Pruebas» se retiró (spec fuga-del-catalogo-de-preguntas, AC-08):
   * el aviso sigue explicando por qué no hay nada que elegir, pero ya no manda a
   * una pantalla que no existe.
   */
  it('el aviso sin pruebas conserva su explicación y no enlaza a la pantalla retirada', async () => {
    VERSIONES_PRUEBA = []
    await pintar()

    const aviso = (await screen.findByText(/ninguna con una versión publicada/)).closest(
      '[role="status"]',
    )
    expect(aviso).not.toBeNull()
    expect(aviso!.textContent).toMatch(/Falta terminar y publicar una versión\.\s*$/)
    expect(aviso!.querySelector('a')).toBeNull()
    expect(screen.queryByRole('link', { name: /pruebas del puesto/i })).toBeNull()
    expect(document.querySelector('a[href^="/admin/pruebas"]')).toBeNull()
  })
})

/*
 * El botón de publicar, en BORRADOR, que es el único estado donde existe.
 *
 * ⚠️ Ningún test miraba este estado, y por eso el cambio llegó a dejar
 * «Publicar» deshabilitado para siempre: la condición seguía pidiendo la
 * plantilla de evaluación justo después de borrar el desplegable que era la
 * única forma de ponerla.
 */
/*
 * El detalle de una vacante archivada: se consulta entero, no se toca.
 *
 * Lo que compila perfectamente estando mal:
 *   1. **Enseñar la tuerca.** Dentro no hay nada que se pueda guardar —sueldo,
 *      instrumentos, requisitos y cierre son mutaciones que el backend rechaza—
 *      y ocho controles que contestan 409 son ocho promesas rotas.
 *   2. **Callar que está archivada.** Entonces «¿por qué no puedo editar esto?»
 *      no tiene respuesta en la pantalla.
 *   3. **Esconder también el proceso.** Archivar conserva el ranking, las fichas
 *      y las descargas: es la mitad de lo que archivar promete.
 */
describe('la fecha límite en la cabecera (V78)', () => {
  const conCierre = (extra: Record<string, unknown>) => {
    sinRuido.verVacante = () => Promise.resolve({ ...VACANTE, publicadaEn: '2026-10-01T15:00:00Z', ...extra })
  }

  it('AC-03: con fecha límite dice cuándo se cierra, con la hora de Lima: «vie 30/10, 23:59»', async () => {
    conCierre({ tipoCierre: 'FECHA', cierraEn: '2026-10-31T04:59:59Z' })
    await pintar()

    expect(screen.getByText(/se cierra el vie 30\/10, 23:59/)).toBeTruthy()
  })

  it('Permanente no dice ninguna fecha, y una cerrada tampoco', async () => {
    conCierre({ tipoCierre: 'PERMANENTE', cierraEn: null })
    await pintar()
    expect(screen.queryByText(/se cierra el/)).toBeNull()
    cleanup()

    conCierre({ tipoCierre: 'FECHA', cierraEn: '2026-10-31T04:59:59Z', estado: 'CERRADA',
      cerradaEn: '2026-10-31T05:00:00Z' })
    await pintar()
    expect(screen.queryByText(/se cierra el/)).toBeNull()
  })
})

describe('el detalle de una vacante archivada', () => {
  const archivada = (extra: Record<string, unknown> = {}) => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        estado: 'CERRADA',
        cerradaEn: '2026-09-10T10:00:00Z',
        archivadaEn: '2026-09-15T10:00:00Z',
        puedeDesarchivar: true,
        ...extra,
      })
  }

  it('dice cuándo se archivó, sin perder cómo terminó la convocatoria', async () => {
    archivada()
    await pintar()

    expect(screen.getByText(/Archivada el 15 de setiembre de 2026/)).toBeTruthy()
    expect(screen.getByText(/Cerrada el 10 de setiembre de 2026/)).toBeTruthy()
    expect(screen.getByText('Esta vacante está archivada: se consulta, no se cambia.'))
      .toBeTruthy()
  })

  it('no ofrece configurarla, ni publicarla, ni cerrarla otra vez', async () => {
    archivada()
    await pintar()

    expect(screen.queryByRole('button', { name: 'Configuración de la vacante' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Publicar en el portal' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cerrar vacante' })).toBeNull()
  })

  it('el proceso sigue ahí: el ranking con sus etapas se consulta igual', async () => {
    archivada()
    await pintar()

    expect(screen.getByRole('heading', { name: 'Ranking' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Perfil integral' })).toBeTruthy()
  })

  /*
   * El ranking se lee entero y no ofrece las dos tandas que escriben.
   *
   * «Revisar y calificar pendientes» seguía ahí sobre una archivada y su
   * endpoint respondía 200: no movía a nadie —en una archivada nadie sigue en
   * carrera— pero dejaba una fila de auditoría sobre una vacante que la cabecera
   * declara de solo lectura. El backend la rechaza ahora con 409; esto evita
   * ofrecer el botón que se la comería.
   */
  it('no ofrece calificar la tanda del currículum, que es una mutación', async () => {
    archivada()
    await pintar()

    expect(screen.queryByRole('button', { name: 'Revisar y calificar pendientes' })).toBeNull()
  })

  it('tampoco la tanda de la prueba, por lo mismo', async () => {
    archivada()
    await pintar()

    irA('Prueba del puesto')

    expect(screen.queryByRole('button', { name: /Calificar con la IA/ })).toBeNull()
  })

  it('en una vacante viva las dos tandas siguen estando', async () => {
    await pintar()

    expect(screen.getByRole('button', { name: 'Revisar y calificar pendientes' })).toBeTruthy()
  })

  it('desarchivar está solo con el permiso, y devuelve la vacante a la lista', async () => {
    archivada()
    await pintar()

    fireEvent.click(screen.getByRole('button', { name: 'Desarchivar' }))

    await waitFor(() => expect(desarchivarVacante).toHaveBeenCalledWith(1))
  })

  /*
   * El doble clic en «Desarchivar», desde el detalle.
   *
   * El segundo DELETE llegaba cuando el primero ya había desarchivado: el
   * servidor contesta 409 «Esta vacante no está archivada» —con razón— y la
   * pantalla lo pintaba en rojo sobre una operación que sí funcionó.
   */
  it('un doble clic manda una sola petición, y no deja un error falso en pantalla', async () => {
    archivada()
    await pintar()
    const boton = screen.getByRole('button', { name: 'Desarchivar' })

    fireEvent.click(boton)
    fireEvent.click(boton)

    await waitFor(() => expect(desarchivarVacante).toHaveBeenCalled())
    expect(desarchivarVacante).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Esta vacante no está archivada')).toBeNull()
  })

  it('si falla, se puede reintentar: la guarda se suelta', async () => {
    desarchivarVacante.mockRejectedValueOnce(new Error('La red se cayó'))
    archivada()
    await pintar()
    const boton = screen.getByRole('button', { name: 'Desarchivar' })

    fireEvent.click(boton)
    await screen.findByText('La red se cayó')

    fireEvent.click(boton)

    await waitFor(() => expect(desarchivarVacante).toHaveBeenCalledTimes(2))
  })

  it('sin el permiso no hay botón de desarchivar', async () => {
    archivada({ puedeDesarchivar: false })
    await pintar()

    expect(screen.queryByRole('button', { name: 'Desarchivar' })).toBeNull()
    // Pero el aviso sigue: quien no puede desarchivarla igual necesita saber
    // por qué la pantalla no deja tocar nada.
    expect(screen.getByText('Esta vacante está archivada: se consulta, no se cambia.'))
      .toBeTruthy()
  })
})

describe('publicar una vacante en borrador', () => {
  const enBorrador = (extra: Record<string, unknown> = {}) => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        estado: 'BORRADOR',
        versionPlantillaPruebaId: 1,
        ...extra,
      })
  }

  it('con banco del nivel se puede publicar, aunque no haya plantilla elegida', async () => {
    enBorrador()
    await pintar()

    const boton = screen.getByRole('button', { name: 'Publicar en el portal' })
    expect((boton as HTMLButtonElement).disabled).toBe(false)
    expect(screen.getByText('Todo listo: ya se puede publicar.')).toBeTruthy()
  })

  it('sin banco del nivel se frena, y nombra el banco y no la plantilla', async () => {
    listarVersionesBanco.mockResolvedValue([])
    enBorrador()
    await pintar()

    const boton = screen.getByRole('button', { name: 'Publicar en el portal' })
    expect((boton as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText(/banco de preguntas publicado de su nivel/)).toBeTruthy()
    expect(screen.queryByText(/Antes hay que elegir la evaluación/)).toBeNull()
  })

  /*
   * Si no se pudo leer el banco —un 403 de `ver_banco_preguntas`, que no viene
   * con `ver_vacantes`— el botón NO se bloquea: quien decide es el backend, y
   * frenar por no haber podido mirar deja la vacante atascada por un permiso
   * que no es el de publicar.
   */
  it('si no se pudo leer el banco, no se bloquea el botón', async () => {
    listarVersionesBanco.mockRejectedValue(new Error('403'))
    enBorrador()
    await pintar()

    const boton = screen.getByRole('button', { name: 'Publicar en el portal' })
    expect((boton as HTMLButtonElement).disabled).toBe(false)
    expect(screen.getByText(/No se pudo averiguar qué banco/)).toBeTruthy()
  })
})

/*
 * La palanca de la etapa técnica: uno de dos instrumentos, nunca los dos.
 *
 * Lo que compila perfectamente estando mal:
 *   1. **Dejar los dos configurados a la vez.** Si se ven el desplegable de la prueba y el
 *      cuestionario juntos, nadie sabe cuál va a rendir el candidato — y el backend solo
 *      mira uno.
 *   2. **Pedir la plantilla a una vacante que eligió el cuestionario.** Deja «Publicar»
 *      apagado para siempre sobre algo que el servidor sí dejaría publicar.
 *   3. **Guardar los minutos al escribir.** Cada tecla es un valor distinto y, con gente
 *      dentro, cada tecla es un 409 en la cara de quien escribe.
 */
describe('qué se rinde en la etapa técnica', () => {
  /** La misma vacante con algo cambiado. Se reasigna antes de pintar, como el resto. */
  const conLaVacante = (cambios: Record<string, unknown>) => {
    sinRuido.verVacante = () => Promise.resolve({ ...VACANTE, ...cambios })
  }

  it('con la prueba del puesto se ofrece su desplegable', async () => {
    await pintar()

    expect(screen.getByRole('combobox', { name: /qué rendirá en la etapa técnica/i }))
      .toHaveProperty('value', 'PLANTILLA')
    expect(screen.getByRole('combobox', { name: /prueba del puesto/i })).toBeTruthy()
  })

  it('con el cuestionario, el desplegable de la prueba desaparece', async () => {
    conLaVacante({ instrumentoEtapaTecnica: 'CUESTIONARIO_TECNICO' })
    await pintar()

    expect(screen.queryByRole('combobox', { name: /prueba del puesto/i })).toBeNull()
    // Y en su lugar queda lo que sí aplica: la tarjeta que lleva a prepararlo.
    expect(screen.getByRole('link', { name: /la prueba técnica →/ })).toBeTruthy()
  })

  it('elegir el otro instrumento lo manda con los minutos que ya tenía', async () => {
    conLaVacante({ minutosEtapaTecnica: 45 })
    await pintar()

    fireEvent.change(screen.getByRole('combobox', { name: /qué rendirá en la etapa técnica/i }), {
      target: { value: 'CUESTIONARIO_TECNICO' },
    })

    await waitFor(() =>
      expect(elegirInstrumento).toHaveBeenCalledWith(1, {
        instrumento: 'CUESTIONARIO_TECNICO',
        minutos: 45,
      }),
    )
  })

  it('los minutos se guardan con un botón, no al escribir', async () => {
    await pintar()
    const minutos = screen.getByRole('spinbutton', { name: /cuánto tiempo tendrá/i })

    fireEvent.change(minutos, { target: { value: '4' } })
    fireEvent.change(minutos, { target: { value: '45' } })
    // Ni una llamada por el camino: «4» y «45» son valores distintos y los dos se habrían
    // mandado.
    expect(elegirInstrumento).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() =>
      expect(elegirInstrumento).toHaveBeenCalledWith(1, {
        instrumento: 'PLANTILLA',
        minutos: 45,
      }),
    )
  })

  it('unos minutos que no son un número entero no se ofrecen guardar', async () => {
    await pintar()

    fireEvent.change(screen.getByRole('spinbutton', { name: /cuánto tiempo tendrá/i }), {
      target: { value: '0' },
    })

    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull()
    expect(screen.getByText(/número entero de 5 o más/i)).toBeTruthy()
  })

  /*
   * El suelo son cinco minutos, y el campo lo dice antes de intentarlo.
   *
   * Estos minutos mandan sobre el reloj del instrumento, así que un uno es una prueba que
   * el servidor entrega sola sesenta segundos después de que el candidato la abra. El
   * backend lo rechaza igual; aquí se frena para no gastar un 400 en decirlo.
   */
  it('un minuto no se ofrece guardar: el suelo son cinco', async () => {
    await pintar()

    fireEvent.change(screen.getByRole('spinbutton', { name: /cuánto tiempo tendrá/i }), {
      target: { value: '1' },
    })

    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull()
    expect(screen.getByText(/número entero de 5 o más/i)).toBeTruthy()
  })

  it('cinco justos sí se guardan: el suelo entra', async () => {
    await pintar()

    fireEvent.change(screen.getByRole('spinbutton', { name: /cuánto tiempo tendrá/i }), {
      target: { value: '5' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() =>
      expect(elegirInstrumento).toHaveBeenCalledWith(1, {
        instrumento: 'PLANTILLA',
        minutos: 5,
      }),
    )
  })

  it('vacío es un valor: el tiempo lo pone el instrumento', async () => {
    await pintar()

    expect(screen.getByRole('spinbutton', { name: /cuánto tiempo tendrá/i }))
      .toHaveProperty('value', '')
    expect(screen.getByText(/rige el tiempo que traiga el instrumento/i)).toBeTruthy()
  })

  /*
   * Con un número escrito, la ayuda dice lo que este campo hace AHORA: mandar sobre el
   * reloj del instrumento. Es el arreglo entero contado en una frase — antes el campo se
   * guardaba y no le pasaba nada a la prueba del puesto.
   */
  it('con un número escrito, la ayuda dice que manda sobre el instrumento', async () => {
    conLaVacante({ minutosEtapaTecnica: 90 })
    await pintar()

    expect(screen.getByText(/manda sobre el que traiga el instrumento/i)).toBeTruthy()
    expect(screen.queryByText(/rige el tiempo que traiga el instrumento/i)).toBeNull()
  })
})

/**
 * Cuándo se ofrece fijar la fecha de la prueba, y cuándo se dice por qué no.
 *
 * Lo que compila perfectamente estando mal:
 *   1. **Esconder el control sin decir nada.** Un hueco callado en la pantalla que
 *      ordena la prueba se lee como que falta una pieza del panel, no como una regla.
 *   2. **Ofrecerlo donde el backend contesta 409.** Sin instrumento elegido y con el
 *      cuestionario técnico, guardar es un error garantizado después de escribir el motivo.
 *   3. **Esconderlo en una CRONOMETRADA.** Sí admite fecha desde que empezar se queda con
 *      el plazo que caiga antes entre el reloj y la de la convocatoria: esconderlo deja
 *      sin forma de decir «nadie sigue después del domingo» justo donde más se necesita.
 */
describe('los plazos de la prueba, en la configuración de la vacante', () => {
  const conLaVacante = (cambios: Record<string, unknown>) => {
    sinRuido.verVacante = () => Promise.resolve({ ...VACANTE, ...cambios })
  }

  it('cerrada: se explica que ya no admite fecha y no hay control', async () => {
    conLaVacante({ estado: 'CERRADA', versionPlantillaPruebaId: 1 })
    await pintar()

    expect(screen.getByText(/ya no admite una fecha nueva/i)).toBeTruthy()
    expect(screen.queryByLabelText('Se cierra el')).toBeNull()
  })

  it('sin prueba elegida: se dice qué hay que elegir antes, y no hay control', async () => {
    await pintar()

    expect(screen.getByText(/hay que elegir antes cuál rendirá/i)).toBeTruthy()
    expect(screen.queryByLabelText('Se cierra el')).toBeNull()
  })

  it('con cuestionario técnico: los minutos y el enlace para ajustarlos, sin fecha', async () => {
    conLaVacante({
      instrumentoEtapaTecnica: 'CUESTIONARIO_TECNICO',
      minutosPruebaVigentes: 60,
    })
    await pintar()

    expect(screen.getByText(/60 minutos desde que lo abre/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Ajustar los minutos/ })).toBeTruthy()
    expect(screen.queryByLabelText('Se cierra el')).toBeNull()
  })

  it('con la prueba del puesto: se ofrece el control y se lee lo que rige hoy', async () => {
    conLaVacante({
      versionPlantillaPruebaId: 1,
      modalidadPrueba: 'PLAZO_ABIERTO',
      diasPruebaVigentes: 5,
    })
    await pintar()

    expect(screen.getByText(/5 días después de que empieza/i)).toBeTruthy()
    expect(screen.getByLabelText('Se cierra el')).toBeTruthy()
  })

  it('cronometrada: el control se ofrece igual, y dice que rige lo que caiga antes', async () => {
    conLaVacante({
      versionPlantillaPruebaId: 1,
      modalidadPrueba: 'CRONOMETRADA',
      minutosPruebaVigentes: 30,
      pruebaCierraEn: '2035-08-31T04:59:00Z',
    })
    await pintar()

    expect(screen.getByText(/Rige lo que caiga antes/i)).toBeTruthy()
    expect(screen.getByLabelText('Se cierra el')).toBeTruthy()
  })
})

// ---------- Ordenar, filtrar y descargar ----------

/*
 * Una tanda con ciudad y pretensión puestas: es la única forma de que esas dos
 * columnas existan. Sin ellas la tabla las esconde a propósito, que es lo que
 * prueba el último bloque de este archivo.
 */
const CON_DATOS = [
  fila(91, 'Rodrigo Ayala', 'PERFIL_POR_CONFIRMAR', 84, {
    ciudad: 'Lima — Lima',
    ciudadCodigo: '1501',
    pretensionMin: 4000,
    pretensionMoneda: 'PEN',
  }),
  fila(93, 'Camila Reyes', 'PERFIL_POR_CONFIRMAR', 75, {
    ciudad: 'Arequipa — Camaná',
    ciudadCodigo: '0402',
    pretensionMin: 2500,
    pretensionMax: 3000,
    pretensionMoneda: 'PEN',
  }),
  fila(94, 'Lucía Ferrer', 'PERFIL_POR_CONFIRMAR', 52, {}),
]

const conDatos = () =>
  pintar(CON_DATOS.map((f) => ({ ...f })))

describe('ordenar por una columna', () => {
  it('la tabla abre en el orden del backend, sin nada ordenado a mano', async () => {
    await conDatos()
    expect(elOrdenDeLaTabla()).toEqual(['Rodrigo Ayala', 'Camila Reyes', 'Lucía Ferrer'])
    expect(laCabecera('Candidato')).toHaveProperty('ariaSort', 'none')
  })

  it('pulsar «Candidato» ordena de la A a la Z y lo dice en `aria-sort`', async () => {
    await conDatos()
    ordenarPor('Candidato')
    await waitFor(() =>
      expect(elOrdenDeLaTabla()).toEqual(['Camila Reyes', 'Lucía Ferrer', 'Rodrigo Ayala']),
    )
    expect(laCabecera('Candidato')).toHaveProperty('ariaSort', 'ascending')
  })

  /*
    ⚠️ **La regla que se rompe sola.** Ordenar y dar la vuelta al array sube los
    huecos a la primera pantalla en cuanto se pulsa «descendente». Lucía no tiene
    pretensión y tiene que quedarse abajo en los dos sentidos.
  */
  it('quien no declaró pretensión se queda abajo suba o baje el orden', async () => {
    await conDatos()
    ordenarPor('Pretensión')
    await waitFor(() =>
      expect(elOrdenDeLaTabla()).toEqual(['Camila Reyes', 'Rodrigo Ayala', 'Lucía Ferrer']),
    )
    ordenarPor('Pretensión')
    await waitFor(() =>
      expect(elOrdenDeLaTabla()).toEqual(['Rodrigo Ayala', 'Camila Reyes', 'Lucía Ferrer']),
    )
  })

  it('el tercer clic devuelve el orden del ranking', async () => {
    await conDatos()
    ordenarPor('Candidato')
    await waitFor(() => expect(elOrdenDeLaTabla()[0]).toBe('Camila Reyes'))
    ordenarPor('Candidato')
    ordenarPor('Candidato')
    await waitFor(() => expect(elOrdenDeLaTabla()[0]).toBe('Rodrigo Ayala'))
    expect(laCabecera('Candidato')).toHaveProperty('ariaSort', 'none')
  })
})

describe('los filtros de la barra', () => {
  const elBuscador = () => screen.getByRole('searchbox', { name: /buscar por nombre/i })

  it('busca por nombre sin tildes: «lucia» encuentra a Lucía', async () => {
    await conDatos()
    fireEvent.change(elBuscador(), { target: { value: 'lucia' } })
    await waitFor(() => expect(elOrdenDeLaTabla()).toEqual(['Lucía Ferrer']))
  })

  /*
    ⚠️ **El tercer vacío.** Con el corte lleno y la tabla vacía por un filtro,
    decir «nadie tiene nota del perfil» sería falso —los hay— y mandaría a pulsar
    el corte de al lado, que tampoco es. Se nombra el filtro, que es lo que hay
    que quitar.
  */
  it('cuando el filtro lo deja todo fuera, la tabla dice que fue el filtro', async () => {
    await conDatos()
    fireEvent.change(elBuscador(), { target: { value: 'nadie se llama así' } })
    await waitFor(() =>
      expect(screen.getByText(/Ningún resultado con estos filtros/i)).toBeTruthy(),
    )
    expect(screen.getByText(/Hay 3 sin filtrar en este corte/)).toBeTruthy()
    expect(screen.queryByText(/Nadie tiene todavía nota del perfil/)).toBeNull()
  })

  it('«Borrar filtros» los devuelve', async () => {
    await conDatos()
    fireEvent.change(elBuscador(), { target: { value: 'lucia' } })
    await waitFor(() => expect(elOrdenDeLaTabla()).toEqual(['Lucía Ferrer']))
    fireEvent.click(screen.getByRole('button', { name: 'Borrar filtros' }))
    await waitFor(() => expect(elOrdenDeLaTabla()).toHaveLength(3))
    expect((elBuscador() as HTMLInputElement).value).toBe('')
  })

  it('mientras hay filtro puesto se dice cuántas se ven de cuántas', async () => {
    await conDatos()
    fireEvent.change(elBuscador(), { target: { value: 'lucia' } })
    await waitFor(() => expect(screen.getByText(/Se ven 1 de 3 de este corte/)).toBeTruthy())
  })
})

describe('la descarga del Excel', () => {
  const elBoton = () => screen.getByRole('button', { name: /Descargar Excel/ })

  /*
    ⚠️ **Lo que de verdad hay que probar.** El backend escribe las filas en el
    orden que se le manda y nada más: si aquí viajaran las filas sin ordenar, la
    hoja no se parecería a la pantalla desde la que se pidió.
  */
  it('manda los ids en el orden EXACTO de la pantalla, no el del backend', async () => {
    await conDatos()
    ordenarPor('Candidato')
    await waitFor(() => expect(elOrdenDeLaTabla()[0]).toBe('Camila Reyes'))

    fireEvent.click(elBoton())

    await waitFor(() => expect(pedirExcel).toHaveBeenCalledOnce())
    expect(pedirExcel.mock.calls[0]?.[1]).toMatchObject({
      etapa: 'PERFIL_INTEGRAL',
      postulacionIds: [93, 94, 91],
    })
  })

  it('manda solo lo que sobrevive al filtro, no la tanda entera', async () => {
    await conDatos()
    fireEvent.change(screen.getByRole('searchbox', { name: /buscar por nombre/i }), {
      target: { value: 'lucia' },
    })
    await waitFor(() => expect(elOrdenDeLaTabla()).toEqual(['Lucía Ferrer']))

    fireEvent.click(elBoton())

    await waitFor(() => expect(pedirExcel).toHaveBeenCalledOnce())
    expect(pedirExcel.mock.calls[0]?.[1]).toMatchObject({ postulacionIds: [94] })
  })

  it('la descripción dice el corte, el filtro y el orden: la hoja se abre lejos de aquí', async () => {
    await conDatos()
    fireEvent.click(elBoton())
    await waitFor(() => expect(pedirExcel).toHaveBeenCalledOnce())
    const descrito = (pedirExcel.mock.calls[0]?.[1] as { filtroDescrito: string }).filtroDescrito
    expect(descrito).toContain('Perfil integral')
    expect(descrito).toContain('Pendiente')
    // El rótulo viejo no puede sobrevivir dentro de la hoja.
    expect(descrito).not.toContain('Por revisar')
    expect(descrito).toContain('Orden del ranking')
  })

  it('el botón dice que está trabajando, y no se puede pulsar dos veces', async () => {
    let soltar = () => {}
    pedirExcel.mockImplementation(
      () =>
        new Promise((cumplir) => {
          soltar = () => cumplir({ contenido: new Blob(['x']), nombre: 'r.xlsx' })
        }),
    )
    await conDatos()
    fireEvent.click(elBoton())

    await waitFor(() => expect(screen.getByRole('button', { name: /Preparando el Excel/ })).toBeTruthy())
    expect(screen.getByRole('button', { name: /Preparando el Excel/ })).toHaveProperty(
      'disabled',
      true,
    )
    soltar()
    await waitFor(() => expect(elBoton()).toBeTruthy())
  })

  /*
    El mensaje del servidor tal cual: es él quien sabe por qué —una etapa que no
    exporta, un permiso que falta— y traducirlo a «no se pudo» borraría justo lo
    que hay que arreglar.
  */
  it('un fallo se enseña con lo que dijo el servidor', async () => {
    pedirExcel.mockRejectedValue(new Error('Esa etapa no se exporta.'))
    await conDatos()
    fireEvent.click(elBoton())
    await waitFor(() => expect(screen.getByText('Esa etapa no se exporta.')).toBeTruthy())
  })

  /*
    ⚠️ En Simulación, Validación y Decisión el backend responde 400. El botón no
    existe, en vez de salir y fallar: ofrecer una descarga que el servidor va a
    rechazar es peor que no ofrecerla.
  */
  it('no hay botón en las tres etapas que el backend no exporta', async () => {
    await conDatos()
    expect(screen.queryByRole('button', { name: /Descargar Excel/ })).toBeTruthy()
    irA('Simulación')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Descargar Excel/ })).toBeNull(),
    )
    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    verCorte('Toda la tanda')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Descargar Excel/ })).toBeTruthy(),
    )
  })
})

describe('una columna entera vacía no se pinta', () => {
  /*
    ⚠️ **La pretensión viaja bajo el permiso `ver_pretension`, que solo tiene
    DIRECCIÓN.** Para todo el rol de talento llega nula siempre, y una columna de
    guiones ahí se lee como «nadie pidió sueldo» — que puede ser falso. Cuál de
    los dos motivos es lo dice `puedeVerPretension`, que viaja en la respuesta
    justamente porque el nulo por sí solo no los separa.

    La ciudad falta por otra razón y también entera: solo se le pide a quien crea
    su cuenta desde ahora, así que ninguna postulación anterior la trae. `TANDA`,
    la tanda por defecto de este archivo, es exactamente ese caso.
  */
  it('sin ciudad ni pretensión en la tanda, ninguna de las dos cabeceras existe', async () => {
    await pintar()
    const cabeceras = within(laTabla())
      .getAllByRole('columnheader')
      .map((c) => c.textContent ?? '')
    expect(cabeceras.some((c) => c.includes('Ciudad'))).toBe(false)
    expect(cabeceras.some((c) => c.includes('Pretensión'))).toBe(false)
  })

  it('y se dice por qué: con permiso, que nadie la declaró', async () => {
    await pintar()
    fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    expect(screen.getByText(/Ninguno de estos candidatos declaró/)).toBeTruthy()
    expect(screen.getByText(/solo se le pide a quien crea su cuenta desde ahora/)).toBeTruthy()
  })

  /*
    El mismo blanco, el motivo opuesto. Sin `ver_pretension` el backend ni lanza
    la consulta, así que la columna estaría vacía aunque todos hubieran pedido
    sueldo: aquí la frase tiene que NEGAR expresamente esa lectura, no repetir
    la de arriba.
  */
  it('y sin el permiso, que el dato ni se consultó', async () => {
    await pintar(TANDA, false)
    fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    expect(screen.getByText(/Tu rol no puede ver la pretensión/)).toBeTruthy()
    expect(screen.getByText(/NO quiere decir/)).toBeTruthy()
  })

  it('con una sola fila que las traiga, las dos columnas vuelven', async () => {
    await conDatos()
    const cabeceras = within(laTabla())
      .getAllByRole('columnheader')
      .map((c) => c.textContent ?? '')
    expect(cabeceras.some((c) => c.includes('Ciudad'))).toBe(true)
    expect(cabeceras.some((c) => c.includes('Pretensión'))).toBe(true)
  })

  it('la pretensión se lee con su moneda y su rango', async () => {
    await conDatos()
    expect(within(laTabla()).getByText('S/ 2,500 – 3,000')).toBeTruthy()
    expect(within(laTabla()).getByText('desde S/ 4,000')).toBeTruthy()
  })
})

/**
 * Calificar a mano el criterio que la rúbrica le reserva a una persona.
 *
 * Lo que compila perfectamente estando mal aquí:
 *
 *   1. **No pintar el botón en el criterio SIN nota.** Es justo el que hay que
 *      calificar. Si la lista solo ofreciera corregir lo ya puesto, la prueba
 *      seguiría sin poder cerrarse y la pantalla se vería bien.
 *   2. **Dejar guardar sin explicación.** El servidor la exige y contesta 400;
 *      enterarse después de escribir el puntaje es la peor versión.
 *   3. **Admitir un puntaje por encima del máximo del criterio.** Uno que vale
 *      10 no puede recibir un 80: la escala es la del criterio, no 0 a 100.
 *   4. **Ponerle el botón a las métricas del periodo de validación**, que no
 *      tienen endpoint para esto y responderían 404.
 */
describe('calificar a mano un criterio de la prueba', () => {
  /** Abrir la ficha de quien está parado en la prueba. */
  const abrirLaFicha = async () => {
    await pintar()
    irA('Prueba del puesto')
    /*
      ⚠️ **Hay que cambiar de corte, y eso es el caso real.** La pestaña abre
      por «con nota de la prueba», y quien tiene la rúbrica a medias NO tiene
      nota de etapa todavía —es justo lo que falta calificar—, así que en el
      corte por defecto no sale. A quien hay que calificar se le encuentra en
      «le toca al candidato», que es donde está mientras rinde.
    */
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    verCorte('Le toca al candidato')
    const fila = await screen.findByText('Camila Reyes')
    fireEvent.click(fila.closest('tr')!)
    await screen.findByRole('heading', {
      name: 'La prueba del puesto, criterio a criterio',
    })
    // El título sale antes que las notas: son dos consultas distintas.
    return await screen.findByText('Sustentación en video')
  }

  /** La fila de un criterio, por su nombre. */
  const elCriterio = (nombre: string) => screen.getByText(nombre).closest('li')!

  it('ofrece calificar el criterio que la IA no puede tocar', async () => {
    await abrirLaFicha()
    // El que la rúbrica reserva a una persona: sin nota y con el botón.
    expect(
      within(elCriterio('Sustentación en video')).getByRole('button', {
        name: 'Calificar a mano Sustentación en video',
      }),
    ).toBeTruthy()
    // Y el que ya calificó la IA se puede corregir, que no es lo mismo.
    expect(
      within(elCriterio('Objetivo: la campaña está bien planteada')).getByRole('button', {
        name: 'Corregir la nota de Objetivo: la campaña está bien planteada',
      }),
    ).toBeTruthy()
  })

  it('manda el puntaje y el porqué a ese criterio y a esa postulación', async () => {
    await abrirLaFicha()
    fireEvent.click(
      within(elCriterio('Sustentación en video')).getByRole('button', {
        name: 'Calificar a mano Sustentación en video',
      }),
    )
    fireEvent.change(screen.getByLabelText(/Puntaje/), { target: { value: '8' } })
    fireEvent.change(screen.getByLabelText(/Por qué esa nota/), {
      target: { value: 'Defiende sus decisiones y responde a la objeción del presupuesto.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar la nota' }))

    await waitFor(() => expect(ponerNotaPrueba).toHaveBeenCalledTimes(1))
    expect(ponerNotaPrueba).toHaveBeenCalledWith(
      93,
      36,
      8,
      'Defiende sus decisiones y responde a la objeción del presupuesto.',
    )
  })

  it('no deja guardar sin explicación, ni con un puntaje por encima del máximo', async () => {
    await abrirLaFicha()
    fireEvent.click(
      within(elCriterio('Sustentación en video')).getByRole('button', {
        name: 'Calificar a mano Sustentación en video',
      }),
    )
    const guardar = screen.getByRole('button', { name: 'Guardar la nota' })

    // Con puntaje y sin porqué: apagado.
    fireEvent.change(screen.getByLabelText(/Puntaje/), { target: { value: '8' } })
    expect(guardar).toHaveProperty('disabled', true)

    // Con porqué y un puntaje de 80 sobre un criterio que vale 10: apagado.
    fireEvent.change(screen.getByLabelText(/Por qué esa nota/), {
      target: { value: 'Sustenta bien.' },
    })
    fireEvent.change(screen.getByLabelText(/Puntaje/), { target: { value: '80' } })
    expect(guardar).toHaveProperty('disabled', true)

    // Dentro de la escala del criterio: encendido.
    fireEvent.change(screen.getByLabelText(/Puntaje/), { target: { value: '8' } })
    expect(guardar).toHaveProperty('disabled', false)

    // Y un cero es una nota, no un hueco.
    fireEvent.change(screen.getByLabelText(/Puntaje/), { target: { value: '0' } })
    expect(guardar).toHaveProperty('disabled', false)
  })

  it('no ofrece el botón en las métricas del periodo de validación', async () => {
    await pintar()
    irA('Validación')
    // Nadie está parado en Validación: la ficha se abre desde la tanda entera.
    await waitFor(() => expect(elCorte('Toda la tanda')).toBeTruthy())
    verCorte('Toda la tanda')
    const fila = await screen.findByText('Rodrigo Ayala')
    fireEvent.click(fila.closest('tr')!)
    await screen.findByRole('heading', { name: 'El periodo de validación' })
    /*
      No hay `POST .../validacion/metricas/{id}/nota` en el backend: un botón
      aquí sería una llamada a una ruta que no existe.
    */
    expect(screen.queryByRole('button', { name: /Calificar a mano/ })).toBeNull()
  })
})

describe('los dos párrafos que explican la nota', () => {
  /*
    ⚠️ **Van en la prueba del puesto y NO en el perfil integral, y el sitio es
    el punto entero de este bloque.** En el perfil la frase no cuadraba con su
    número: la nota de esa etapa mezcla currículum (peso 12) y evaluación del
    banco (peso 28), así que venía sobre todo del banco mientras las razones
    —«domina X y Y»— salían solo de los ocho criterios del CV. Justificaba una
    nota con la mitad de sus motivos, y con la mitad que menos pesa.

    En la prueba la nota sale ENTERA de su rúbrica: nota y razones son la misma
    cosa, que es lo que hacía el informe del cliente.
  */
  it('NO salen en la ficha del perfil integral', async () => {
    await pintar()
    fireEvent.click(screen.getByText('Rodrigo Ayala'))
    await waitFor(() => expect(screen.getByText('Lo que calificó la IA')).toBeTruthy())
    expect(screen.queryByText('¿Por qué contratarlo?')).toBeNull()
  })

  it('salen en la ficha de la prueba del puesto', async () => {
    await pintar()
    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    verCorte('Toda la tanda')
    await waitFor(() => expect(screen.getByText('Camila Reyes')).toBeTruthy())
    fireEvent.click(screen.getByText('Camila Reyes'))
    await waitFor(() => expect(screen.getByText('¿Por qué contratarlo?')).toBeTruthy())
  })

  /*
    Sin nota de la prueba no se dice nada de nadie: ni un veredicto ni una
    lectura. Media rúbrica sumada no es una lectura, y esta persona no la ha
    rendido. El párrafo lo dice con palabras en vez de callarse.
  */
  it('sin nota de la prueba lo dicen, y no inventan una lectura', async () => {
    await pintar()
    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    verCorte('Toda la tanda')
    await waitFor(() => expect(screen.getByText('Camila Reyes')).toBeTruthy())
    fireEvent.click(screen.getByText('Camila Reyes'))
    await waitFor(() => expect(screen.getByText(/Aún sin nota/)).toBeTruthy())
    expect(screen.queryByText('Lectura de la prueba')).toBeNull()
  })
})


describe('la ficha de vacante prioriza el seguimiento y admite teclado', () => {
  it('la tuerca esconde la configuración sin perderla, y sin perder la tabla', async () => {
    await pintar()
    const tuerca = screen.getByRole('button', { name: 'Configuración de la vacante' })
    // `pintar` la deja abierta; aquí se comprueba el gesto entero.
    expect(tuerca.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByLabelText('Nuevo requisito indispensable')).toBeTruthy()

    fireEvent.click(tuerca)
    expect(tuerca.getAttribute('aria-expanded')).toBe('false')
    // La tabla nunca se va: es lo que se está mirando cuando se toca la tuerca.
    expect(screen.getByRole('table')).toBeTruthy()

    /*
      ⚠️ Y lo que se estuviera escribiendo sigue ahí. El panel se OCULTA, no se
      desmonta: dentro hay tres borradores que solo viven en memoria, y un
      renderizado condicional los tiraría cada vez que alguien cierra la tuerca.
    */
    fireEvent.click(tuerca)
    expect(screen.getByLabelText('Nuevo requisito indispensable')).toBeTruthy()
  })

  it('permite cancelar el cierre con Escape y devuelve el foco al botón', async () => {
    await pintar()
    const abrir = screen.getByRole('button', { name: 'Cerrar vacante' })
    expect(screen.queryByLabelText('Motivo del cierre')).toBeNull()
    fireEvent.click(abrir)
    const motivo = screen.getByLabelText('Motivo del cierre')
    expect((screen.getByRole('button', { name: 'Confirmar cierre' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(motivo, { target: { value: 'Proceso terminado' } })
    expect((screen.getByRole('button', { name: 'Confirmar cierre' }) as HTMLButtonElement).disabled).toBe(false)
    fireEvent.keyDown(motivo, { key: 'Escape' })
    expect(screen.queryByLabelText('Motivo del cierre')).toBeNull()
    expect(document.activeElement).toBe(abrir)
  })

  it('recorre las etapas con flechas y vincula la etapa activa al panel', async () => {
    await pintar()
    const perfil = screen.getByRole('tab', { name: 'Perfil integral' })
    fireEvent.keyDown(perfil, { key: 'ArrowRight' })
    const prueba = screen.getByRole('tab', { name: 'Prueba del puesto' })
    expect(document.activeElement).toBe(prueba)
    expect(prueba.getAttribute('aria-selected')).toBe('true')
    expect(perfil.tabIndex).toBe(-1)
    expect(screen.getByRole('tabpanel', { name: 'Prueba del puesto' }).id).toBe(prueba.getAttribute('aria-controls'))
    fireEvent.keyDown(prueba, { key: 'Home' })
    expect(document.activeElement).toBe(perfil)
    const nombre = await screen.findByRole('button', { name: EN_PERFIL.candidato })
    expect(nombre.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(nombre)
    expect(nombre.getAttribute('aria-expanded')).toBe('true')
    expect(document.getElementById(nombre.getAttribute('aria-controls')!)).toBeTruthy()
  })
})

/*
 * ⚠️ **El verbo existia en el backend desde el principio y ninguna pantalla lo
 * llamaba.** Estos tests cubren el cableado —que el boton aparezca en la ficha
 * con lo que dice la ficha, y no con lo que el navegador se invente— porque el
 * comportamiento del control ya lo prueba `DescartarPostulacion.test.tsx`.
 */
describe('descartar desde la ficha', () => {
  const abrirLaFichaDe = async (candidato: string) => {
    fireEvent.click(await screen.findByRole('button', { name: candidato }))
  }

  it('sin «mover_postulacion» la ficha no ofrece descartar', async () => {
    // El caso por defecto del doble, que es el de un rol que solo mira.
    await pintar()
    await abrirLaFichaDe(EN_PERFIL.candidato)
    await screen.findByText(/Cómo llegó hasta aquí/)
    expect(screen.queryByRole('button', { name: 'Descartar' })).toBeNull()
  })

  it('con el permiso, el botón sale en la ficha y manda el motivo a esa postulación', async () => {
    FICHA = { ...FICHA_PELADA, puedeMoverPostulacion: true }
    await pintar()
    await abrirLaFichaDe(EN_PERFIL.candidato)

    fireEvent.click(await screen.findByRole('button', { name: 'Descartar' }))
    fireEvent.change(screen.getByLabelText(/Por qué no continúa/), {
      target: { value: 'No cumple el requisito de colegiatura.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Descartar y avisarle' }))

    // El id es el de la fila abierta, no el de la primera de la tanda: abrir una
    // ficha y descartar a otra persona es el fallo que este test persigue.
    await waitFor(() =>
      expect(mover).toHaveBeenCalledWith(
        EN_PERFIL.postulacionId,
        'NO_CONTINUA',
        'No cumple el requisito de colegiatura.',
      ),
    )
  })

  it('sobre un estado final no se ofrece, y «final» lo dice el catálogo', async () => {
    // ⚠️ **La lista de estados finales NO vive en el navegador.** Sale de
    // `esFinal` del catálogo: inventarla aquí la deja vieja el día que se añada
    // uno, y el botón seguiría ofreciéndose sobre algo que el backend rechaza.
    FICHA = { ...FICHA_PELADA, estado: 'NO_CONTINUA', puedeMoverPostulacion: true }
    sinRuido.verCatalogos = () =>
      Promise.resolve({
        areas: [],
        puestos: [],
        nivelesPuesto: [],
        estados: [
          { codigo: 'PERFIL_POR_CONFIRMAR', nombre: 'Perfil · por confirmar', esFinal: false },
          { codigo: 'NO_CONTINUA', nombre: 'No continúa', esFinal: true },
        ],
      })
    await pintar()
    await abrirLaFichaDe(EN_PERFIL.candidato)

    expect(await screen.findByText(/ya terminó su recorrido/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Descartar' })).toBeNull()
  })
})

/*
 * El cableado de «Reabrir»: que salga con lo que dice la ficha y mande el motivo a
 * esa postulación. El control en sí lo prueba `ReabrirPostulacion.test.tsx`.
 */
describe('reabrir desde la ficha', () => {
  const abrirLaFichaDe = async (candidato: string) => {
    fireEvent.click(await screen.findByRole('button', { name: candidato }))
  }

  it('sin «puedeReabrir» en la ficha no se ofrece, aunque esté en «no continúa»', async () => {
    FICHA = { ...FICHA_PELADA, estado: 'NO_CONTINUA', puedeMoverPostulacion: true }
    await pintar()
    await abrirLaFichaDe(EN_PERFIL.candidato)
    await screen.findByText(/Cómo llegó hasta aquí/)
    expect(screen.queryByRole('button', { name: 'Reabrir' })).toBeNull()
  })

  it('con «puedeReabrir», sale y manda el motivo a esa postulación', async () => {
    reabrirEnLaFicha.mockReset()
    reabrirEnLaFicha.mockResolvedValue({
      id: EN_PERFIL.postulacionId,
      estado: 'PERFIL_TURNO_CANDIDATO',
      estadoNombre: 'Perfil Integral · turno del candidato',
    })
    FICHA = {
      ...FICHA_PELADA,
      estado: 'NO_CONTINUA',
      motivoCierre: 'REQUISITO_OBJETIVO',
      puedeMoverPostulacion: true,
      puedeReabrir: true,
    }
    await pintar()
    await abrirLaFichaDe(EN_PERFIL.candidato)

    fireEvent.click(await screen.findByRole('button', { name: 'Reabrir' }))
    fireEvent.change(screen.getByLabelText(/Por qué se reabre/), {
      target: { value: 'Marcó mal la secundaria.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir y avisarle' }))

    await waitFor(() =>
      expect(reabrirEnLaFicha).toHaveBeenCalledWith(EN_PERFIL.postulacionId, 'Marcó mal la secundaria.'),
    )
  })
})

// ---------- La nota mínima del pase (V72) ----------

describe('la nota mínima del pase: la tuerca y la ficha', () => {
  it('encendido, el interruptor promete el pase solo si llega a la mínima, y el campo trae la de la vacante', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        calificacionAutomatica: true,
        notaMinima: 70,
        puedeEditar: true,
        puedeConfigurarElPase: true,
      })
    await pintar()

    expect(
      await screen.findByText(
        'Encendido: cada persona que postule se califica sola y, si llega a la nota mínima, pasa a la prueba del puesto sin que nadie intervenga. Tú decides el resto, cuando ya tienes sus notas',
      ),
    ).toBeTruthy()
    const campo = (await screen.findByLabelText(
      'Nota mínima para pasar el perfil integral',
    )) as HTMLInputElement
    await waitFor(() => expect(campo.value).toBe('70'))
    expect(campo.disabled).toBe(false)
    expect(screen.queryByText(/llega hasta la prueba del puesto/)).toBeNull()
  })

  it('apagado, el campo se ve con su valor, desactivado y en gris, y la ayuda dice por qué (QA-F01)', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        calificacionAutomatica: false,
        notaMinima: 60,
        puedeEditar: true,
        puedeConfigurarElPase: true,
      })
    await pintar()

    const campo = (await screen.findByLabelText(
      'Nota mínima para pasar el perfil integral',
    )) as HTMLInputElement
    expect(campo.value).toBe('60')
    expect(campo.disabled).toBe(true)
    expect(campo.closest('div')!.className).toContain('notaMinimaApagada')
    expect(screen.getByText('Solo se usa con «Calificar y avanzar sola» encendido.')).toBeTruthy()
  })

  it('sin editar la vacante pero con el permiso del pase —RESPONSABLE_AREA—, encendido, se edita', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        calificacionAutomatica: true,
        notaMinima: 60,
        puedeEditar: false,
        puedeConfigurarElPase: true,
      })
    await pintar()

    const campo = (await screen.findByLabelText(
      'Nota mínima para pasar el perfil integral',
    )) as HTMLInputElement
    await waitFor(() => expect(campo.disabled).toBe(false))
    expect((screen.getByRole('checkbox', { name: /Calificar y avanzar sola/ }) as HTMLInputElement).disabled).toBe(
      false,
    )
  })

  it('sin el permiso del pase, el campo se ve desactivado y en gris, y el interruptor sigue como está (QA-F03)', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        calificacionAutomatica: true,
        notaMinima: 60,
        puedeEditar: false,
        puedeConfigurarElPase: false,
      })
    await pintar()

    const campo = (await screen.findByLabelText(
      'Nota mínima para pasar el perfil integral',
    )) as HTMLInputElement
    await waitFor(() => expect(campo.value).toBe('60'))
    expect(campo.disabled).toBe(true)
    expect(campo.closest('div')!.className).toContain('notaMinimaApagada')
    expect((screen.getByRole('checkbox', { name: /Calificar y avanzar sola/ }) as HTMLInputElement).disabled).toBe(
      false,
    )
  })

  it('escribir la mínima y pulsar el interruptor en el mismo gesto: el apagado espera a que la mínima se guarde (QA-F04)', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        calificacionAutomatica: true,
        notaMinima: 60,
        puedeEditar: true,
        puedeConfigurarElPase: true,
      })
    let guardarLaMinima: (valor: undefined) => void = () => {}
    fijarNotaMinima.mockImplementation(
      () => new Promise<undefined>((listo) => (guardarLaMinima = listo)),
    )
    await pintar()

    const campo = (await screen.findByLabelText(
      'Nota mínima para pasar el perfil integral',
    )) as HTMLInputElement
    await waitFor(() => expect(campo.disabled).toBe(false))
    // Salir del campo es pulsar el interruptor que tiene encima: blur y clic, seguidos
    fireEvent.change(campo, { target: { value: '70' } })
    fireEvent.blur(campo)
    fireEvent.click(screen.getByRole('checkbox', { name: /Calificar y avanzar sola/ }))

    await waitFor(() => expect(fijarNotaMinima).toHaveBeenCalledWith(VACANTE.id, 70))
    await new Promise((listo) => setTimeout(listo, 30))
    expect(activarCalificacionAutomatica).not.toHaveBeenCalled()

    guardarLaMinima(undefined)
    await waitFor(() =>
      expect(activarCalificacionAutomatica).toHaveBeenCalledWith(VACANTE.id, false),
    )
    expect(fijarNotaMinima).toHaveBeenCalledTimes(1)
  })

  it('escribir la mínima y elegir «Sin evaluación» justo debajo en el mismo gesto: el origen espera a que la mínima se guarde (QA-F05)', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        estado: 'BORRADOR',
        calificacionAutomatica: true,
        notaMinima: 60,
        puedeEditar: true,
        puedeConfigurarElPase: true,
      })
    let guardarLaMinima: (valor: undefined) => void = () => {}
    fijarNotaMinima.mockImplementation(
      () => new Promise<undefined>((listo) => (guardarLaMinima = listo)),
    )
    await pintar()

    const campo = (await screen.findByLabelText(
      'Nota mínima para pasar el perfil integral',
    )) as HTMLInputElement
    await waitFor(() => expect(campo.disabled).toBe(false))
    // Salir del campo es pulsar la opción de debajo: blur y clic, seguidos
    fireEvent.change(campo, { target: { value: '70' } })
    fireEvent.blur(campo)
    fireEvent.click(screen.getByRole('radio', { name: 'Sin evaluación' }))

    await waitFor(() => expect(fijarNotaMinima).toHaveBeenCalledWith(VACANTE.id, 70))
    await new Promise((listo) => setTimeout(listo, 30))
    expect(elegirOrigen).not.toHaveBeenCalled()

    guardarLaMinima(undefined)
    await waitFor(() => expect(elegirOrigen).toHaveBeenCalledWith(VACANTE.id, 'SIN_EVALUACION'))
    expect(fijarNotaMinima).toHaveBeenCalledTimes(1)
  })

  it('la ficha dice por qué espera quien no llegó a la mínima, junto a su estado (AC-03)', async () => {
    FICHA = {
      ...FICHA_PELADA,
      estadoNombre: 'Perfil · por confirmar',
      porQueEsperaElPase: 'Nota 58,20: no llega a la mínima de la vacante (60)',
    }
    await pintar()
    fireEvent.click(await screen.findByRole('button', { name: EN_PERFIL.candidato }))

    expect(
      await screen.findByText('Nota 58,20: no llega a la mínima de la vacante (60)'),
    ).toBeTruthy()
  })

  it('sin nota completa, la ficha pide revisar el Perfil Integral (AC-04)', async () => {
    FICHA = { ...FICHA_PELADA, porQueEsperaElPase: 'Sin nota completa: revisa el Perfil Integral' }
    await pintar()
    fireEvent.click(await screen.findByRole('button', { name: EN_PERFIL.candidato }))

    expect(await screen.findByText('Sin nota completa: revisa el Perfil Integral')).toBeTruthy()
  })

  it('sin nada que explicar —o una ficha de antes—, no sale ninguna frase de la mínima', async () => {
    await pintar()
    fireEvent.click(await screen.findByRole('button', { name: EN_PERFIL.candidato }))

    await screen.findByText(/Cómo llegó hasta aquí/)
    expect(screen.queryByText(/no llega a la mínima/)).toBeNull()
    expect(screen.queryByText(/Sin nota completa/)).toBeNull()
  })
})

// ---------- El botón «Filtros», la fecha y la selección en lote ----------

/*
 * Una tanda con fechas y estados de la IA repartidos.
 *
 * ⚠️ **Las fechas se fabrican con la hora LOCAL.** El día que cuenta es el del
 * calendario del navegador; escritas con una «Z» a mano, estas pruebas pasarían
 * o fallarían según la zona del equipo que las corra.
 *
 * Las seis esperan decisión —`PERFIL_POR_CONFIRMAR`— para que el corte por
 * defecto las traiga a todas y lo único que recorte sea el filtro que se prueba.
 */
const aLas = (dia: number, hora = 10) => new Date(2026, 8, dia, hora, 0).toISOString()
const LIMA = { ciudad: 'Lima — Lima', ciudadCodigo: '1501' }
const CUSCO = { ciudad: 'Cusco — Cusco', ciudadCodigo: '0801' }
const CON_FECHAS = [
  fila(101, 'Ana Pérez', 'PERFIL_POR_CONFIRMAR', 90, { postuladoEn: aLas(10), ...LIMA }),
  fila(102, 'Beto Salas', 'PERFIL_POR_CONFIRMAR', 80, { postuladoEn: aLas(12, 0), ...LIMA }),
  fila(103, 'Cira Núñez', 'PERFIL_POR_CONFIRMAR', 70, {
    postuladoEn: aLas(12, 23),
    estadoCalificacion: 'FALLIDA',
    ...CUSCO,
  }),
  fila(104, 'Dora Vela', 'PERFIL_POR_CONFIRMAR', 60, {
    postuladoEn: aLas(14),
    estadoCalificacion: 'EN_CURSO',
  }),
  fila(105, 'Elsa Rojas', 'PERFIL_POR_CONFIRMAR', 50, {
    postuladoEn: aLas(15),
    estadoCalificacion: 'FALLIDA',
  }),
  // Un registro antiguo: sin fecha de postulación.
  fila(106, 'Félix Soto', 'PERFIL_POR_CONFIRMAR', null, {
    postuladoEn: null,
    estadoCalificacion: 'SIN_EMPEZAR',
  }),
]
const conFechas = () => pintar(CON_FECHAS.map((f) => ({ ...f })))

const elBotonFiltros = () => screen.getByRole('button', { name: /^Filtros/ })
const abrirFiltros = () => fireEvent.click(elBotonFiltros())
const elPanel = () => screen.getByRole('dialog', { name: 'Filtros' })
const lasEtiquetas = () => screen.queryByRole('list', { name: 'Filtros activos' })
const marcarTodo = () => screen.getByRole('checkbox', { name: 'Marcar todas las que se ven' })
const lasMarcadas = () =>
  within(laTabla())
    .getAllByRole('checkbox')
    .filter((c) => (c as HTMLInputElement).checked && c.getAttribute('aria-label')?.startsWith('Avanza '))
    .map((c) => c.getAttribute('aria-label')!.replace(/^Avanza /, ''))
const marcar = (nombre: string) =>
  fireEvent.click(screen.getByRole('checkbox', { name: `Avanza ${nombre}` }))
const escribirFecha = (etiqueta: string, valor: string) =>
  fireEvent.change(within(elPanel()).getByLabelText(etiqueta), { target: { value: valor } })
const elegirModo = (modo: 'Un día' | 'Rango') =>
  fireEvent.click(within(elPanel()).getByRole('radio', { name: modo }))
const marcarIa = (nombre: RegExp) =>
  fireEvent.click(within(elPanel()).getByRole('checkbox', { name: nombre }))

/*
  El año de las etiquetas se dice solo cuando no es el de hoy. Con el reloj en
  septiembre de 2026 —el de los datos— las pruebas leen lo mismo el año que
  vengan a correrse: una fecha quemada que caduca ya tumbó la suite una vez.
  Solo se finge la fecha; los temporizadores siguen siendo los de verdad.
*/
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 8, 15, 12, 0))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('el botón «Filtros»', () => {
  // AC-01
  it('existe con ese nombre, y el desplegable viejo ya no', async () => {
    await conFechas()
    expect(elBotonFiltros().textContent).toMatch(/^Filtros/)
    expect(screen.queryByText(/Ciudad, nota y pretensión/)).toBeNull()
  })

  // AC-02
  it('sin filtros no lleva insignia, ni «Borrar filtros», ni fila de etiquetas', async () => {
    await conFechas()
    expect(elBotonFiltros().textContent).toBe('Filtros')
    expect(screen.queryByRole('button', { name: 'Borrar filtros' })).toBeNull()
    expect(lasEtiquetas()).toBeNull()
  })

  // AC-03
  it('con tres filtros la insignia dice 3 y hay tres etiquetas con su «×»', async () => {
    await conFechas()
    abrirFiltros()
    elegirModo('Rango')
    escribirFecha('Postulados desde', '2026-09-12')
    escribirFecha('Postulados hasta', '2026-09-15')
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: /^Lima — Lima/ }))

    expect(elBotonFiltros().textContent).toContain('3')
    const etiquetas = within(lasEtiquetas()!).getAllByRole('button')
    expect(etiquetas.map((e) => e.textContent)).toEqual([
      'Postulados del 12 al 15 sep× (quitar este filtro)',
      'IA: fallida× (quitar este filtro)',
      'Ciudad: Lima — Lima× (quitar este filtro)',
    ])
  })

  // AC-04
  it('Esc lo cierra sin perder nada, y el foco vuelve al botón', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(document.activeElement).toBe(elBotonFiltros())
    expect(elOrdenDeLaTabla()).toEqual(['Cira Núñez', 'Elsa Rojas'])
  })

  /*
    Un clic de verdad: el dedo baja, el navegador mueve el foco y después llega
    el `click`. Se cierra en el `click` y no al bajar el dedo (F-03): cerrar
    antes desmontaba el panel en mitad del gesto y el clic acababa en otra cosa.

    ⚠️ **El foco va al primer antepasado enfocable, como en el navegador**, y no
    a nada: pulsar un texto de la tabla enfoca el `tabpanel` del ranking, que
    tiene tabindex 0 y la envuelve. Fingir que el foco se pierde escondía F-02.
  */
  const clicFuera = (donde: HTMLElement) => {
    fireEvent.pointerDown(donde)
    act(() => {
      const enfocable = donde.closest<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]',
      )
      if (enfocable) enfocable.focus()
      else (document.activeElement as HTMLElement | null)?.blur()
    })
    fireEvent.click(donde)
  }
  /** Lo mismo, pero dentro del panel: el nombre dice dónde cae. */
  const pulsarDentro = clicFuera

  it('un clic fuera lo cierra, también sin perder nada', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    clicFuera(screen.getByRole('heading', { name: 'Ranking' }))
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(document.activeElement).toBe(elBotonFiltros())
    expect(elOrdenDeLaTabla()).toHaveLength(2)
  })

  // F-03: el panel sigue abierto hasta el `click`, que es el que decide el destino.
  it('bajar el dedo fuera todavía no lo cierra: lo cierra el clic', async () => {
    await conFechas()
    abrirFiltros()
    fireEvent.pointerDown(screen.getByRole('heading', { name: 'Ranking' }))
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
    fireEvent.click(screen.getByRole('heading', { name: 'Ranking' }))
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
  })

  // F-03: el clic fuera sobre un control actúa, y el foco se queda en él.
  it('un clic fuera sobre una casilla la marca y le deja el foco', async () => {
    await conFechas()
    abrirFiltros()
    const casilla = screen.getByRole('checkbox', { name: 'Avanza Ana Pérez' })
    clicFuera(casilla)
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(lasMarcadas()).toEqual(['Ana Pérez'])
    expect(document.activeElement).toBe(casilla)
  })

  // F-02: el panel flota sobre la tabla, y ahí cae el clic fuera más habitual.
  it('un clic fuera sobre un texto de la tabla, que enfoca el tabpanel, devuelve el foco a «Filtros»', async () => {
    await conFechas()
    abrirFiltros()
    const texto = within(screen.getByRole('tabpanel')).getByText(/ya calificados/)
    // Lo que hace que este caso sea distinto del título: su enfocable es el tabpanel.
    expect(texto.closest('[tabindex]')).toBe(screen.getByRole('tabpanel'))
    clicFuera(texto)
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(document.activeElement).toBe(elBotonFiltros())
  })

  // F-02 en el teléfono: el clic fuera de la hoja es tocar su fondo apagado.
  it('tocar el fondo apagado lo cierra y devuelve el foco a «Filtros»', async () => {
    await conFechas()
    abrirFiltros()
    const fondo = elPanel().previousElementSibling as HTMLElement
    expect(fondo.getAttribute('aria-hidden')).toBe('true')
    clicFuera(fondo)
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(document.activeElement).toBe(elBotonFiltros())
  })

  // F-02 sin romper F-03: «Columnas», que está dentro del tabpanel, sigue quedándose el foco.
  it('un clic fuera sobre «Columnas» le deja el foco a «Columnas»', async () => {
    await conFechas()
    abrirFiltros()
    const columnas = screen.getByText('Columnas', { selector: 'summary' })
    clicFuera(columnas)
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(document.activeElement).toBe(columnas)
  })

  // Pulsar un texto del panel no es salir de él: el foco no se va al tabpanel de detrás.
  it('pulsar un texto del panel lo deja abierto y con el foco dentro', async () => {
    await conFechas()
    abrirFiltros()
    pulsarDentro(within(elPanel()).getByText(/^Se ven/))
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
    expect(elPanel().contains(document.activeElement)).toBe(true)
  })

  it('un gesto que empieza dentro del panel y acaba fuera no lo cierra', async () => {
    await conFechas()
    abrirFiltros()
    fireEvent.pointerDown(within(elPanel()).getByRole('radio', { name: 'Rango' }))
    fireEvent.click(screen.getByRole('heading', { name: 'Ranking' }))
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
  })

  // F-04: el foco que sale con el teclado no se queda debajo del panel abierto.
  it('salir del panel con Tab lo cierra y deja el foco donde fue', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    const despues = screen.getByRole('searchbox', { name: /buscar por nombre/i })
    fireEvent.keyDown(within(elPanel()).getByRole('button', { name: 'Listo' }), { key: 'Tab' })
    act(() => despues.focus())
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(document.activeElement).toBe(despues)
    expect(elOrdenDeLaTabla()).toHaveLength(2)
  })

  it('un foco que mueve el código, sin tecla de por medio, no lo cierra', async () => {
    await conFechas()
    abrirFiltros()
    act(() => screen.getByRole('searchbox', { name: /buscar por nombre/i }).focus())
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
  })

  it('volver a «Filtros» con Mayús+Tab no es salir: el panel sigue abierto', async () => {
    await conFechas()
    abrirFiltros()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true })
    act(() => elBotonFiltros().focus())
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
  })

  it('con el puntero, el foco que sale no lo cierra antes del clic', async () => {
    await conFechas()
    abrirFiltros()
    const buscador = screen.getByRole('searchbox', { name: /buscar por nombre/i })
    fireEvent.pointerDown(buscador)
    act(() => buscador.focus())
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
    fireEvent.click(buscador)
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
    expect(document.activeElement).toBe(buscador)
  })

  it('«Listo» lo cierra', async () => {
    await conFechas()
    abrirFiltros()
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull()
  })

  // AC-04b: en escritorio no es un modal, y la tabla de detrás cambia en vivo.
  it('en escritorio no es modal, y la tabla se actualiza con el panel abierto', async () => {
    await conFechas()
    abrirFiltros()
    expect(elPanel().getAttribute('aria-modal')).toBe('false')
    marcarIa(/^En curso/)
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
    expect(elOrdenDeLaTabla()).toEqual(['Dora Vela'])
    expect(within(elPanel()).getByText('Se ven 1 de 6')).toBeTruthy()
  })

  it('las secciones van en su orden, y la que filtra lo dice en su título', async () => {
    await conFechas()
    abrirFiltros()
    const titulos = within(elPanel())
      .getAllByRole('group')
      .map((g) => g.querySelector('legend')?.textContent ?? '')
      .filter(Boolean)
    expect(titulos).toEqual([
      'Fecha de postulación',
      'Calificación con IA',
      'Ciudad',
      'Nota del perfil',
      'Pretensión',
    ])
    marcarIa(/^Fallida/)
    expect(within(elPanel()).getByRole('group', { name: 'Calificación con IA, filtrando' })).toBeTruthy()
    expect(within(elPanel()).getByRole('group', { name: 'Ciudad' })).toBeTruthy()
  })

  // AC-05
  it('la «×» de una etiqueta quita solo ese filtro', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: /^Lima — Lima/ }))
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    // Fallida y de Lima no hay nadie.
    expect(screen.getByText(/Ningún resultado con estos filtros/)).toBeTruthy()

    fireEvent.click(within(lasEtiquetas()!).getByRole('button', { name: /^Ciudad: Lima/ }))
    expect(elOrdenDeLaTabla()).toEqual(['Cira Núñez', 'Elsa Rojas'])
    expect(within(lasEtiquetas()!).getAllByRole('button')).toHaveLength(1)
    expect(elBotonFiltros().textContent).toContain('1')
  })

  // AC-06
  it('«Borrar filtros» limpia todos, búsqueda incluida, y no toca las marcas', async () => {
    await conFechas()
    marcar('Ana Pérez')
    fireEvent.change(screen.getByRole('searchbox', { name: /buscar por nombre/i }), {
      target: { value: 'elsa' },
    })
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    expect(elOrdenDeLaTabla()).toEqual(['Elsa Rojas'])

    fireEvent.click(screen.getByRole('button', { name: 'Borrar filtros' }))
    expect(elOrdenDeLaTabla()).toHaveLength(6)
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('')
    expect(lasEtiquetas()).toBeNull()
    expect(lasMarcadas()).toEqual(['Ana Pérez'])
  })

  /*
    F-06: los tres «Borrar filtros» con teclado. Los de la barra y la tabla
    vacía desaparecen al pulsarlos; el del pie se apaga. Ninguno puede dejar el
    foco en <body>.
  */
  it('«Borrar filtros» de la barra desaparece y deja el foco en «Filtros»', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    const borrar = screen.getByRole('button', { name: 'Borrar filtros' })
    act(() => borrar.focus())
    fireEvent.click(borrar)
    expect(screen.queryByRole('button', { name: 'Borrar filtros' })).toBeNull()
    expect(elOrdenDeLaTabla()).toHaveLength(6)
    expect(document.activeElement).toBe(elBotonFiltros())
  })

  it('«Borrar filtros» de la tabla vacía devuelve las filas y deja el foco en «Filtros»', async () => {
    await conFechas()
    fireEvent.change(screen.getByRole('searchbox', { name: /buscar por nombre/i }), {
      target: { value: 'nadie' },
    })
    const borrar = within(laTabla()).getByRole('button', { name: 'Borrar filtros' })
    act(() => borrar.focus())
    fireEvent.click(borrar)
    expect(elOrdenDeLaTabla()).toHaveLength(6)
    expect(document.activeElement).toBe(elBotonFiltros())
  })

  it('«Borrar filtros» del pie se apaga sin soltar el foco, y apagado no hace nada', async () => {
    await conFechas()
    abrirFiltros()
    const borrar = within(elPanel()).getByRole('button', { name: 'Borrar filtros' })
    expect(borrar.getAttribute('aria-disabled')).toBe('true')
    marcarIa(/^Fallida/)
    expect(borrar.getAttribute('aria-disabled')).toBe('false')

    act(() => borrar.focus())
    fireEvent.click(borrar)
    const fallida = within(elPanel()).getByRole('checkbox', { name: /^Fallida/ }) as HTMLInputElement
    expect(fallida.checked).toBe(false)
    expect(elOrdenDeLaTabla()).toHaveLength(6)
    expect(borrar.getAttribute('aria-disabled')).toBe('true')
    // Con `disabled` el navegador suelta el foco a <body>; jsdom no lo hace, así
    // que lo que se comprueba aquí es que no se apague de esa manera.
    expect(borrar.hasAttribute('disabled')).toBe(false)
    expect(document.activeElement).toBe(borrar)

    fireEvent.click(borrar)
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeTruthy()
    expect(document.activeElement).toBe(borrar)
  })

  /*
    La hoja del teléfono con el foco en ella misma —se pulsó un texto suyo—:
    Mayús+Tab saldría a «Filtros», detrás de la hoja modal.
  */
  it('en el teléfono, con el foco en la hoja misma, Tab y Mayús+Tab no salen de ella', async () => {
    const antes = window.matchMedia
    window.matchMedia = ((consulta: string) => ({
      matches: true,
      media: consulta,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia
    try {
      await conFechas()
      abrirFiltros()
      expect(elPanel().getAttribute('aria-modal')).toBe('true')
      pulsarDentro(within(elPanel()).getByText(/^Se ven/))
      expect(document.activeElement).toBe(elPanel())

      fireEvent.keyDown(elPanel(), { key: 'Tab', shiftKey: true })
      expect(document.activeElement).toBe(within(elPanel()).getByRole('button', { name: 'Listo' }))

      act(() => elPanel().focus())
      fireEvent.keyDown(elPanel(), { key: 'Tab' })
      expect(document.activeElement).toBe(within(elPanel()).getByRole('radio', { name: 'Un día' }))
    } finally {
      window.matchMedia = antes
    }
  })
})

describe('los filtros viven en la vacante, no en la pestaña', () => {
  // AC-07
  it('se conservan al ir a otra etapa y volver, con su insignia', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))

    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    expect(elBotonFiltros().textContent).toContain('1')
    expect(within(lasEtiquetas()!).getByRole('button', { name: /^IA: fallida/ })).toBeTruthy()

    irA('Perfil integral')
    await waitFor(() => expect(elOrdenDeLaTabla()).toEqual(['Cira Núñez', 'Elsa Rojas']))
  })

  it('fuera del perfil integral se aclara que la IA es la del currículum', async () => {
    await conFechas()
    abrirFiltros()
    expect(within(elPanel()).queryByText('Es la calificación del currículum.')).toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    irA('Prueba del puesto')
    await waitFor(() => expect(screen.getByText(/con nota de la prueba/)).toBeTruthy())
    abrirFiltros()
    expect(within(elPanel()).getByText('Es la calificación del currículum.')).toBeTruthy()
  })

  // Regla 6: la nota habla de la etapa que se mira.
  it('la etiqueta de la nota lleva el nombre de la etapa que se mira', async () => {
    await conFechas()
    abrirFiltros()
    fireEvent.change(within(elPanel()).getByLabelText('Nota del perfil, desde'), {
      target: { value: '60' },
    })
    expect(within(lasEtiquetas()!).getByRole('button', { name: /^Nota del perfil ≥ 60/ })).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    irA('Prueba del puesto')
    await waitFor(() =>
      expect(
        within(lasEtiquetas()!).getByRole('button', { name: /^Nota de la prueba ≥ 60/ }),
      ).toBeTruthy(),
    )
  })

  it('al cambiar de vacante se reinician', async () => {
    verRanking.mockImplementation(() => Promise.resolve(tanda(CON_FECHAS.map((f) => ({ ...f })))))
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={cliente}>
        <MemoryRouter initialEntries={['/admin/vacantes/1']}>
          <Link to="/admin/vacantes/2">Otra vacante</Link>
          <Routes>
            <Route path="/admin/vacantes/:id" element={<VacantePanelDetalle />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    await waitFor(() => expect(elOrdenDeLaTabla()).toHaveLength(6))
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    expect(elOrdenDeLaTabla()).toHaveLength(2)

    fireEvent.click(screen.getByRole('link', { name: 'Otra vacante' }))
    await waitFor(() => expect(elOrdenDeLaTabla()).toHaveLength(6))
    expect(elBotonFiltros().textContent).toBe('Filtros')
    expect(lasEtiquetas()).toBeNull()
  })
})

describe('el filtro de fecha de postulación', () => {
  // AC-08
  it('«Un día» deja solo a quien se postuló ese día calendario, y lo cuenta', async () => {
    await conFechas()
    abrirFiltros()
    escribirFecha('Postulados el día', '2026-09-12')
    expect(elOrdenDeLaTabla()).toEqual(['Beto Salas', 'Cira Núñez'])
    expect(within(elPanel()).getByText('Se ven 2 de 6')).toBeTruthy()
    expect(screen.getByText(/Se ven 2 de 6 de este corte/)).toBeTruthy()
  })

  // AC-09
  it('el rango trae los dos extremos y lo de en medio', async () => {
    await conFechas()
    abrirFiltros()
    elegirModo('Rango')
    escribirFecha('Postulados desde', '2026-09-12')
    escribirFecha('Postulados hasta', '2026-09-14')
    expect(elOrdenDeLaTabla()).toEqual(['Beto Salas', 'Cira Núñez', 'Dora Vela'])
  })

  // AC-10
  it('con un solo extremo, de ahí en adelante o hasta ahí', async () => {
    await conFechas()
    abrirFiltros()
    elegirModo('Rango')
    escribirFecha('Postulados desde', '2026-09-14')
    expect(elOrdenDeLaTabla()).toEqual(['Dora Vela', 'Elsa Rojas'])
    escribirFecha('Postulados desde', '')
    escribirFecha('Postulados hasta', '2026-09-10')
    expect(elOrdenDeLaTabla()).toEqual(['Ana Pérez'])
  })

  // AC-11
  it('«Desde» después de «Hasta» no se aplica y se avisa junto a los campos', async () => {
    await conFechas()
    abrirFiltros()
    elegirModo('Rango')
    escribirFecha('Postulados desde', '2026-09-15')
    escribirFecha('Postulados hasta', '2026-09-12')
    const aviso = within(elPanel()).getByRole('alert')
    expect(aviso.textContent).toMatch(/«Desde» es posterior a «Hasta»/)
    const desde = within(elPanel()).getByLabelText('Postulados desde')
    expect(desde.getAttribute('aria-invalid')).toBe('true')
    expect(desde.getAttribute('aria-describedby')).toBe(aviso.id)
    expect(elOrdenDeLaTabla()).toHaveLength(6)
    expect(elBotonFiltros().textContent).toBe('Filtros')
  })

  // AC-12
  it('«Últimos 7 días» rellena de hoy − 6 a hoy, y se puede editar', async () => {
    await conFechas()
    abrirFiltros()
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Últimos 7 días' }))
    const desde = within(elPanel()).getByLabelText('Postulados desde') as HTMLInputElement
    const hasta = within(elPanel()).getByLabelText('Postulados hasta') as HTMLInputElement
    expect(desde.value).toBe('2026-09-09')
    expect(hasta.value).toBe('2026-09-15')
    expect(desde.disabled).toBe(false)
    // Del 9 al 15: todos los que tienen fecha salvo el del 10… que también cae.
    expect(elOrdenDeLaTabla()).toEqual([
      'Ana Pérez',
      'Beto Salas',
      'Cira Núñez',
      'Dora Vela',
      'Elsa Rojas',
    ])
    escribirFecha('Postulados desde', '2026-09-13')
    expect(elOrdenDeLaTabla()).toEqual(['Dora Vela', 'Elsa Rojas'])
  })

  // Regla 10
  it('quien no tiene fecha queda fuera, y la ayuda lo dice', async () => {
    await conFechas()
    abrirFiltros()
    expect(within(elPanel()).getByText('Quien no tiene fecha queda fuera.')).toBeTruthy()
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Últimos 30 días' }))
    expect(elOrdenDeLaTabla()).not.toContain('Félix Soto')
  })
})

describe('el filtro de calificación con IA', () => {
  // AC-13
  it('«Fallida» deja solo las fallidas, y con dos casillas se ve la unión', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    expect(elOrdenDeLaTabla()).toEqual(['Cira Núñez', 'Elsa Rojas'])
    marcarIa(/^En curso/)
    expect(elOrdenDeLaTabla()).toEqual(['Cira Núñez', 'Dora Vela', 'Elsa Rojas'])
  })

  it('cada casilla lleva cuántas hay en la tanda', async () => {
    await conFechas()
    abrirFiltros()
    expect(within(elPanel()).getByRole('checkbox', { name: /^Calificada\s*2$/ })).toBeTruthy()
    expect(within(elPanel()).getByRole('checkbox', { name: /^En curso\s*1$/ })).toBeTruthy()
    expect(within(elPanel()).getByRole('checkbox', { name: /^Fallida\s*2$/ })).toBeTruthy()
  })
})

describe('marcar todo lo que se ve', () => {
  // AC-14
  it('con un filtro puesto marca exactamente las visibles y ninguna oculta', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    fireEvent.click(marcarTodo())
    expect(lasMarcadas()).toEqual(['Cira Núñez', 'Elsa Rojas'])

    fireEvent.click(screen.getByRole('button', { name: 'Borrar filtros' }))
    expect(lasMarcadas()).toEqual(['Cira Núñez', 'Elsa Rojas'])
  })

  // AC-15
  it('con todas marcadas las suelta, y con algunas queda en intermedio', async () => {
    await conFechas()
    marcar('Ana Pérez')
    expect((marcarTodo() as HTMLInputElement).indeterminate).toBe(true)
    expect((marcarTodo() as HTMLInputElement).checked).toBe(false)
    fireEvent.click(marcarTodo())
    expect(lasMarcadas()).toHaveLength(6)
    expect((marcarTodo() as HTMLInputElement).checked).toBe(true)
    expect((marcarTodo() as HTMLInputElement).indeterminate).toBe(false)
    fireEvent.click(marcarTodo())
    expect(lasMarcadas()).toEqual([])
  })

  // AC-22
  it('sin filas a la vista se explica, se ofrece «Borrar filtros» y la casilla se apaga', async () => {
    await conFechas()
    fireEvent.change(screen.getByRole('searchbox', { name: /buscar por nombre/i }), {
      target: { value: 'nadie' },
    })
    expect(screen.getByText(/Ningún resultado con estos filtros/)).toBeTruthy()
    expect(screen.getByText(/Hay 6 sin filtrar en este corte/)).toBeTruthy()
    expect((marcarTodo() as HTMLInputElement).disabled).toBe(true)
    const enLaTabla = within(laTabla()).getByRole('button', { name: 'Borrar filtros' })
    fireEvent.click(enLaTabla)
    expect(elOrdenDeLaTabla()).toHaveLength(6)
  })
})

describe('la barra de lo marcado', () => {
  // AC-17
  it('sin marcadas no existe', async () => {
    await conFechas()
    expect(screen.queryByRole('group', { name: 'Lo marcado' })).toBeNull()
    expect(screen.queryByLabelText(/^Motivo \(/)).toBeNull()
  })

  // AC-16 (la parte que se ve sin navegador: aparece con la primera marca)
  it('aparece con la primera marca, con el motivo y las acciones', async () => {
    await conFechas()
    marcar('Ana Pérez')
    const barra = screen.getByRole('group', { name: 'Lo marcado' })
    expect(within(barra).getByText('1 persona marcada')).toBeTruthy()
    expect(within(barra).getByLabelText(/^Motivo \(/)).toBeTruthy()
    expect(within(barra).getByRole('button', { name: 'Avanzar a 1 persona' })).toBeTruthy()
    expect(within(barra).getByRole('button', { name: 'Soltar selección' })).toBeTruthy()
  })

  // AC-18
  it('avanza a las cinco marcadas, una a una, y lo deja todo limpio', async () => {
    await conFechas()
    for (const nombre of ['Ana Pérez', 'Beto Salas', 'Cira Núñez', 'Dora Vela', 'Elsa Rojas']) {
      marcar(nombre)
    }
    const barra = screen.getByRole('group', { name: 'Lo marcado' })
    const avanzarA5 = within(barra).getByRole('button', { name: 'Avanzar a 5 personas' })
    // Sin motivo no se puede: el backend lo exige y la pantalla lo evita.
    expect((avanzarA5 as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(within(barra).getByLabelText(/^Motivo \(/), {
      target: { value: 'Pasan a la prueba' },
    })
    const llamadasAntes = verRanking.mock.calls.length
    fireEvent.click(avanzarA5)

    await waitFor(() => expect(avanzar).toHaveBeenCalledTimes(5))
    expect(avanzar.mock.calls.map((c) => c[0])).toEqual([101, 102, 103, 104, 105])
    expect(avanzar.mock.calls.every((c) => c[1] === 'Pasan a la prueba')).toBe(true)
    await waitFor(() =>
      expect(screen.getByText(/Avanzaron: Ana Pérez, Beto Salas, Cira Núñez, Dora Vela, Elsa Rojas\./)).toBeTruthy(),
    )
    expect(lasMarcadas()).toEqual([])
    expect(screen.queryByRole('group', { name: 'Lo marcado' })).toBeNull()
    await waitFor(() => expect(verRanking.mock.calls.length).toBeGreaterThan(llamadasAntes))
  })

  it('quien no avanza sale nombrado con lo que dijo el backend', async () => {
    avanzar.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('No tienes permiso'))
    await conFechas()
    marcar('Ana Pérez')
    marcar('Beto Salas')
    fireEvent.change(screen.getByLabelText(/^Motivo \(/), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Avanzar a 2 personas' }))
    await waitFor(() =>
      expect(screen.getByText(/No avanzaron: Beto Salas \(No tienes permiso\)/)).toBeTruthy(),
    )
    expect(screen.getByText(/Avanzaron: Ana Pérez\./)).toBeTruthy()
  })

  // AC-19
  it('«Descartar…» abre la ventana con los nombres y no descarta hasta confirmar', async () => {
    PUEDE_MOVER = true
    await conFechas()
    marcar('Ana Pérez')
    marcar('Cira Núñez')
    fireEvent.change(screen.getByLabelText(/^Motivo \(/), {
      target: { value: 'No encaja' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Descartar…' }))
    const ventana = screen.getByRole('dialog', { name: 'Descartar a 2 personas' })
    expect(within(ventana).getByText('Ana Pérez')).toBeTruthy()
    expect(within(ventana).getByText('Cira Núñez')).toBeTruthy()
    expect(mover).not.toHaveBeenCalled()
  })

  // AC-20
  it('seis marcadas y dos ocultas: cuenta cuatro, lo dice, y actúa sobre cuatro', async () => {
    await conFechas()
    fireEvent.click(marcarTodo())
    abrirFiltros()
    elegirModo('Rango')
    escribirFecha('Postulados desde', '2026-09-12')
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    // Quedan fuera Ana (día 10) y Félix (sin fecha).
    const barra = screen.getByRole('group', { name: 'Lo marcado' })
    expect(within(barra).getByText(/4 personas marcadas · 2 fuera de vista/)).toBeTruthy()
    const avanzarA4 = within(barra).getByRole('button', { name: 'Avanzar a 4 personas' })
    fireEvent.change(within(barra).getByLabelText(/^Motivo \(/), { target: { value: 'x' } })
    fireEvent.click(avanzarA4)
    await waitFor(() => expect(avanzar).toHaveBeenCalledTimes(4))
    expect(avanzar.mock.calls.map((c) => c[0])).not.toContain(101)
    expect(avanzar.mock.calls.map((c) => c[0])).not.toContain(106)
  })

  it('«Soltar las ocultas» suelta solo las que el filtro esconde', async () => {
    await conFechas()
    fireEvent.click(marcarTodo())
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Soltar las ocultas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Borrar filtros' }))
    expect(lasMarcadas()).toEqual(['Cira Núñez', 'Elsa Rojas'])
  })

  it('«Soltar selección» las suelta todas y la barra se va', async () => {
    await conFechas()
    marcar('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Soltar selección' }))
    expect(lasMarcadas()).toEqual([])
    expect(screen.queryByRole('group', { name: 'Lo marcado' })).toBeNull()
  })

  // AC-23
  it('sin permiso de mover postulaciones no hay «Descartar…»', async () => {
    PUEDE_MOVER = false
    await conFechas()
    marcar('Ana Pérez')
    expect(screen.queryByRole('button', { name: /^Descartar/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Avanzar a 1 persona' })).toBeTruthy()
  })

  // AC-25: el contador se anuncia a quien lee con lector de pantalla.
  it('cuántas hay marcadas se anuncia en una región viva', async () => {
    await conFechas()
    const regiones = () => screen.getAllByRole('status').map((r) => r.textContent)
    expect(regiones()).not.toContain('3 personas marcadas')
    marcar('Ana Pérez')
    marcar('Beto Salas')
    marcar('Cira Núñez')
    expect(regiones()).toContain('3 personas marcadas')
  })
})

describe('el Excel con los filtros nuevos', () => {
  // AC-21
  it('lleva exactamente las filas visibles, en su orden, y dice los filtros nuevos', async () => {
    await conFechas()
    abrirFiltros()
    marcarIa(/^Fallida/)
    fireEvent.click(within(elPanel()).getByRole('button', { name: 'Listo' }))
    fireEvent.click(screen.getByRole('button', { name: /Descargar Excel/ }))
    await waitFor(() => expect(pedirExcel).toHaveBeenCalledOnce())
    const pedido = pedirExcel.mock.calls[0]?.[1] as { postulacionIds: number[]; filtroDescrito: string }
    expect(pedido.postulacionIds).toEqual([103, 105])
    expect(pedido.filtroDescrito).toContain('IA: fallida')
  })
})

/*
 * Una vacante nueva (V67) rinde la prueba que se escribe en su editor: el bloque
 * «Prueba técnica» no tiene nada que elegir, solo el estado y «Armar la prueba»,
 * y publicar la vacante exige esa prueba publicada (AC-01, AC-03).
 *
 * `verPreguntasPropias` solo se llama con la ruta de la prueba: ninguna otra
 * prueba de este archivo tiene preguntas propias.
 */
const verLaPruebaPropia = vi.fn()
vi.mock('../api/preguntasPropias', async (original) => ({
  ...(await original<typeof import('../api/preguntasPropias')>()),
  verPreguntasPropias: (id: number, ruta?: string) => verLaPruebaPropia(id, ruta),
  elegirOrigenDePreguntas: (id: number, origen: string) => elegirOrigen(id, origen),
}))

describe('una vacante nueva rinde la prueba de su editor (V67)', () => {
  const conLaPrueba = (estado: 'BORRADOR' | 'PUBLICADA', vacante: Record<string, unknown> = {}) => {
    sinRuido.verVacante = () =>
      Promise.resolve({ ...VACANTE, instrumentoEtapaTecnica: 'PRUEBA_PROPIA', ...vacante })
    verLaPruebaPropia.mockResolvedValue({
      vacanteId: 1,
      titulo: 'Ingeniera',
      nivel: 'EJECUCION',
      origen: 'PRUEBA_PROPIA',
      aplicaEvaluacion: true,
      puedeEditar: true,
      hayPostulantes: false,
      borrador: null,
      publicada: null,
      recalificacion: null,
      proposito: 'PRUEBA_PUESTO',
      resumen:
        estado === 'BORRADOR'
          ? { estado, puntos: 70, criterios: 3, preguntas: 8, entregables: 2 }
          : { estado, puntos: 100, criterios: 5, preguntas: 9, entregables: 2, minutos: 90, cuestionario: false },
    })
  }
  afterEach(() => {
    sinRuido.verVacante = () => Promise.resolve(VACANTE)
  })

  it('sin desplegables ni minutos ni la tarjeta de la ficha: el estado y «Armar la prueba» (AC-01)', async () => {
    conLaPrueba('BORRADOR')
    await pintar()

    expect(await screen.findByText('Borrador · 70 de 100 puntos · 2 entregables')).toBeTruthy()
    expect(verLaPruebaPropia).toHaveBeenCalledWith(1, 'prueba-propia')
    expect(screen.queryByRole('combobox', { name: /qué rendirá en la etapa técnica/i })).toBeNull()
    expect(screen.queryByRole('combobox', { name: /prueba del puesto/i })).toBeNull()
    expect(screen.queryByText('Cuánto tiempo tendrá')).toBeNull()
    expect(screen.queryByRole('link', { name: /la prueba técnica →/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Armar la prueba →' }).getAttribute('href')).toBe(
      '/admin/vacantes/1/prueba',
    )
    // «Pesos de la decisión» sigue igual.
    expect(screen.getByRole('combobox', { name: /qué pesos rigen la decisión/i })).toBeTruthy()
  })

  it('con la prueba en borrador no se publica, y lo dice (AC-03)', async () => {
    conLaPrueba('BORRADOR', { estado: 'BORRADOR' })
    await pintar()

    await screen.findByText('Borrador · 70 de 100 puntos · 2 entregables')
    const boton = screen.getByRole('button', { name: 'Publicar en el portal' })
    expect((boton as HTMLButtonElement).disabled).toBe(true)
    expect(screen.queryByText('Todo listo: ya se puede publicar.')).toBeNull()
    expect(screen.getByText(/publicar su\s+prueba técnica/)).toBeTruthy()
  })

  /*
    H-03: el bloque de lote de la prueba pondera y califica la rúbrica de una PLANTILLA.
    Con la prueba del editor esa rúbrica no existe, y el bloque acababa diciendo que la
    persona «no tiene rúbrica de prueba que calificar» (AC-15).
  */
  it('la pestaña de la prueba no monta el lote de la plantilla (AC-15)', async () => {
    conLaPrueba('PUBLICADA', { estado: 'PUBLICADA' })
    // Rita entregó y espera a la persona que califica: con la plantilla, el lote la contaría.
    await pintar([...TANDA, fila(97, 'Rita Entregó', 'PRUEBA_CALIFICANDO', null)])
    irA('Prueba del puesto')

    // La pestaña es la de la prueba del editor, y la lista aparte ya no existe (V89).
    await waitFor(() => expect(losCortes()).toBeTruthy())
    expect(screen.queryByText(/No completaron la prueba/)).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Las notas de la prueba' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Ver qué le falta/ })).toBeNull()
  })

  it('la vacante con la prueba del editor no tiene el bloque «Plazos de la prueba»: su fecha va en la configuración de la prueba (AC-13)', async () => {
    conLaPrueba('PUBLICADA', { estado: 'BORRADOR' })
    await pintar()

    await screen.findByText('Publicada · 5 criterios · 2 entregables · 90 min')
    expect(screen.queryByText('Plazos de la prueba')).toBeNull()
  })

  it('con la prueba publicada, el botón y el cartel dicen lo mismo', async () => {
    conLaPrueba('PUBLICADA', { estado: 'BORRADOR' })
    await pintar()

    expect(await screen.findByText('Publicada · 5 criterios · 2 entregables · 90 min')).toBeTruthy()
    await waitFor(() => expect(screen.getByText('Todo listo: ya se puede publicar.')).toBeTruthy())
    const boton = screen.getByRole('button', { name: 'Publicar en el portal' })
    expect((boton as HTMLButtonElement).disabled).toBe(false)
  })
})

/*
 * «Qué buscar en el CV» (V80): los puntos bajo el correo, la línea de estado, el
 * orden «Por lo buscado», el Excel con ese orden y el bloque de la ficha.
 */
describe('«Qué buscar en el CV» en el ranking (V80)', () => {
  const LINEAS = ['Cocina saludable', 'Dirige equipos', 'Controla mermas', 'Certificado BPM']
  const buscada = (estado: string, tiene = 0, menciona = 0) => ({
    estado,
    tiene,
    menciona,
    total: 4,
    notaLoBuscado: estado === 'TERMINADA' ? ((tiene * 100 + menciona * 50) / 4) : null,
    notaCriteriosGenerales: 80,
    lineas: LINEAS.map((texto, i) => ({
      orden: i + 1,
      texto,
      estado:
        estado !== 'TERMINADA' ? null : i < tiene ? 'TIENE' : i < tiene + menciona ? 'MENCIONA' : 'NO_APARECE',
      frase: estado === 'TERMINADA' && i < tiene ? `Frase del CV ${i + 1}` : null,
      nota: estado === 'TERMINADA' ? `Nota ${i + 1}` : null,
      pregunta: estado === 'TERMINADA' && i >= tiene ? `¿Pregunta ${i + 1}?` : null,
    })),
  })
  // Rodrigo 1+1, Camila buscando, Fátima 4 de 4, Lucía con el CV sin texto.
  const CON_BUSQUEDA = [
    { ...EN_PERFIL, notaCurriculum: 72.5, busqueda: buscada('TERMINADA', 1, 1) },
    { ...LE_TOCA, busqueda: buscada('TERMINADA', 4) },
    { ...EN_PRUEBA, busqueda: buscada('BUSCANDO') },
    { ...TERMINADA, busqueda: buscada('SIN_TEXTO') },
  ] as FilaRanking[]
  const CON_LINEAS = { queBuscarEnElCv: LINEAS, pesoQueBuscarEnElCv: 25, puedeVolverABuscar: true }
  const elOrden = () => screen.getByRole('group', { name: 'Orden' })

  it('AC-16: un punto por línea, la etiqueta del CV sin texto y la línea de estado', async () => {
    await pintar(CON_BUSQUEDA, true, CON_LINEAS)
    verCorte('Toda la tanda')

    expect(screen.getByText('2 de 4 listos · 1 buscando · 1 CV sin texto')).toBeTruthy()
    expect(screen.getByText('4 de 4 requisitos')).toBeTruthy()
    expect(screen.getByText('1 de 4 requisitos')).toBeTruthy()
    expect(screen.getByText('Buscando requisitos')).toBeTruthy()
    expect(within(laTabla()).getByText('CV sin texto')).toBeTruthy()
  })

  it('AC-17: «Por lo buscado» ordena por lo que tienen; una cabecera vuelve a «De siempre»', async () => {
    await pintar(CON_BUSQUEDA, true, CON_LINEAS)
    verCorte('Toda la tanda')
    const deSiempre = elOrdenDeLaTabla()

    fireEvent.click(within(elOrden()).getByRole('button', { name: 'Por lo buscado' }))
    expect(elOrdenDeLaTabla()).toEqual(['Fátima Quispe', 'Rodrigo Ayala', 'Camila Reyes', 'Lucía Ferrer'])

    ordenarPor('Candidato')
    expect(
      within(elOrden()).getByRole('button', { name: 'De siempre' }).getAttribute('aria-pressed'),
    ).toBe('true')

    fireEvent.click(within(elOrden()).getByRole('button', { name: 'Por lo buscado' }))
    fireEvent.click(within(elOrden()).getByRole('button', { name: 'De siempre' }))
    expect(elOrdenDeLaTabla()).toEqual(deSiempre)
  })

  it('AC-20: el Excel sale en el orden de la pantalla y dice «Orden: por lo buscado»', async () => {
    await pintar(CON_BUSQUEDA, true, CON_LINEAS)
    verCorte('Toda la tanda')
    fireEvent.click(within(elOrden()).getByRole('button', { name: 'Por lo buscado' }))
    fireEvent.click(screen.getByRole('button', { name: /Descargar Excel/ }))

    await waitFor(() => expect(pedirExcel).toHaveBeenCalledOnce())
    const pedido = pedirExcel.mock.calls[0]?.[1] as { postulacionIds: number[]; filtroDescrito: string }
    expect(pedido.postulacionIds).toEqual([92, 91, 93, 94])
    expect(pedido.filtroDescrito).toContain('Orden: por lo buscado')
    expect(pedido.filtroDescrito).not.toContain('Orden del ranking')
  })

  it('AC-18: la ficha empieza por el recuento, la nota del CV con sus pesos y una fila por línea', async () => {
    await pintar(CON_BUSQUEDA, true, CON_LINEAS)
    verCorte('Toda la tanda')
    fireEvent.click(within(laTabla()).getByRole('button', { name: 'Rodrigo Ayala' }))

    const bloque = await screen.findByRole('region', { name: 'Qué buscar en el CV' })
    expect(within(bloque).getByText('1 de 4')).toBeTruthy()
    expect(within(bloque).getByText('pesan 75 %')).toBeTruthy()
    expect(within(bloque).getByText('pesa 25 %')).toBeTruthy()
    expect(within(bloque).getByText('72.5')).toBeTruthy()
    expect(within(bloque).getByText('«Frase del CV 1»')).toBeTruthy()
    expect(within(bloque).getByText('Lo tiene')).toBeTruthy()
    expect(within(bloque).getByText('Lo menciona, sin detalle')).toBeTruthy()
    expect(within(bloque).getAllByText('No aparece')).toHaveLength(2)
    expect(within(bloque).getAllByText('Para la entrevista:')).toHaveLength(3)
  })

  it('AC-19: con la búsqueda fallida, «Volver a buscar» solo con el permiso, y encola esa', async () => {
    volverABuscar.mockResolvedValue({ estado: 'ENCOLADA', mensaje: 'La búsqueda quedó en cola.' })
    const fallida = [{ ...EN_PERFIL, notaCurriculum: 80, busqueda: buscada('FALLIDA') }] as FilaRanking[]
    await pintar(fallida, true, CON_LINEAS)
    verCorte('Toda la tanda')
    fireEvent.click(within(laTabla()).getByRole('button', { name: 'Rodrigo Ayala' }))

    const bloque = await screen.findByRole('region', { name: 'Qué buscar en el CV' })
    expect(within(bloque).getByText(/No se pudo buscar\./)).toBeTruthy()
    // QA-02: la fila de la nota dice lo mismo que el estado, no que está buscando
    expect(within(bloque).getByText('Qué buscar en el CV · no se pudo buscar')).toBeTruthy()
    expect(within(bloque).getByText('aún no suma')).toBeTruthy()
    expect(within(bloque).getByText('por ahora, todo')).toBeTruthy()
    expect(within(bloque).queryByText(/buscando/i)).toBeNull()
    fireEvent.click(within(bloque).getByRole('button', { name: 'Volver a buscar' }))
    await waitFor(() => expect(volverABuscar).toHaveBeenCalledWith(91))
    expect(await within(bloque).findByText('La búsqueda quedó en cola.')).toBeTruthy()
  })

  it('buscando, la fila de la nota dice «buscando…» y aún no suma', async () => {
    const enCurso = [{ ...EN_PERFIL, notaCurriculum: 80, busqueda: buscada('BUSCANDO') }] as FilaRanking[]
    await pintar(enCurso, true, CON_LINEAS)
    verCorte('Toda la tanda')
    fireEvent.click(within(laTabla()).getByRole('button', { name: 'Rodrigo Ayala' }))

    const bloque = await screen.findByRole('region', { name: 'Qué buscar en el CV' })
    expect(within(bloque).getByText('Qué buscar en el CV · buscando…')).toBeTruthy()
    expect(within(bloque).getByText('aún no suma')).toBeTruthy()
    expect(within(bloque).getByText('Buscando en su CV…')).toBeTruthy()
    expect(within(bloque).queryByText(/No se pudo buscar/)).toBeNull()
  })

  it('sin el permiso no sale el botón', async () => {
    const fallida = [{ ...EN_PERFIL, busqueda: buscada('FALLIDA') }] as FilaRanking[]
    await pintar(fallida, true, { ...CON_LINEAS, puedeVolverABuscar: false })
    verCorte('Toda la tanda')
    fireEvent.click(within(laTabla()).getByRole('button', { name: 'Rodrigo Ayala' }))

    const bloque = await screen.findByRole('region', { name: 'Qué buscar en el CV' })
    expect(within(bloque).queryByRole('button', { name: 'Volver a buscar' })).toBeNull()
  })

  it('sin líneas en la vacante no sale nada nuevo', async () => {
    await pintar(TANDA, true)
    verCorte('Toda la tanda')

    expect(screen.queryByRole('group', { name: 'Orden' })).toBeNull()
    expect(screen.queryByText(/listos/)).toBeNull()
  })
})

// ---------- El recorrido de la vacante (V95) ----------

describe('cada vacante con sus etapas: las pestañas y la tuerca', () => {
  const etapa = (codigo: string, nombre: string) => ({ codigo, nombre, descripcion: `Qué es ${nombre}`, fija: codigo === 'PERFIL_INTEGRAL' })
  const PERFIL = etapa('PERFIL_INTEGRAL', 'Perfil Integral de Preselección')
  const PRUEBA = etapa('PRUEBA_PUESTO', 'Prueba del puesto')
  const SIMULACION = etapa('SIMULACION', 'Simulación de trabajo')
  const DECISION = etapa('DECISION', 'Decisión')
  const pestanas = () =>
    within(screen.getByRole('tablist', { name: 'Etapa del ranking' }))
      .getAllByRole('tab')
      .map((t) => t.textContent)

  it('sin Simulación ni Validación, el ranking solo tiene Perfil, Prueba y Decisión (AC-15)', async () => {
    sinRuido.verVacante = () => Promise.resolve({ ...VACANTE, etapas: [PERFIL, PRUEBA, DECISION] })
    await pintar()

    await waitFor(() => expect(pestanas()).toEqual(['Perfil integral', 'Prueba del puesto', 'Decisión']))
  })

  it('un enlace con ?etapa=SIMULACION a una vacante sin Simulación abre el Perfil Integral (AC-15)', async () => {
    sinRuido.verVacante = () => Promise.resolve({ ...VACANTE, etapas: [PERFIL, PRUEBA, DECISION] })
    await pintar(TANDA, true, {}, '/admin/vacantes/1?etapa=SIMULACION')

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Perfil integral' }).getAttribute('aria-selected')).toBe('true'),
    )
    expect(screen.queryByRole('tab', { name: 'Simulación' })).toBeNull()
  })

  it('las pestañas siguen el orden de la vacante: Perfil → Simulación → Prueba', async () => {
    sinRuido.verVacante = () => Promise.resolve({ ...VACANTE, etapas: [PERFIL, SIMULACION, PRUEBA] })
    await pintar()

    await waitFor(() => expect(pestanas()).toEqual(['Perfil integral', 'Simulación', 'Prueba del puesto']))
  })

  it('sin Prueba del puesto, la tuerca no enseña «Prueba técnica» (AC-02)', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({ ...VACANTE, etapas: [PERFIL, DECISION], puedeConfigurarElPase: true, etapasEditables: true })
    await pintar()

    expect(await screen.findByRole('group', { name: 'Etapas de esta vacante' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Prueba técnica' })).toBeNull()
    expect(screen.queryByText('Plazos de la prueba')).toBeNull()
  })

  it('con la Simulación detrás del Perfil, «Calificar y avanzar sola» lo dice (AC-17)', async () => {
    sinRuido.verVacante = () =>
      Promise.resolve({
        ...VACANTE,
        etapas: [PERFIL, SIMULACION, PRUEBA, DECISION],
        calificacionAutomatica: true,
        puedeConfigurarElPase: true,
      })
    await pintar()

    expect(
      await screen.findByText(
        'Encendido: cada persona que postule se califica sola y, si llega a la nota mínima, pasa a la simulación de trabajo sin que nadie intervenga. Tú decides el resto, cuando ya tienes sus notas',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Quien llegue a esta nota en el Perfil Integral pasa sola a la simulación de trabajo. Quien no llegue espera a que alguien del equipo decida.',
      ),
    ).toBeTruthy()
  })
})
