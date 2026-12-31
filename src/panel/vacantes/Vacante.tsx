/**
 * Una vacante por dentro: el embudo, el ranking y el avance de etapa.
 *
 * Es la pantalla de trabajo del equipo. Tres decisiones que la ordenan:
 *
 *   - **El ranking es la mesa de decision.** Cada fila lleva su casilla de
 *     avance; se marca a quienes pasan, se escribe UN motivo y se confirma en
 *     tanda. El backend aplica a cada uno el estado siguiente que calcula su
 *     maquina de estados: aqui no se elige el destino, solo quien avanza.
 *   - **La ficha se abre debajo de la fila**, no en otra pagina: comparar
 *     candidatos es ir y volver, y cada ida a otra pantalla pierde el sitio.
 *   - **Los fallos del avance se cuentan uno a uno.** Avanzar en tanda puede
 *     fallar a medias; decir «fallo» a secas dejaria sin saber quien si paso.
 */

import { Fragment, useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  activarCalificacionAutomatica,
  elegirInstrumentoTecnico,
  asignarPlantillaPrueba,
  cerrarVacante,
  desarchivarVacante,
  confirmarAvance,
  crearRequisito,
  descargarExcelDelRanking,
  listarVersionesBanco,
  listarPlantillasPrueba,
  listarPuestos,
  listarRequisitos,
  listarVersionesPrueba,
  verVersionDePrueba,
  publicarVacante,
  quitarRequisito,
  verCatalogos,
  verFicha,
  verHistorial,
  verPerfilIntegral,
  verDesgloseEvaluacion,
  verMetricasValidacion,
  verNotasPrueba,
  ponerNotaCriterioPrueba,
  ponerNotaCriterioSimulacion,
  verNotasSimulacion,
  verRanking,
  verValidacion,
  verVacante,
} from '../api/panel'
import { ErrorApi } from '../api/cliente'
import type {
  BancoFijo,
  Catalogos,
  DesgloseEvaluacion,
  ElegirInstrumentoTecnico as DatosDelInstrumento,
  Hallazgo,
  InstrumentoTecnico,
  FilaRanking,
  NotaCriterioEtapa,
  PruebaPrestada,
  RankingVacante,
  VacantePanel,
  VersionPrueba,
} from '../api/tipos'
import { rutas } from '@/rutas'
import { fechaCortaDeLima } from '@/dominio/horaDeLima'
import { ahora, formatearFechaCorta, formatearFechaLarga } from '@/dominio/reloj'
import tabla from '../ui/Tabla.module.css'
import { DescargarCv } from './DescargarCv'
import { DescartarPostulacion } from './DescartarPostulacion'
import { ReabrirPostulacion } from './ReabrirPostulacion'
import { ContratarDesdeLaFicha } from './ContratarDesdeLaFicha'
import { BarraDeLaSeleccion } from './BarraDeLaSeleccion'
import { EtiquetasDeFiltros, FiltrosDelRanking } from './FiltrosDelRanking'
import { EntregablesDePrueba } from './EntregablesDePrueba'
import { RespuestasDePrueba } from './RespuestasDePrueba'
import { CierreDeLaVacante, PlazoDeUnaPersona } from './CierreDePrueba'
import { CalificarAUno, CalificarLaTanda } from './CalificarConIa'
import { NotaDeLaPrueba } from './NotaDeLaPrueba'
import { LaTandaDeLaPrueba } from './LaTandaDeLaPrueba'
import { EstadoDeLaPruebaTecnica } from './prueba-tecnica/EstadoDeLaPruebaTecnica'
import { claveDelCuestionario } from './prueba-tecnica/consultas'
import { verCuestionarioTecnico } from '../api/panel'
import {
  ETAPAS_PANEL,
  SIN_FILTROS,
  alternarMarcarTodo,
  alternarOrden,
  CORTE_DE_LA_TANDA,
  cifrasDeLaEtapa,
  ciudadesDelRanking,
  columnasDelRanking,
  columnasVisibles,
  COLUMNAS_APAGADAS_AL_ABRIR,
  comoSeOrdena,
  cuantasApagadas,
  criteriosQueSePintan,
  cuantasPorCalificacion,
  cuantasPorPrueba,
  cuantoCubre,
  describirFiltro,
  esDelCurriculum,
  estadoDeMarcarTodo,
  filtrar,
  filtrarFino,
  noLaCompleto,
  filtrosActivos,
  hayFiltroPuesto,
  laEtapaDe,
  marcasFueraDeVista,
  porPilar,
  SENALES,
  lecturaDeLaNota,
  nombreDelGrupo,
  rotuloCortoDelGrupo,
  veredictosDeLaTanda,
  ordenar,
  porQueNoHayNota,
  porQueNoHayNotaCorto,
  NOTA_EN_CAMINO,
  notaEnCamino,
  desgloseDelPonderado,
  pretensionDicha,
  queTraeLaTanda,
  quitarFiltro,
  recuentos,
  resenasDichas,
  resumenDeLaTanda,
  rotuloDeVista,
  seExportaAExcel,
  estadoEnDos,
  notaDelCriterio,
  claveDelCriterio,
  notaEscrita,
  tonoDelCriterio,
  corteDondeSeVe,
  type CiudadDelRanking,
  type EstadoDeLaIa,
  type EtapaPanel,
  type Filtros,
  type Orden,
  type QueTraeLaTanda,
  type Vista,
} from './ranking'
import { BarraDeInformes } from './informes/BarraDeInformes'
import { BotonInformeGeneral } from './informe-general/BotonInformeGeneral'
import { RemuneracionDeLaVacante } from './Remuneracion'
import { ResenasDeLaFicha } from './ResenasDeLaFicha'
import { IconoEstrella, IconoFiltros } from '@/ui/Iconos'
import { DesglosePorPuntos } from './preguntas/DesglosePorPuntos'
import { OrigenDeLasPreguntas, usePreguntasListas } from './preguntas/OrigenDeLasPreguntas'
import { PruebaDeLaVacante, rindeLaPruebaPropia, usePruebaLista } from './preguntas/PruebaDeLaVacante'
import { PesosDeLaDecision } from './PesosDeLaDecision'
import { PruebaDelCandidato } from './PruebaDelCandidato'
import { ElTiempoDeLaPrueba } from './MasTiempoDeLaPrueba'
import { NotaMinimaDelPase } from './NotaMinimaDelPase'
import { turnoDeLaVacante } from './turnoDeLaVacante'
import { loQueFaltaParaPublicar } from './loQueFaltaParaPublicar'
import { EtapasDeLaVacante } from './EtapasDeLaVacante'
import {
  ETAPA_PRUEBA,
  RECORRIDO_DE_SIEMPRE,
  etapasDelRanking,
  noLeFaltanEtapas,
  recorridoDe,
  sinEtapaSiguiente,
  textoDelPase,
  tieneEtapa,
} from './etapasDeLaVacante'
import estilos from './Vacante.module.css'
import {
  CasillaQueBuscar,
  EstadoDeLoBuscado,
  LoBuscadoEnLaFicha,
  PuntosDeLoBuscado,
} from './QueBuscarEnElCv'
import { ordenarPorLoBuscado } from './reglasQueBuscar'

/**
 * El semaforo del sistema, aplicado a lo que la IA marca.
 *
 * Verde, ambar y rojo ya significan hecho, duda y error en todo el producto, y
 * un hallazgo es exactamente eso. Lo que no encaja en los tres se queda neutro
 * en vez de inventarle un color.
 */
function tonoDe(codigo: string): string {
  const c = codigo.toUpperCase()
  if (c === 'FORTALEZA' || c === 'VERDE') return estilos.bien ?? ''
  if (c === 'ALERTA' || c === 'AMBAR' || c === 'ÁMBAR') return estilos.duda ?? ''
  if (c === 'RIESGO' || c === 'RIESGO_CRITICO' || c === 'ROJO') return estilos.mal ?? ''
  return ''
}

/** El codigo del backend, dicho como se lee. */
function enPalabras(codigo: string): string {
  return codigo.replaceAll('_', ' ').toLowerCase()
}

/**
 * Los cuatro tipos de hallazgo que se enseñan, en el orden en el que se leen.
 *
 * ⚠️ **`PREFERENCIA` no está, y las alertas tampoco.** Los dos existen en el
 * backend y se siguen guardando; lo que se decidió es que esta lista enseña lo
 * que decide —en qué es bueno, qué riesgo trae y qué no sabemos de él— y nada
 * más. Una preferencia («su motivación está en lo técnico») es contexto para la
 * entrevista, no un hallazgo que mueva una decisión, y engordaba la lista.
 *
 * ⚠️ **`FALTA_EVIDENCIA` SÍ está, y no es un riesgo.** Un riesgo es algo que la
 * persona hace mal; una falta de evidencia es algo que no sabemos. No son lo
 * mismo —lo prohíbe expresamente la Regla 1 del documento 03— y el hueco suele
 * ser lo que decide una entrevista: «no hay evidencia de gestión de equipos» no
 * descalifica, dice qué hay que preguntar.
 *
 * El orden no es el que llegue: primero lo que suma, luego lo que resta, y al
 * final lo que falta por saber.
 */
const TIPOS_QUE_SE_ENSENAN = [
  'FORTALEZA',
  'RIESGO_CRITICO',
  'RIESGO_DESARROLLABLE',
  'FALTA_EVIDENCIA',
] as const

/**
 * Los que se enseñan, ya en su orden. Vacío si no hay ninguno de los cuatro.
 *
 * ⚠️ **Es una función y no un filtro dentro del componente, y esa es la
 * corrección.** El titular se pintaba mirando `hallazgos.length` y la lista
 * mirando los que sobreviven al filtro: quien tuviera SOLO hallazgos de los
 * tipos que no se enseñan —una `PREFERENCIA` y nada más— se llevaba un
 * «Hallazgos» con el vacío debajo. Hoy no hay ninguno así en la base, y por eso
 * no se vio; basta con que el agente devuelva una sola preferencia. Las dos
 * decisiones tienen que salir del mismo número.
 *
 * El orden es por tipo y no el que devolvió el modelo: cuatro fortalezas y dos
 * riesgos entremezclados obligan a leer la lista entera para saber si hay algo
 * grave; agrupados, el bloque rojo se ve sin leer. Dentro de cada tipo se
 * respeta el orden de llegada.
 */
const losQueSeEnsenan = (hallazgos: Hallazgo[]): Hallazgo[] =>
  TIPOS_QUE_SE_ENSENAN.flatMap((tipo) => hallazgos.filter((h) => h.tipo === tipo))

/**
 * Lo que la IA marcó del candidato, en lista.
 *
 * ⚠️ **Cada hallazgo se pinta con su FRASE, y eso es lo que aquí faltaba.** La
 * lista enseñaba la etiqueta —FORTALEZA, RIESGO CRITICO— y a su lado nada. El
 * motivo era un nombre de campo: la interfaz declaraba `texto` y el backend
 * manda `descripcion`, así que React recibía `undefined` y no dibujaba nada.
 * Una columna de rótulos sin una sola frase no dice cuál es el riesgo, que es
 * justo para lo que se abre la ficha.
 *
 * La evidencia va debajo y no al lado: es lo que permite comprobar el hallazgo,
 * pero se lee después de saber qué se afirma, no antes.
 *
 * ⚠️ **`sugerencia` llega y NO se pinta.** El agente propone qué hacer con cada
 * hallazgo —«preguntarle por un cierre de caja que haya firmado él»— y es un
 * texto útil, pero triplicaba el alto de la lista: siete hallazgos pasaban de
 * siete líneas a veintiuna, y esta ficha se lee mientras se decide. El dato
 * sigue viajando en la respuesta para el día que tenga su sitio.
 *
 * ⚠️ **Solo se pinta donde se pintaba: perfil integral y decisión.** Se probó a
 * enseñarlo también en la ficha de la prueba del puesto, para responder ahí a la
 * columna de Veredicto —que sale de la etapa 1 y no de la prueba—, y se quitó: en
 * esa pantalla los dos párrafos de arriba salen ENTEROS de la rúbrica de la
 * prueba, así que una segunda lista de fortalezas sacada del currículum no añade
 * contexto, invita a confundir las dos fuentes. Desde la spec
 * `veredicto-solo-en-el-perfil-integral` esa columna ya no existe en la prueba:
 * el Veredicto solo sale en «Perfil integral», y quien quiera saber si alguien
 * arrastra un riesgo del currículum lo mira allí, en su fila o en su ficha.
 */
function Hallazgos({ hallazgos }: { hallazgos: Hallazgo[] }) {
  if (hallazgos.length === 0) return null
  return (
    <ul className={estilos.hallazgos} role="list">
      {hallazgos.map((h, i) => (
        <li className={estilos.hallazgo} key={`${h.tipo}-${i}`}>
          <span className={`${estilos.etiqueta} ${tonoDe(h.tipo)}`}>{enPalabras(h.tipo)}</span>
          <span>
            {h.descripcion}
            {h.evidencia && (
              <span className={estilos.evidencia}>En qué se basa: {h.evidencia}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function VacantePanelDetalle() {
  const { id = '' } = useParams()
  const vacanteId = Number(id)
  const cache = useQueryClient()

  const vacante = useQuery({
    queryKey: ['panel-vacante', vacanteId],
    queryFn: () => verVacante(vacanteId),
    enabled: Number.isFinite(vacanteId),
  })
  /*
    ⚠️ Aqui arriba y no junto a `v`, que es donde se usa: abajo quedaria detras
    de los `return` de cargando y de fallo, y un hook que a veces no se llama
    rompe el arbol entero. Comparte cache con el de la seccion de configuracion
    —misma `queryKey`— asi que no cuesta una peticion mas.
  */
  const elBanco = useBancoDelNivel(vacante.data?.puestoId)
  // Si las preguntas propias ya estan publicadas (V66): el boton de publicar y el
  // cartel «Todo listo» miran la misma regla que el backend.
  const preguntasListas = usePreguntasListas(vacante.data)
  const pruebaLista = usePruebaLista(vacante.data)
  // Lo mismo para el otro instrumento: sin esto la puerta de publicar solo sabría mirar
  // la plantilla, y una vacante con cuestionario listo se quedaría sin poder publicarse.
  const cuestionarioPublicado = useCuestionarioPublicado(vacanteId)
  // La etapa elegida manda sobre la query: cambiar de pestana pide el ranking
  // con la nota de esa etapa, no reordena en el navegador una nota vieja.
  /*
    «Abrir ficha» desde el visor de informes llega con `?etapa=…&postulante=…`:
    la pestaña y la fila abierta salen de ahí. Sin query, Perfil Integral y nadie
    abierto, como siempre.
  */
  const [query] = useSearchParams()
  const etapaDeLaQuery = ETAPAS_PANEL.find((e) => e.codigo === query.get('etapa'))?.codigo
  const postulanteDeLaQuery = Number(query.get('postulante')) || null
  const [etapaElegida, setEtapa] = useState<EtapaPanel>(etapaDeLaQuery ?? 'PERFIL_INTEGRAL')
  /*
    Las pestañas son las etapas del recorrido de la vacante, en su orden (V95), y las
    flechas del teclado recorren solo esas. Una etapa que la vacante no tiene —un enlace con
    `?etapa=SIMULACION`, o la pestaña de otra vacante— abre la del Perfil Integral.
  */
  const pestanas = etapasDelRanking(vacante.data)
  const etapa: EtapaPanel = pestanas.some((e) => e.codigo === etapaElegida)
    ? etapaElegida
    : 'PERFIL_INTEGRAL'
  const recorrido = recorridoDe(vacante.data)
  /*
    La tabla trae a toda la tanda y se mira por uno de tres cortes. Sin ninguno,
    una vacante con treinta postulaciones repetía las treinta cinco veces y
    ninguna de las cinco listas era la mesa de decidir de su etapa.

    **Por defecto, «Pendiente»**: lo que espera una decisión tuya, que es la
    bandeja de trabajo. (Se llamaba «Por revisar»; cambió el rótulo, no qué
    filas trae: el corte es el mismo y la clave interna sigue siendo
    `por-revisar`.) «Le toca al candidato» es el otro trabajo —perseguir a
    quien no ha hecho lo suyo— y los dos no se solapan nunca: un estado espera
    a la empresa o al candidato.

    ⚠️ Vive aquí y no dentro de `<Ranking>` porque aquel lleva `key={etapa}`:
    dentro, cambiar de pestaña lo remontaría y volvería al corte por defecto
    justo después de que alguien pidiera otro.
  */
  const [vista, setVista] = useState<Vista>('por-revisar')
  /*
    Los filtros de la tabla, aquí y no dentro de `<Ranking>`, por lo mismo que
    el corte: aquel lleva `key={etapa}` y cambiar de pestaña los borraría. Se
    conservan entre etapas —quien filtra por fecha en el perfil quiere a la
    misma gente en la prueba— y se reinician al cambiar de vacante.

    ⚠️ **Van atados al id de la vacante, y no se borran con un efecto.** La ruta
    no remonta esta pantalla al pasar de una vacante a otra; un efecto que los
    limpiara dejaría pintar un instante la tabla nueva con los filtros de la
    vieja. Guardando de qué vacante son, los de otra simplemente no se leen.
  */
  const [filtrosDe, setFiltrosDe] = useState<{ vacanteId: number; filtros: Filtros }>(() => ({
    vacanteId,
    filtros: SIN_FILTROS,
  }))
  const filtros = filtrosDe.vacanteId === vacanteId ? filtrosDe.filtros : SIN_FILTROS
  const cambiarFiltros = (nuevos: Filtros) => setFiltrosDe({ vacanteId, filtros: nuevos })
  const ranking = useQuery({
    queryKey: ['panel-ranking', vacanteId, etapa],
    queryFn: () => verRanking(vacanteId, etapa),
    enabled: Number.isFinite(vacanteId),
  })
  /*
    «Abrir ficha» desde el visor tiene que abrir la ficha aunque la persona no
    esté en «Pendiente» (F-4): en cuanto llega la tanda de esa pestaña, el corte
    pasa al que la enseña. Se ajusta una sola vez y durante el pintado, no en un
    efecto: así la tabla ya se monta con la fila a la vista y la ficha abierta
    puede traerse a la pantalla. Después, el corte es de quien lo pulsa.
  */
  const [corteDeLaQuery, setCorteDeLaQuery] = useState<'pendiente' | 'puesto'>(
    postulanteDeLaQuery != null && etapaDeLaQuery ? 'pendiente' : 'puesto',
  )
  if (corteDeLaQuery === 'pendiente' && ranking.data && etapa === etapaDeLaQuery) {
    setCorteDeLaQuery('puesto')
    const suya = ranking.data.filas.find((f) => f.postulacionId === postulanteDeLaQuery)
    if (suya) setVista(corteDondeSeVe(suya, etapa))
  }

  const [fallo, setFallo] = useState<string | null>(null)

  const publicacion = useMutation({
    mutationFn: () => publicarVacante(vacanteId),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['panel-vacante', vacanteId] }),
    onError: (c) => setFallo(c instanceof Error ? c.message : 'No se pudo publicar.'),
  })
  const [motivoCierre, setMotivoCierre] = useState('')
  const [mostrarCierre, setMostrarCierre] = useState(false)
  const [mostrarAjustes, setMostrarAjustes] = useState(false)
  const botonAjustes = useRef<HTMLButtonElement>(null)
  const botonCierre = useRef<HTMLButtonElement>(null)
  /*
    Abierta sola en un borrador: ahí la vacante todavía se está montando y lo
    que hace falta es justo lo de dentro. Publicada, lo que hace falta es la
    tabla, y la tuerca se abre cuando alguien la pida.

    Va en un efecto y no en el valor inicial del estado porque en el primer
    render la vacante todavía no ha llegado: leerla ahí daría siempre `false`, y
    un borrador recién creado abriría con la configuración escondida — que es
    justo lo único que hay que hacer en él.
  */
  const estadoDeLaVacante = vacante.data?.estado
  useEffect(() => {
    if (estadoDeLaVacante === 'BORRADOR') setMostrarAjustes(true)
  }, [estadoDeLaVacante])
  const cancelarCierre = () => {
    setMostrarCierre(false)
    setMotivoCierre('')
    botonCierre.current?.focus()
  }
  const cierre = useMutation({
    mutationFn: () => cerrarVacante(vacanteId, motivoCierre.trim()),
    onSuccess: async () => {
      cancelarCierre()
      await cache.invalidateQueries({ queryKey: ['panel-vacante', vacanteId] })
    },
    onError: (c) => setFallo(c instanceof Error ? c.message : 'No se pudo cerrar.'),
  })

  /*
    Devolverla a la lista habitual desde su propio detalle.

    Se ofrece aquí y no solo en la vista de Archivadas porque es aquí donde se
    descubre que hace falta: alguien entra a consultar un proceso viejo y resulta
    que la convocatoria vuelve a hacer falta.
  */
  /*
    La misma guarda síncrona que la vista de Archivadas, y por lo mismo.

    `disabled={desarchivo.isPending}` llega un render tarde: las dos pulsaciones
    de un doble clic salen antes, y la segunda se encuentra la vacante ya
    desarchivada. El servidor contesta 409 con razón —«Esta vacante no está
    archivada»— y el panel lo pintaba en rojo encima de una operación que había
    ido bien. El ref se escribe en el mismo turno del evento.
  */
  const desarchivoEnVuelo = useRef(false)
  const desarchivo = useMutation({
    mutationFn: () => desarchivarVacante(vacanteId),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['panel-vacante', vacanteId] })
      await cache.invalidateQueries({ queryKey: ['panel-vacantes'] })
      await cache.invalidateQueries({ queryKey: ['panel-vacantes-archivadas'] })
      await cache.invalidateQueries({ queryKey: ['panel-vacantes-archivadas-conteo'] })
    },
    onError: (c) => setFallo(c instanceof Error ? c.message : 'No se pudo desarchivar.'),
    // Si falló, la vacante sigue archivada y el botón tiene que volver a servir.
    onSettled: () => {
      desarchivoEnVuelo.current = false
    },
  })

  if (vacante.isPending) return <p className={estilos.cargando}>Cargando la vacante…</p>
  if (vacante.isError) {
    return (
      <p className={`${estilos.avisoMalo}`} role="alert">
        {vacante.error instanceof Error ? vacante.error.message : 'No se pudo cargar.'}
      </p>
    )
  }

  const v = vacante.data
  /*
    Archivada = en lectura. Lo decide la fecha y no el estado: una archivada
    sigue CERRADA, y hay cerradas que no están archivadas.
  */
  const archivada = v.archivadaEn != null
  /*
    ⚠️ **Solo se afirma que falta cuando se SABE que falta.** Mientras las
    listas viajan, o si no se pudieron leer, el boton no se bloquea: quien
    decide es el backend, y deshabilitar «Publicar» por no haber podido mirar
    deja la vacante atascada por un permiso que no es el de publicar.
  */
  const faltaElBanco = !elBanco.buscando && !elBanco.noSePuedeSaber && !elBanco.banco
  // Con preguntas propias (V66) lo que falta no es el banco del nivel, es su versión
  // publicada. `null` = todavía no se sabe: no se afirma que falte.
  const propias = v.aplicaEvaluacion && v.origenPreguntas === 'VACANTE'

  /*
    Lo que el backend rechaza al publicar, dicho antes de pulsar en vez de
    fallar despues.

    ⚠️ **Ya NO es la plantilla de evaluacion, es el BANCO del nivel.** La guarda
    del backend cambio con la V44: la plantilla se resuelve sola y lo que de
    verdad falta cuando no hay examen posible es el banco. Dejar aqui la
    condicion vieja deshabilitaba «Publicar» para siempre —la vacante nace sin
    plantilla y ya no hay desplegable que la ponga— y mandaba a un bloque donde
    no queda nada que pulsar.
  */
  // ⚠️ Desde el ciclo 2 la etapa técnica se cumple de DOS formas y la vacante dice cuál
  // usa: la prueba del puesto de siempre, o el cuestionario CAZATALENTOS aprobado para
  // ella. Pedir siempre la plantilla dejaría «Publicar» apagado para siempre en una
  // vacante que eligió el cuestionario y lo tiene listo.
  const rindeElCuestionario = v.instrumentoEtapaTecnica === 'CUESTIONARIO_TECNICO'
  // Una vacante nueva (V67) rinde la prueba escrita en su editor: no elige plantilla y
  // lo que le falta es publicar esa prueba, que se hace en su página.
  const rindeLaSuya = rindeLaPruebaPropia(v)
  const leFalta = loQueFaltaParaPublicar({
    bancoDelNivel: v.aplicaEvaluacion && !propias && faltaElBanco,
    preguntasPropias: propias && preguntasListas === false,
    cuestionarioTecnico: rindeElCuestionario && cuestionarioPublicado === false,
    pruebaDelPuesto: !rindeElCuestionario && !rindeLaSuya && v.versionPlantillaPruebaId === null,
    pruebaTecnica: rindeLaSuya && pruebaLista === false,
    // Sin la prueba del puesto en su recorrido, publicar no la exige (V95, RF-73).
    conPrueba: tieneEtapa(v, ETAPA_PRUEBA),
  })

  return (
    <div className={estilos.pagina}>
      <Link className={estilos.volver} to={rutas.adminVacantes()}>
        ← Volver a las vacantes
      </Link>

      <header className={estilos.cabecera}>
        <div className={estilos.identidadVacante}>
          <h1>{v.titulo}</h1>
          <p className={estilos.datosVacante}>
            {v.estado === 'PUBLICADA' && v.publicadaEn
              ? `Publicada el ${formatearFechaCorta(v.publicadaEn)}`
              : v.estado === 'BORRADOR'
                ? 'En borrador: todavía no aparece en el portal'
                : `Cerrada${v.cerradaEn ? ` el ${formatearFechaCorta(v.cerradaEn)}` : ''}`}
            {/*
              Se dice DESPUÉS del estado y no en lugar de él: archivar no es una
              forma de terminar, y perder cómo terminó la convocatoria sería
              perder el dato en la pantalla donde se va a consultar.
            */}
            {archivada && ` · Archivada el ${formatearFechaCorta(v.archivadaEn!)}`}
            {/*
              La fecha límite, con su hora de Lima (V78): ese día a las 23:59 se cierra
              sola y vence el Perfil Integral de quien no lo terminó. Cerrada, ya no rige.
            */}
            {v.estado !== 'CERRADA' && v.tipoCierre === 'FECHA' && v.cierraEn &&
              ` · se cierra el ${fechaCortaDeLima(v.cierraEn)}`}
            {' · '}
            {!v.aplicaEvaluacion
              ? 'sin evaluación'
              : v.origenPreguntas === 'VACANTE'
                ? 'con preguntas propias'
                : 'con evaluación del banco'}
          </p>
        </div>

        {/*
          Archivada: solo lectura, y se dice con palabras en vez de dejar la
          pantalla sin botones y que cada uno adivine por qué. La vuelta está
          justo al lado, porque es lo único que se puede hacer desde aquí.
        */}
        {archivada && (
          <div className={estilos.cierre}>
            <p className={estilos.pista}>
              Esta vacante está archivada: se consulta, no se cambia.
            </p>
            {v.puedeDesarchivar && (
              <button
                className={estilos.accionSecundaria}
                type="button"
                disabled={desarchivo.isPending}
                onClick={() => {
                  // Síncrono, antes de cualquier render: ver `desarchivoEnVuelo`.
                  if (desarchivoEnVuelo.current) return
                  desarchivoEnVuelo.current = true
                  desarchivo.mutate()
                }}
              >
                {desarchivo.isPending ? 'Desarchivando…' : 'Desarchivar'}
              </button>
            )}
          </div>
        )}

        {!archivada && v.estado === 'BORRADOR' && (
          <div className={estilos.cierre}>
            <button
              className={estilos.publicar}
              type="button"
              onClick={() => publicacion.mutate()}
              disabled={publicacion.isPending || leFalta.hayAlgo}
            >
              {publicacion.isPending ? 'Publicando…' : 'Publicar en el portal'}
            </button>
            {leFalta.hayAlgo && (
              <span className={estilos.pista}>
                Antes hay que{' '}
                {leFalta.aquiAbajo !== null && <>{leFalta.aquiAbajo}, aquí abajo</>}
                {leFalta.preguntasPropias && (
                  <>
                    {leFalta.aquiAbajo !== null ? ', y ' : ''}publicar sus preguntas propias, desde{' '}
                    <Link to={rutas.adminPreguntasPropias(v.id)}>Escribir las preguntas</Link>
                  </>
                )}
                {leFalta.pruebaTecnica && (
                  <>
                    {leFalta.aquiAbajo !== null || leFalta.preguntasPropias ? ', y ' : ''}publicar su
                    prueba técnica, desde <Link to={rutas.adminPruebaPropia(v.id)}>Armar la prueba</Link>
                  </>
                )}
                .
              </span>
            )}
          </div>
        )}
        {/*
          La tuerca: todo lo que se configura de esta vacante entra por aquí, y
          nada de eso compite ya con lo que se hace todos los días, que es mirar
          la tabla y decidir.
        */}
        {/*
          La tuerca no se pinta en una archivada, y no es por esconder: dentro
          NO hay nada que se pueda hacer —sueldo, instrumentos, requisitos y
          cierre son todos mutaciones que el backend rechaza— y una pantalla
          entera de controles que contestan 409 es una promesa rota repetida
          ocho veces.
        */}
        {!archivada && (
          <button
            ref={botonAjustes}
            className={estilos.tuerca}
            type="button"
            aria-expanded={mostrarAjustes}
            aria-controls="ajustes-vacante"
            title="Configuración de la vacante"
            onClick={() => setMostrarAjustes(!mostrarAjustes)}
          >
            <IconoFiltros tamano={18} />
            <span className={estilos.soloLectores}>Configuración de la vacante</span>
          </button>
        )}
      </header>

      {!archivada && v.estado === 'PUBLICADA' && mostrarCierre && (
        <form
          id="cerrar-vacante"
          className={estilos.formularioCierre}
          aria-labelledby="titulo-cerrar-vacante"
          onSubmit={(e) => {
            e.preventDefault()
            if (motivoCierre.trim() && !cierre.isPending) cierre.mutate()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !cierre.isPending) cancelarCierre()
          }}
        >
          <div>
            <h2 id="titulo-cerrar-vacante">Cerrar esta vacante</h2>
            <p className={estilos.datosVacante}>Revisa el motivo antes de confirmar el cierre de {v.titulo}.</p>
          </div>
          <label className={estilos.campoMotivo}>
            <span>Motivo del cierre</span>
            <input
              autoFocus
              className={estilos.entradaMotivo}
              type="text"
              placeholder="Motivo del cierre"
              required
              value={motivoCierre}
              disabled={cierre.isPending}
              onChange={(e) => setMotivoCierre(e.target.value)}
            />
          </label>
          <div className={estilos.accionesCierre}>
            <button className={estilos.cerrar} type="submit" disabled={cierre.isPending || !motivoCierre.trim()}>
              {cierre.isPending ? 'Cerrando…' : 'Confirmar cierre'}
            </button>
            <button className={estilos.accionSecundaria} type="button" disabled={cierre.isPending} onClick={cancelarCierre}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {fallo && (
        <p className={estilos.avisoMalo} role="alert">
          {fallo}
        </p>
      )}

      {/*
        ⚠️ **Se oculta, NUNCA se desmonta**, y esto no es una preferencia.
        Dentro hay tres borradores a medio escribir que solo viven en memoria: el
        requisito que se está redactando, los minutos de la etapa técnica —que se
        guardan con botón, no al teclear— y las fechas del cierre de la prueba.
        Un renderizado condicional los tiraría cada vez que se cierra la tuerca.
      */}
      <section
        id="ajustes-vacante"
        className={estilos.cuerpoConfiguracion}
        /*
          ⚠️ En una archivada se esconde ENTERA, y aquí sí se desmontaría con
          gusto: no hay ningún borrador dentro que proteger porque no hay nada
          que se pueda guardar. Se deja con `hidden` y no con un condicional por
          la misma razón de siempre —los tres borradores en memoria de una
          vacante viva— y porque así la sección vuelve intacta al desarchivarla.
        */
        hidden={archivada || !mostrarAjustes}
        aria-label="Configuración de la vacante"
      >
        {/*
          El sueldo va PRIMERO, antes de lo que responderá quien postule.

          Es lo unico de esta pantalla que le llega al candidato en el momento
          —un aviso en la campana de su portal—, y ademas decide si al postular
          se le va a exigir su pretension. Debajo de los desplegables de
          plantillas se encontraria buscandolo.
        */}
        <RemuneracionDeLaVacante vacante={v} />
        <ConfiguracionDeLaVacante vacante={v} />
        <Requisitos vacanteId={vacanteId} />
        {v.estado === 'PUBLICADA' && (
          <div className={estilos.cierreDeLaVacante}>
            {/* El mismo botón abre y cierra, y no se desmonta al abrir: cancelar
                con Escape le devuelve el foco, y un botón nuevo no sería él. */}
            <button
              ref={botonCierre}
              className={estilos.accionSecundaria}
              type="button"
              aria-expanded={mostrarCierre}
              aria-controls="cerrar-vacante"
              disabled={cierre.isPending}
              onClick={() => (mostrarCierre ? cancelarCierre() : setMostrarCierre(true))}
            >
              Cerrar vacante
            </button>
          </div>
        )}
      </section>

      {/*
        «Qué buscar en el CV» (V80) de una vacante cerrada o archivada: se ve en solo
        lectura, porque ya no se edita.
      */}
      {(archivada || v.estado === 'CERRADA') && (v.queBuscarEnElCv?.length ?? 0) > 0 && (
        <section className={estilos.seccion} aria-label="Qué buscar en el CV">
          <CasillaQueBuscar valor={(v.queBuscarEnElCv ?? []).join('\n')} soloLectura />
        </section>
      )}

      {/* ---------- El ranking ---------- */}
      <section className={estilos.seccion}>
        <h2 className={estilos.tituloSeccion}>Ranking</h2>

        {/* Una pestana por etapa: la tabla es la misma mesa de decidir, lo que
            cambia es de que etapa es la nota con la que se ordena. */}
        <div className={estilos.pestanas} role="tablist" aria-label="Etapa del ranking">
          {pestanas.map((e, indice) => (
            <button
              key={e.codigo}
              type="button"
              role="tab"
              id={`etapa-${vacanteId}-${e.codigo}`}
              aria-controls={`ranking-${vacanteId}`}
              tabIndex={etapa === e.codigo ? 0 : -1}
              onKeyDown={(evento) => {
                const siguiente = evento.key === 'ArrowRight' ? (indice + 1) % pestanas.length
                  : evento.key === 'ArrowLeft' ? (indice - 1 + pestanas.length) % pestanas.length
                  : evento.key === 'Home' ? 0
                  : evento.key === 'End' ? pestanas.length - 1 : null
                if (siguiente === null) return
                evento.preventDefault()
                const codigo = pestanas[siguiente]!.codigo
                setEtapa(codigo)
                document.getElementById(`etapa-${vacanteId}-${codigo}`)?.focus()
              }}
              aria-selected={etapa === e.codigo}
              className={etapa === e.codigo ? estilos.pestanaActiva : estilos.pestana}
              onClick={() => setEtapa(e.codigo)}
            >
              {e.nombre}
            </button>
          ))}
        </div>

        <div id={`ranking-${vacanteId}`} role="tabpanel" aria-labelledby={`etapa-${vacanteId}-${etapa}`} tabIndex={0}>
        {ranking.isPending && <p className={estilos.cargando}>Calculando el ranking…</p>}
        {ranking.isError && (
          <p className={estilos.avisoMalo} role="alert">
            {ranking.error instanceof Error
              ? ranking.error.message
              : 'No se pudo cargar.'}
          </p>
        )}
        {/*
          Solo en Perfil integral, y fuera de `<Ranking>`.

          Solo ahi porque es donde caen sus notas: las dos cribas puntuan el
          curriculum, y ofrecerlas mirando la tabla de la prueba invita a creer
          que califican esa. Y fuera del `<Ranking>` porque aquel lleva
          `key={etapa}`: dentro, cualquier refresco de la tabla lo remontaria y
          se llevaria por delante la espera de una pasada en vuelo.

          ⚠️ Cambiar de pestaña con una criba pedida SI la desmonta y se pierde
          el sondeo. La peticion sigue viva en el servidor —el bloque nunca dice
          lo contrario— pero nadie volvera a refrescar solo.
        */}
        {/*
          ⚠️ **Solo en la prueba, y encima de la tabla.** El equivalente del
          currículum —`CalificarLaTanda`— vive justo arriba y solo en Perfil
          integral: las dos nunca coinciden, así que el violeta de la pantalla
          es siempre uno.

          Recibe `ranking.data.filas` SIN filtrar: a quién alcanza no puede
          depender del corte que esté puesto en la tabla. Quien rindió y sigue
          sin nota no sale en «con nota de la prueba», que es el corte por
          defecto.
        */}
        {/* La otra tanda que escribe: tampoco se ofrece sobre una archivada. */}
        {/*
          ⚠️ **Ni sobre la prueba del editor (V67).** Este bloque pondera y califica la
          rúbrica de una PLANTILLA: con la prueba del editor la API de esa rúbrica
          devuelve vacío y el bloque acababa diciendo que la persona «no tiene rúbrica de
          prueba que calificar». Ahí las cerradas se puntúan al entregar, la IA califica
          sola y lo de una persona se califica en su ficha; lo pendiente lo dice la tabla.
        */}
        {etapa === 'PRUEBA_PUESTO' && !archivada && !rindeLaPruebaPropia(v) && ranking.data && (
          <LaTandaDeLaPrueba
            filas={ranking.data.filas}
            alTerminar={() => {
              cache.invalidateQueries({ queryKey: ['panel-ranking', vacanteId] })
              cache.invalidateQueries({ queryKey: ['panel-notas-prueba'] })
            }}
          />
        )}
        {ranking.data && ranking.data.filas.length > 0 && (
          <div className={estilos.verInformes}>
            <Link className={estilos.botonVerInformes} to={rutas.adminInformes(vacanteId)}>
              Ver informes
            </Link>
            <BotonInformeGeneral vacanteId={vacanteId} />
          </div>
        )}
        {ranking.data && (
          <Ranking
            key={etapa}
            vacanteId={vacanteId}
            etapa={etapa}
            abrirAlEntrar={etapa === etapaDeLaQuery ? postulanteDeLaQuery : null}
            pruebaPropia={rindeLaPruebaPropia(v)}
            recorrido={recorrido}
            filas={ranking.data.filas}
            cabeceraDelCv={ranking.data}
            vista={vista}
            archivada={archivada}
            cerrada={v.estado === 'CERRADA'}
            alCambiarVista={setVista}
            filtros={filtros}
            alCambiarFiltros={cambiarFiltros}
            alAvanzar={async () => {
              await cache.invalidateQueries({
                queryKey: ['panel-ranking', vacanteId],
              })
            }}
          />
        )}
        </div>
      </section>

    </div>
  )
}

// ---------- Las etapas del panel ----------

/**
 * Las cinco etapas que conoce el ranking del backend, en su orden.
 *
 * `prefijos` es como se sabe quien esta parado en cada una HOY: el codigo de
 * estado de una postulacion empieza por el nombre de su etapa. Los estados
 * finales (NO_CONTINUA, CERRADA...) no empiezan por ninguno, y es correcto:
 * quien termino ya no esta "en" ninguna etapa.
 */
/**
 * Solo un 404 significa «todavia no hay». Un 403 —el rol no alcanza— o un 500
 * disfrazados de «sin datos» mienten: se dice lo que el backend dijo.
 */
const leerFallo = (causa: unknown, sinDatos: string) =>
  causa instanceof ErrorApi && causa.estado === 404
    ? sinDatos
    : causa instanceof Error
      ? causa.message
      : sinDatos

const noHayNadaQueRefrescar = () => {}

// ---------- El ranking, con seleccion y avance ----------

/**
 * La flecha de orden, DIBUJADA. (El pliegue del botón «Filtros» se traza con la
 * misma pluma en `FiltrosDelRanking.tsx`.)
 *
 * Estaban puestos con glifos de la fuente —`▲▼↕` y `▾▴`—, y un glifo no es un
 * icono: cambia de tamaño, de peso y de línea base con la familia, y al lado
 * del ojo de `Campo` —24×24, trazo 1.6, cabos redondos— se leía como venido de
 * otro sistema. Se trazan con esa misma pluma para que sean el mismo objeto.
 *
 * ⚠️ **La flecha no lleva color.** El estado de orden se lee en la forma y en
 * `aria-sort`; el violeta de esta pantalla ya significa otra cosa.
 */
function Pluma({ children, clase }: { children: ReactNode; clase?: string }) {
  return (
    <svg
      className={clase}
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

function FlechaDeOrden({ como }: { como: 'ascending' | 'descending' | 'none' }) {
  return (
    <Pluma clase={estilos.flecha}>
      {como === 'ascending' ? (
        <path d="M12 19V5m0 0-5 5m5-5 5 5" />
      ) : como === 'descending' ? (
        <path d="M12 5v14m0 0 5-5m-5 5-5-5" />
      ) : (
        /* Sin ordenar: las dos direcciones a la vez y más tenue, para que se
           vea que la cabecera SE PUEDE pulsar sin fingir que ya está ordenada. */
        <path d="m8 10 4-4 4 4M8 14l4 4 4-4" opacity="0.5" />
      )}
    </Pluma>
  )
}

function Ranking({
  vacanteId,
  etapa,
  filas,
  cabeceraDelCv,
  vista,
  alCambiarVista,
  alAvanzar,
  archivada,
  filtros,
  alCambiarFiltros,
  pruebaPropia = false,
  cerrada = false,
  abrirAlEntrar = null,
  recorrido = RECORRIDO_DE_SIEMPRE,
}: {
  vacanteId: number
  etapa: EtapaPanel
  /**
   * Las etapas de la vacante, en orden (V95): desde el «por confirmar» de la última no se
   * avanza —se contrata o se descarta— y «Contratar» no avisa de etapas que faltan.
   */
  recorrido?: readonly string[]
  /** La ficha que se abre al llegar desde el visor de informes («Abrir ficha»). */
  abrirAlEntrar?: number | null
  /** Cerrada (no archivada): lo buscado se sigue viendo, pero no se vuelve a buscar (V80). */
  cerrada?: boolean
  /** La vacante rinde la prueba escrita en su editor (V67). */
  pruebaPropia?: boolean
  filas: FilaRanking[]
  /** Las cuatro cifras del backend, que son de la cola del currículum. */
  cabeceraDelCv: RankingVacante
  vista: Vista
  alCambiarVista: (v: Vista) => void
  alAvanzar: () => Promise<void>
  /**
   * Si la vacante está archivada: entonces la mesa se lee y no se opera.
   *
   * Viaja hasta aquí en vez de deducirse de las filas porque es de la VACANTE y
   * no de la tanda: el ranking sigue entero —es lo que archivar promete
   * conservar— y lo que desaparece son los botones que escriben.
   */
  archivada: boolean
  /** Viven en la vacante, por encima de las pestañas: ver `VacantePanelDetalle`. */
  filtros: Filtros
  alCambiarFiltros: (f: Filtros) => void
}) {
  const [marcados, setMarcados] = useState<Set<number>>(new Set())
  const [abierta, setAbierta] = useState<number | null>(abrirAlEntrar)
  /*
    Llegando desde el visor, se trae a la vista el COMIENZO de la ficha —su fila,
    con el nombre, y debajo la barra de informes—, una sola vez (F-6). Arriba y no
    al centro: la ficha abierta mide más que la pantalla, y centrarla dejaba la
    fila y la barra por encima. La fila ya se monta con su ficha desplegada debajo,
    y lo que la ficha carga después crece hacia abajo sin moverla. El hueco de la
    barra fija del panel lo pone `.filaQueSeAbre` en la hoja.
  */
  const filaAlEntrar = useRef<HTMLTableRowElement>(null)
  useEffect(() => {
    if (abrirAlEntrar != null) filaAlEntrar.current?.scrollIntoView?.({ block: 'start' })
  }, [abrirAlEntrar])
  /*
    El botón «Filtros», aquí y no en la barra: los dos «Borrar filtros» —el de
    la barra y el de la tabla vacía— desaparecen al pulsarlos, y el foco tiene
    que ir a algún sitio que no sea `<body>` (F-06). Va a «Filtros», como hace
    la «×» de una etiqueta: es el control de lo que se acaba de quitar.
  */
  const botonDeFiltros = useRef<HTMLButtonElement>(null)
  const borrarFiltros = () => {
    alCambiarFiltros(SIN_FILTROS)
    botonDeFiltros.current?.focus()
  }
  /*
    Sale de la tanda y no de la ficha: la mesa vive fuera de cualquier ficha
    abierta, y pedir una solo para saber un permiso sería una consulta de más
    por una casilla. Es el mismo dato y el mismo patrón que `puedeVerPretension`.
  */
  const puedeMoverEnLote = cabeceraDelCv.puedeMoverPostulacion
  /*
    Sin orden puesto manda el del backend —grupo de prioridad y, dentro, nota—,
    que es la opinión del producto sobre la tanda. Por eso el estado arranca en
    `null` en vez de en una columna cualquiera: nadie ha pedido todavía otra
    cosa.
  */
  const [orden, setOrden] = useState<Orden | null>(null)
  /*
    «Por lo buscado» (V80): solo si la vacante busca algo. Vive aquí, como el orden
    por columna, y por eso vuelve a «De siempre» al cambiar de pestaña —el
    `<Ranking>` se monta otra vez con `key={etapa}`—. Pulsar una cabecera lo apaga.
  */
  const buscaAlgo = (cabeceraDelCv.queBuscarEnElCv?.length ?? 0) > 0
  const [porLoBuscado, setPorLoBuscado] = useState(false)
  /*
    Las columnas de criterio arrancan apagadas. La tabla ya se sale de su
    envoltura con once columnas —ver el comentario de la celda del candidato— y
    los ocho criterios del currículum la llevarían a veinte. Quien viene a
    comparar criterio a criterio las enciende; quien viene a ver quién encabeza
    la tanda no paga ese scroll.
  */
  const [verCriterios, setVerCriterios] = useState(false)
  /*
    Las columnas que quien mira ha apagado, por su clave.

    Vive en memoria como el orden, el corte y los filtros: se pierde al recargar,
    y eso ya es la convención de esta pantalla. Guardarlo sería otra decisión
    —dónde, y si es por persona o por vacante— y no una que se toma de paso.
  */
  /*
    «Reseñas» (V63) es la única que arranca apagada: ver
    `COLUMNAS_APAGADAS_AL_ABRIR`. Sin el permiso de verlas la columna ni existe,
    y su clave aquí dentro no cuenta como oculta —ver `cuantasApagadas`—.
  */
  const [apagadas, setApagadas] = useState<ReadonlySet<string>>(
    () => new Set(COLUMNAS_APAGADAS_AL_ABRIR),
  )

  const laEtapa = laEtapaDe(etapa)
  /*
    ⚠️ **Los tres pasos, en este orden y con un nombre cada uno.** El corte de
    la botonera recorta la tanda, los filtros recortan ese corte, y el orden
    ordena lo que quedó. `visibles` es lo ÚLTIMO, y es lo único que se pinta y
    lo único que viaja al Excel: cualquier otro array daría una hoja distinta de
    la pantalla desde la que se pidió.
  */
  const delCorte = filtrar(filas, etapa, vista)
  // El filtro «Prueba» solo recorta en su pestaña (V89): por eso viaja la etapa.
  const filtradas = filtrarFino(delCorte, filtros, etapa)
  const visibles =
    buscaAlgo && porLoBuscado ? ordenarPorLoBuscado(filtradas) : ordenar(filtradas, orden)

  const cuantas = recuentos(filas, etapa)
  const cifras = cifrasDeLaEtapa(filas, etapa)
  /*
    ⚠️ **De las filas SIN filtrar, siempre.** Sobre las visibles, marcar una
    ciudad haría desaparecer las demás de la lista y no habría manera de añadir
    la segunda; y el aviso de «todavía no hay ciudades» se encendería en cuanto
    un filtro dejara la tabla vacía, diciendo una falsedad.
  */
  const ciudades = ciudadesDelRanking(filas)
  /*
    ⚠️ **Qué de lo nuevo trae de verdad esta tanda**, también de las filas sin
    filtrar. La ciudad puede faltar entera —solo se le pide a quien crea cuenta
    desde ahora— y la pretensión viaja bajo el permiso `ver_pretension`, que solo
    tiene DIRECCIÓN: para todo el rol TALENTO llega nula siempre. Una columna
    entera de guiones no informa, y la de pretensión además se lee al revés
    —«nadie pidió sueldo»—, así que la columna no se pinta y se dice por qué.

    El motivo NO se adivina mirando los nulos: `puedeVerPretension` viaja en la
    respuesta justamente para poder decir cuál de los dos es.
  */
  const trae = queTraeLaTanda(
    filas,
    cabeceraDelCv.puedeVerPretension,
    // El tercer motivo por el que la columna puede venir vacía, y el único que
    // se arregla desde el panel: esta vacante no publica lo que paga, así que a
    // nadie se le exigió decir lo suyo. Ver `porQueNoHayPretension`.
    cabeceraDelCv.vacanteMuestraSueldo !== false,
    // Las reseñas de empresas (V63): el permiso con alcance sobre ESTA vacante.
    // Sin él la columna no se ofrece, y el dato ni viaja en las filas.
    cabeceraDelCv.puedeVerResenas === true,
  )
  /*
    Adecuacion y potencial son dimensiones del retrato que sale del curriculum,
    no de la prueba ni de la simulacion. Enseñarlas en las cinco pestañas hacia
    que la mesa de la prueba mostrara dos numeros del CV junto a uno de la
    prueba, y los tres con la misma pinta: la lista parecia hablar del CV
    estando en otra etapa. Donde significan algo se quedan; donde no, se van.
  */
  const delCurriculum = esDelCurriculum(etapa)
  /*
    ⚠️ **El `colSpan` se DERIVA de la lista de columnas.** Estaba escrito a mano
    —«8 : 6» sobre nueve y siete columnas reales— y con Ciudad y Pretensión
    serían once y nueve: la fila de detalle y la celda del «no hay» medían menos
    que la tabla y el bloque de dentro salía estrecho. Contando la lista, añadir
    una columna no puede volver a descuadrarlo.
  */
  /*
    ⚠️ **Los criterios salen de las filas SIN filtrar, y por el mismo motivo que
    las ciudades.** Sobre las visibles, un filtro que dejara fuera a la única
    persona con un criterio puntuado borraría esa columna de la tabla, y la
    cabecera cambiaría de forma al escribir en el buscador.
  */
  const criterios = criteriosQueSePintan(etapa, filas, verCriterios)
  const todasLasColumnas = columnasDelRanking(etapa, trae, criterios)
  const columnasDeLaTabla = columnasVisibles(todasLasColumnas, apagadas)
  const columnas = columnasDeLaTabla.length
  /*
    Las apagadas que ESTA tabla tiene, no las que el conjunto recuerda: ver
    `cuantasApagadas`. Tampoco cuenta «Reseñas» a quien no puede verlas: su clave
    arranca en el conjunto, pero la columna no existe y no sale en su menú.
  */
  const columnasOcultas = cuantasApagadas(todasLasColumnas, apagadas)
  /*
    ⚠️ **La única fuente de «¿se pinta esta celda?».** La cabecera sale de
    `columnasDeLaTabla` y el cuerpo va escrito a mano: con dos condiciones por
    columna —que la tanda traiga el dato y que nadie la haya apagado—, repetirlas
    a mano en cada celda es como se desalinea una fila de su cabecera.
  */
  const clavesVisibles = new Set(columnasDeLaTabla.map((c) => c.clave))
  const ve = (clave: string) => clavesVisibles.has(clave)
  // Solo cuentan las marcas que se VEN: si el filtro oculta una fila marcada,
  // el boton no puede seguir diciendo que avanzara a esa persona.
  const marcadosVisibles = visibles.filter((f) => marcados.has(f.postulacionId))
  const idsVisibles = visibles.map((f) => f.postulacionId)
  /*
    La casilla de la cabecera habla SOLO de lo que se ve: marca las visibles y
    ninguna oculta. Ver `alternarMarcarTodo`, que es donde vive esa regla.
  */
  const comoEstaTodo = estadoDeMarcarTodo(marcados, idsVisibles)
  /*
    Las marcas que un filtro esconde: se conservan —quitando el filtro vuelven—
    pero no cuentan en los botones, y la barra lo dice.
  */
  const fueraDeVista = marcasFueraDeVista(
    marcados,
    filas.map((f) => f.postulacionId),
    idsVisibles,
  )
  const [motivo, setMotivo] = useState('')
  const [resultado, setResultado] = useState<string | null>(null)
  const [resultadoConFallos, setResultadoConFallos] = useState(false)
  const [avanzando, setAvanzando] = useState(false)
  const [actualizando, setActualizando] = useState(false)
  const [descargando, setDescargando] = useState(false)
  const [falloDescarga, setFalloDescarga] = useState<string | null>(null)

  /**
   * El Excel de lo que se está viendo.
   *
   * ⚠️ **No vale un `<a href>`.** El token del panel va como `Bearer` en una
   * cabecera y un enlace no puede ponerla: la descarga sale de una petición
   * normal y el archivo se abre con `createObjectURL`, igual que la de datos del
   * portal del candidato.
   *
   * ⚠️ **Los ids viajan en el orden de `visibles`**, que es el de la pantalla, y
   * el backend escribe las filas en ESE orden. Mandar cualquier otro array —las
   * filas sin filtrar, o las del corte sin ordenar— daría una hoja que no se
   * parece a la tabla desde la que se pidió.
   */
  async function descargarExcel() {
    setDescargando(true)
    setFalloDescarga(null)
    try {
      const archivo = await descargarExcelDelRanking(vacanteId, {
        etapa,
        postulacionIds: visibles.map((f) => f.postulacionId),
        /*
          La frase que la hoja escribe en su pie: de qué corte salió, con qué
          filtros y en qué orden. Ya NO lleva `trae`: desde el formato resumido
          del cliente, el Excel no tiene columnas de Ciudad ni de Pretensión, y
          explicar por qué salió vacía una columna que no está desorienta más
          que callar. La tabla, que sí las tiene, las sigue explicando.
        */
        filtroDescrito: describirFiltro(
          etapa,
          vista,
          filtros,
          orden,
          ciudades,
          new Date(ahora()).getFullYear(),
          buscaAlgo && porLoBuscado,
        ),
      })
      const url = URL.createObjectURL(archivo.contenido)
      const enlace = document.createElement('a')
      enlace.href = url
      // El nombre lo pone el servidor en `Content-Disposition`; el de reserva es
      // por si esa cabecera no llega, para no guardar un archivo sin nombre.
      enlace.download = archivo.nombre ?? `ranking-${etapa.toLowerCase()}.xlsx`
      enlace.click()
      URL.revokeObjectURL(url)
    } catch (causa) {
      /*
        El mensaje del servidor tal cual: es él quien sabe por qué no se pudo
        —una etapa que no exporta, un permiso que falta—, y traducirlo a «no se
        pudo descargar» borraría justo lo que hay que arreglar.
      */
      setFalloDescarga(
        causa instanceof Error ? causa.message : 'No pudimos preparar la descarga.',
      )
    } finally {
      setDescargando(false)
    }
  }

  const alternar = (id: number) =>
    setMarcados((antes) => {
      const nuevos = new Set(antes)
      if (nuevos.has(id)) nuevos.delete(id)
      else nuevos.add(id)
      return nuevos
    })

  /*
    Volver a pedir la tanda después de actuar, diciéndolo: sin esto la barra se
    quedaba con el resultado mientras la tabla de debajo seguía enseñando a la
    gente en su sitio viejo, sin nada que dijera que iba a cambiar.
  */
  async function refrescar() {
    setActualizando(true)
    try {
      await alAvanzar()
    } finally {
      setActualizando(false)
    }
  }

  async function avanzarMarcados() {
    setAvanzando(true)
    setResultado(null)
    setResultadoConFallos(false)
    const avanzaron: string[] = []
    const fallaron: string[] = []
    // Uno a uno, no en paralelo: si el backend rechaza a alguien, el mensaje
    // dice a quien, y los demas no se pierden por ello.
    for (const fila of marcadosVisibles) {
      /*
        V89: quien no completó la prueba no se avanza —no tiene nada que
        calificar—. El backend también lo impide; aquí no se llega a pedirlo y la
        barra dice por qué con las palabras de la tabla. A los demás sí.
      */
      if (noLaCompleto(fila, etapa)) {
        fallaron.push(`${fila.candidato} (no completó la prueba)`)
        continue
      }
      // Desde el «por confirmar» de la última etapa no hay a dónde avanzar (V95).
      if (sinEtapaSiguiente(recorrido, fila.estado)) {
        fallaron.push(`${fila.candidato} (ya está en la última etapa: contrátala o descártala desde su ficha)`)
        continue
      }
      try {
        await confirmarAvance(fila.postulacionId, motivo.trim())
        avanzaron.push(fila.candidato)
      } catch (causa) {
        fallaron.push(
          `${fila.candidato} (${causa instanceof Error ? causa.message : 'falló'})`,
        )
      }
    }
    setAvanzando(false)
    setMarcados(new Set())
    setMotivo('')
    setResultadoConFallos(fallaron.length > 0)
    setResultado(
      [
        avanzaron.length > 0 ? `Avanzaron: ${avanzaron.join(', ')}.` : null,
        fallaron.length > 0 ? `No avanzaron: ${fallaron.join('; ')}.` : null,
      ]
        .filter(Boolean)
        .join(' '),
    )
    await refrescar()
  }

  const resumen = resumenDeLaTanda(filas, etapa)

  return (
    <>
      {/*
        Las cinco cifras de la tanda, de un vistazo y antes de la tabla.

        ⚠️ **Las cinco se derivan de `filas`, ninguna del backend.** Los
        contadores de la respuesta —calificados, en curso, fallidos— son de la
        cola que califica el CURRÍCULUM y salen idénticos en las cinco pestañas;
        un «2 aún calificando» sacado de ahí hablaría del CV estando en la
        prueba. Ver `resumenDeLaTanda`.

        ⚠️ **El corte del cuarto se dice en el rótulo.** Es 70 escrito a mano
        porque la nota mínima que la vacante sí declara no viaja por la API.
        «Con 70 o más» es comprobable; «llegan al mínimo» sería una afirmación
        sobre un mínimo que esta pantalla no ha leído.
      */}
      <div className={estilos.cifrasDeLaTanda}>
        {/*
          El rótulo NO repite el de la línea de abajo, que dice «N de M con nota
          de la prueba». Dos frases idénticas a dos alturas se leen como dos
          datos distintos que no cuadran. Aquí va lo que el recuadro cuenta —los
          que ya tienen nota— y el desglose se queda donde estaba.
        */}
        <div className={estilos.cifraTanda}>
          <b>{resumen.conNota}</b>
          <span>de {filas.length} ya calificados</span>
        </div>
        {/*
          «de la tanda» no sobra: la tabla de abajo puede estar filtrada a Lima y
          estas dos siguen siendo de todos. Es la misma convención que ya sigue
          la línea de recuentos —se cuenta de las filas sin filtrar—, pero una
          mediana es justo la cifra que alguien esperaría ver recalcularse al
          filtrar, así que aquí se dice de qué conjunto sale.
        */}
        <div className={estilos.cifraTanda}>
          <b>{resumen.mediana ?? '—'}</b>
          <span>nota mediana de la tanda /100</span>
        </div>
        <div className={estilos.cifraTanda}>
          <b>{resumen.media ?? '—'}</b>
          <span>nota media de la tanda /100</span>
        </div>
        <div className={estilos.cifraTanda}>
          <b>{resumen.lleganAlCorte}</b>
          <span>con {CORTE_DE_LA_TANDA} o más</span>
        </div>
        {/*
          El rótulo no repite el de la línea de abajo —«N ya la hicieron y siguen
          sin nota»— por lo mismo que el primero: dos frases iguales a dos
          alturas se leen como dos datos que no cuadran. Aquí va a quién señala,
          que es de quien el equipo tiene trabajo pendiente.
        */}
        <div className={estilos.cifraTanda}>
          <b>{resumen.calificando}</b>
          <span>esperan nota del equipo</span>
        </div>
      </div>

      <div className={estilos.filaResumen}>
        <div className={estilos.recuentos}>
          {/*
            ⚠️ **Las cifras de la etapa, contadas de las filas.** Las cuatro del
            backend —calificados, en curso, fallidos— salen de la cola que
            califica el CURRÍCULUM y son idénticas en las cinco pestañas: en la
            de la prueba decían «76 calificados» encima de setenta y ocho
            guiones. Aquí se cuenta lo de esta etapa, y lo del currículum baja
            a su propia línea con su nombre puesto.
          */}
          <p className={estilos.resumenTanda}>
            {cifras.conNota} de {filas.length} con {laEtapa.nota.toLowerCase()}
            {cifras.sinNota > 0 && (
              <span className={estilos.detalleTanda}>
                {' · '}
                {[
                  cifras.hechasSinNota > 0
                    ? `${cifras.hechasSinNota} ya la hicieron y siguen sin nota`
                    : null,
                  cifras.sinHacerla > 0
                    ? `${cifras.sinHacerla} sin hacerla todavía`
                    : null,
                  cifras.enOtraEtapa > 0 ? `${cifras.enOtraEtapa} en otra etapa` : null,
                  // V89: quienes no completaron la prueba, que solo salen en «Toda la tanda».
                  cifras.noLaCompletaron > 0
                    ? `${cifras.noLaCompletaron} no la ${cifras.noLaCompletaron === 1 ? 'completó' : 'completaron'}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}
          </p>
          {/*
            La línea del currículum, con su nombre delante. Fuera del perfil
            dice además que no habla de esta etapa: es la frase que faltaba
            cuando «65 calificados» se leía sobre una columna de guiones.
          */}
          <p className={estilos.cuantasSeVen}>
            {delCurriculum ? 'La criba con IA' : 'La criba del currículum con IA'} va por{' '}
            {cabeceraDelCv.calificados} de {cabeceraDelCv.total} calificados
            {cabeceraDelCv.enCurso > 0 && `, ${cabeceraDelCv.enCurso} en curso`}
            {cabeceraDelCv.fallidos > 0 && `, ${cabeceraDelCv.fallidos} fallidos`}
            {delCurriculum ? '.' : ' — eso es del currículum, no de esta etapa.'}
          </p>
        </div>

        {/*
          Tres cortes del mismo listado, no tres peticiones.

          ⚠️ **Los dos primeros son las dos mitades de «de quién es la
          pelota»**, y no se solapan: o espera tu decisión, o espera a que el
          candidato haga algo. El primero abre la pantalla porque es la bandeja
          de trabajo.

          Sumados no dan la tanda: a quien está calificando la IA no le toca
          nadie, y sale solo en el tercero. Por eso los dos vacíos mandan ahí.

          Cada posición lleva su cifra: sin ellas hay que pulsar las tres para
          saber si alguna tiene algo dentro.
        */}
        {/* El rótulo sale de `rotuloDeVista`: el mismo que viaja dentro del
            Excel, para que la hoja no diga que salió de un corte con otro
            nombre que el que se pulsó. */}
        <div className={estilos.vistas} role="group" aria-label="Qué filas se ven">
          {(['por-revisar', 'le-toca', 'toda'] as const).map((cual) => (
            <button
              key={cual}
              className={vista === cual ? estilos.vistaActiva : estilos.vista}
              type="button"
              aria-pressed={vista === cual}
              onClick={() => alCambiarVista(cual)}
            >
              {rotuloDeVista(cual)}
              <span className={estilos.cuantasEnLaVista}>{cuantas[cual]}</span>
            </button>
          ))}
        </div>
      </div>

      {/*
        El interruptor de los criterios, solo donde los criterios hablan de esta
        etapa: ver `criteriosQueSePintan`.

        ⚠️ **En la prueba del puesto las columnas son las de SU rúbrica**, no las
        ocho del currículum: caja, divisas, sedes… Y por eso la condición de
        salir no es la etapa sino que la tanda TRAIGA criterios. Una vacante que
        rinde el cuestionario técnico no tiene rúbrica —se califica pregunta a
        pregunta— y entonces el interruptor no sale, en vez de encenderse y no
        añadir nada.

        Va apagado por defecto —la tabla ya se sale de su envoltura con once
        columnas— y dice cuántas columnas va a añadir, para que encenderlo no
        sorprenda.
      */}

      {/*
        «Qué buscar en el CV» (V80): los recuentos de la tanda y el orden. Sin líneas
        en la vacante no sale.
      */}
      {buscaAlgo && (
        <EstadoDeLoBuscado
          filas={filas}
          porLoBuscado={porLoBuscado}
          alCambiarOrden={(cual) => {
            setPorLoBuscado(cual)
            setOrden(null)
          }}
        />
      )}

      <BarraDeFiltros
        columnas={
        <details className={estilos.selectorColumnas}>
          <summary>
            Columnas
            {columnasOcultas > 0 && (
              <span className={estilos.cuantasApagadas}>
                {columnasOcultas} {columnasOcultas === 1 ? 'oculta' : 'ocultas'}
              </span>
            )}
          </summary>
          <div className={estilos.listaColumnas}>
        {criteriosQueSePintan(etapa, filas, true).length > 0 && (
          <p className={estilos.interruptorCriterios}>
            <label>
              <input
                type="checkbox"
                checked={verCriterios}
                onChange={(e) => setVerCriterios(e.target.checked)}
              />
              Ver los criterios en la tabla
            </label>
            <span>
              {criteriosQueSePintan(etapa, filas, true).length} columnas más, una por
              criterio, con el fondo teñido según lo que cubre cada nota.
            </span>
          </p>
        )}
            {todasLasColumnas
              .filter((c) => c.ocultable)
              .map((c) => (
                <label key={c.clave}>
                  <input
                    type="checkbox"
                    checked={!apagadas.has(c.clave)}
                    onChange={() =>
                      setApagadas((antes) => {
                        const ahora = new Set(antes)
                        if (ahora.has(c.clave)) ahora.delete(c.clave)
                        else ahora.add(c.clave)
                        return ahora
                      })
                    }
                  />
                  {/*
                    La inicial no dice nada suelta: aquí va el nombre entero.
                    Solo el nombre: la `ayuda` de una columna —el párrafo del
                    ponderado— se queda en su cabecera, o la casilla ocupa seis
                    líneas.
                  */}
                  {c.completo ?? c.titulo}
                </label>
              ))}
            {columnasOcultas > 0 && (
              <button
                className={estilos.verTodasLasColumnas}
                type="button"
                onClick={() => setApagadas(new Set())}
              >
                Ver todas
              </button>
            )}
          </div>
        </details>
        }
        etapa={etapa}
        filtros={filtros}
        alCambiar={alCambiarFiltros}
        alBorrar={borrarFiltros}
        botonDeFiltros={botonDeFiltros}
        ciudades={ciudades}
        trae={trae}
        // De la tanda SIN filtrar, como las ciudades: ver `cuantasPorCalificacion`.
        calificaciones={cuantasPorCalificacion(filas)}
        // Las de la prueba, en el corte (V89): «cuántas hay en el corte».
        pruebas={cuantasPorPrueba(delCorte)}
        cuantasSeVen={visibles.length}
        cuantasHabia={delCorte.length}
        puedeDescargar={seExportaAExcel(etapa)}
        descargando={descargando}
        alDescargar={() => void descargarExcel()}
        calificar={
          /*
            Solo en Perfil integral: lo que califica es el curriculum, y en las
            otras cuatro pestañas ese boton hablaria de otra etapa.

            Hasta la V53 esto era una seccion entera encima de la tabla, con
            titulo y un parrafo de tres lineas. Aqui ocupa una casilla al lado
            de «Descargar Excel» y no baja la tabla ni una fila.
          */
          /*
            ⚠️ Y NUNCA en una archivada. Encolar una pasada sobre una vacante
            que la cabecera declara de solo lectura no movía a nadie —en una
            archivada no queda nadie en carrera— pero dejaba una fila de
            auditoría sobre ella. El backend lo rechaza con 409 desde
            `calificarTanda`; esto evita ofrecer el botón que se lo comería.
          */
          etapa === 'PERFIL_INTEGRAL' && !archivada ? (
            <CalificarLaTanda
              vacanteId={vacanteId}
              total={filas.length}
              alTerminar={() => void alAvanzar()}
            />
          ) : null
        }
      />
      {falloDescarga && (
        <p className={estilos.avisoMalo} role="alert">
          {falloDescarga}
        </p>
      )}

      <div className={tabla.envoltura}>
        <table className={tabla.tabla}>
          {/*
            La cabecera se pinta de `columnasDeLaTabla`, que es la MISMA lista de
            la que sale el `colSpan`. El cuerpo va escrito a mano justo debajo y
            en este orden exacto: al añadir una columna hay que tocar los dos
            sitios, pero la cabecera y el ancho de la fila de detalle ya no
            pueden discrepar entre sí, que era el fallo.

            La nota se llama por su etapa y no «Nota de etapa» a secas: cinco
            pestañas con la misma cabecera obligan a recordar en cuál estás para
            saber qué número estás leyendo.

            ⚠️ Adecuación y Potencial salen del `PerfilTalento`, que se arma UNA
            vez con el currículum y no se recalcula por etapa; y son solo dos de
            las cuatro porque con las otras la tabla medía 1314 px dentro de una
            envoltura de 1038 y la columna de Estado quedaba fuera del scroll.

            ⚠️ Riesgos y Alertas son dos columnas y no una suma: un riesgo
            crítico lo escribió el agente sobre el perfil y una alerta la levantó
            el proceso. Sumarlas daba un «3» que no se podía ir a mirar.
          */}
          <thead>
            <tr>
              {columnasDeLaTabla.map((columna) => {
                if (columna.clave === 'avance') {
                  /*
                    Marcar todo lo que SE VE, y nada más: con un filtro puesto,
                    marcar también lo oculto es mandar una carta de rechazo a
                    quien no se quería. Tres estados —vacía, marcada e
                    intermedia— y apagada si no se ve nadie.

                    `indeterminate` no existe como atributo de HTML: solo como
                    propiedad, y por eso va en el `ref`.
                  */
                  return (
                    <th key={columna.clave}>
                      <input
                        type="checkbox"
                        className={estilos.marcarTodo}
                        aria-label="Marcar todas las que se ven"
                        title="Marcar todas las que se ven"
                        checked={comoEstaTodo === 'todas'}
                        ref={(casilla) => {
                          if (casilla) casilla.indeterminate = comoEstaTodo === 'algunas'
                        }}
                        disabled={visibles.length === 0}
                        onChange={() => setMarcados((antes) => alternarMarcarTodo(antes, idsVisibles))}
                      />
                    </th>
                  )
                }
                /*
                  Toda columna de cifra se estrecha: dentro caben tres digitos y
                  el ancho lo decidia el rotulo. Con ocho criterios al lado, esos
                  sobrantes son los que sacaban la tabla de la pantalla.
                */
                const clase = columna.cifra
                  ? `${tabla.cifra} ${estilos.columnaCifra}`
                  : columna.estrecha
                    ? estilos.columnaCifra
                    : undefined
                /*
                  El peso va bajo el nombre del criterio, en pequeño, como en el
                  informe del que sale esta pantalla. No es decoración: un 90 en
                  un criterio que pesa 25 y un 90 en uno que pesa 5 se leen igual
                  y no valen lo mismo.
                */
                if (columna.peso != null) {
                  return (
                    <th
                      key={columna.clave}
                      className={`${clase} ${estilos.cabeceraCriterio}`}
                      /*
                        El nombre entero **y su peso** al pasar el cursor. La
                        leyenda de debajo lo dice también y sin cursor: una letra
                        sola no se puede dejar SOLO detrás de un hover.

                        El peso va aquí y no bajo la letra porque es lo que se
                        consulta al entender una nota, no al barrer la columna:
                        en la cabecera estiraba la columna a 87 px.
                      */
                      title={
                        columna.peso === 0
                          ? `${columna.completo} · no pondera: no mueve la nota final`
                          : `${columna.completo} · peso ${columna.peso}`
                      }
                    >
                      {/*
                        El nombre va en un bloque de ancho fijo, y no suelto en
                        la celda: una tabla de ancho automático ignora el
                        `max-width` de un `<th>`, así que el nombre salía en una
                        línea, se desbordaba de su columna y se pisaba con el de
                        al lado. El bloque sí manda: la columna no puede ser más
                        estrecha que su contenido.
                      */}
                      {/*
                        Solo la letra. El peso baja a la leyenda: aqui decidia el
                        ancho de la columna —«no pondera» la estiraba a 87 px—
                        para un dato que se consulta al entender la nota, no al
                        barrer una columna.
                      */}
                      <b>{columna.titulo}</b>
                    </th>
                  )
                }
                if (!columna.ordenable) {
                  return (
                    <th
                      key={columna.clave}
                      className={clase}
                      title={columna.ayuda ?? columna.completo}
                    >
                      {columna.titulo}
                    </th>
                  )
                }
                const cual = columna.ordenable
                const como = comoSeOrdena(orden, cual)
                return (
                  /*
                    `aria-sort` va en el `<th>` y no en el botón: es la celda la
                    que está ordenada. El botón se queda con el nombre de la
                    columna como nombre accesible, que es el patrón de una tabla
                    ordenable, y la flecha es decorativa —lo que un lector
                    anuncia es el `aria-sort`—.
                  */
                  <th
                    key={columna.clave}
                    className={[
                      clase,
                      estilos.cabeceraOrdenable,
                      columna.cifra ? estilos.cabeceraCifra : null,
                      // La cabecera se clava con su columna, o al rodar se
                      // quedaría atrás mientras las celdas de debajo no.
                      columna.clave === 'candidato' && criterios.length > 0
                        ? estilos.celdaCandidato
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-sort={como}
                    title={columna.ayuda}
                  >
                    <button
                      type="button"
                      className={estilos.ordenarPor}
                      onClick={() => {
                        // Una cabecera manda sobre «Por lo buscado» (V80): el control vuelve a «De siempre».
                        setPorLoBuscado(false)
                        setOrden((antes) => alternarOrden(antes, cual))
                      }}
                      title={`Ordenar por ${columna.completo ?? columna.titulo}`}
                    >
                      {/*
                        ⚠️ **La ayuda va en el rótulo, no solo en el `<th>`.** El
                        botón llena la celda entera, y el título emergente es el
                        del elemento más interior que lo tenga: con la ayuda solo
                        en la celda saldría siempre «Ordenar por …» y nunca la
                        explicación. Sobre la palabra se lee la ayuda; sobre la
                        flecha y el relleno, a qué ordena el botón.
                      */}
                      {columna.ayuda ? (
                        <span title={columna.ayuda}>{columna.titulo}</span>
                      ) : (
                        columna.titulo
                      )}
                      <FlechaDeOrden como={como} />
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visibles.map((fila) => (
              <Fragment key={fila.postulacionId}>
                <tr
                  ref={fila.postulacionId === abrirAlEntrar ? filaAlEntrar : undefined}
                  className={
                    fila.postulacionId === abrirAlEntrar
                      ? `${tabla.pulsable} ${estilos.filaQueSeAbre}`
                      : tabla.pulsable
                  }
                  onClick={() =>
                    setAbierta(abierta === fila.postulacionId ? null : fila.postulacionId)
                  }
                >
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Avanza ${fila.candidato}`}
                      checked={marcados.has(fila.postulacionId)}
                      onChange={() => alternar(fila.postulacionId)}
                    />
                  </td>
                  {ve('puesto') && (
                    <td className={`${tabla.cifra} ${estilos.columnaCifra}`}>{fila.puesto}</td>
                  )}
                  {/* Clavada a la izquierda solo cuando hay algo que rodar. */}
                  <td className={criterios.length > 0 ? estilos.celdaCandidato : undefined}>
                    <button
                      type="button"
                      className={estilos.abrirCandidato}
                      aria-expanded={abierta === fila.postulacionId}
                      aria-controls={abierta === fila.postulacionId ? `ficha-${fila.postulacionId}` : undefined}
                      onClick={(e) => {
                        e.stopPropagation()
                        setAbierta(abierta === fila.postulacionId ? null : fila.postulacionId)
                      }}
                    >
                      {fila.candidato}
                    </button>
                    <span className={estilos.correo}>{fila.correo}</span>
                    {/* «Qué buscar en el CV» (V80): un punto por línea, bajo el correo. */}
                    {buscaAlgo && <PuntosDeLoBuscado busqueda={fila.busqueda} />}
                  </td>
                  {/*
                    ⚠️ **Cada celda va con la MISMA condición que su cabecera**,
                    o la fila se desalinea de la tabla entera. Ahora son dos
                    condiciones y las dos viven en `ve`: que la tanda traiga el
                    dato, y que quien mira no haya apagado la columna.

                    Un guion aquí es «esta persona no lo declaró», y solo puede
                    significar eso porque al menos otra sí lo declaró.
                  */}
                  {ve('pretension') && (
                    <td
                      className={`${tabla.cifra} ${estilos.columnaCifra} ${estilos.celdaPretension}`}
                    >
                      {pretensionDicha(fila) ?? '—'}
                    </td>
                  )}
                  <td className={`${tabla.cifra} ${estilos.columnaCifra}`}>
                    {fila.notaEtapa ?? '—'}
                    {/*
                      Una nota de la criba rapida es provisional y la fina la
                      va a pisar. Decirlo con la palabra y no con un color: en
                      escala de grises un 82 provisional y un 82 firme serian
                      el mismo 82, y ordenar por el primero es decidir con algo
                      que va a cambiar.
                    */}
                    {delCurriculum && fila.pasada === 'RAPIDA' && fila.notaEtapa !== null && (
                      <span className={estilos.provisional}>provisional</span>
                    )}
                    {/* V67: la guía cambió y sus criterios de IA se están volviendo a calificar. */}
                    {fila.recalificando && (
                      <span className={estilos.provisional} title="Recalificando con la guía nueva">
                        Recalificando con la guía nueva
                      </span>
                    )}
                    {/*
                      ⚠️ **El guion tenía cinco significados y no decía cuál.**
                      «Están calificados pero no se ve su nota» era exactamente
                      esto: el currículum estaba calificado —lo decía la cifra
                      de arriba— y la prueba no, y el guion no distinguía eso de
                      «no ha llegado» ni de «pasó sin nota».
                    */}
                    {fila.notaEtapa === null && (
                      /*
                        ⚠️ **En dos palabras, con la frase entera en el título.**
                        El motivo se pintaba completo y, como en las etapas de
                        más adelante casi ninguna fila tiene nota todavía, salía
                        en casi todas: una columna que enseña dos dígitos medía
                        diecinueve caracteres de ancho por un párrafo de debajo.

                        Es el mismo trato que ya reciben las letras de los
                        criterios —corto en la celda, entero en el título— y no
                        se pierde nada: «en otra etapa» además tiene la columna
                        Estado al lado diciendo cuál.
                      */
                      <span
                        className={
                          noLaCompleto(fila, etapa)
                            ? `${estilos.porQue} ${estilos.porQueMarcado}`
                            : estilos.porQue
                        }
                        title={porQueNoHayNota(fila, etapa)}
                      >
                        {porQueNoHayNotaCorto(fila, etapa)}
                      </span>
                    )}
                  </td>
                  {/*
                    ⚠️ **La misma condición que su cabecera, o la fila se
                    desalinea entera.** La cabecera sale de `columnasDelRanking`
                    y el cuerpo se pinta a mano aquí: `ve('ponderado')` es lo
                    único que cubre las dos cosas —que la pestaña sea la de la
                    prueba, y que nadie haya apagado la columna—.
                  */}
                  {ve('ponderado') && (
                    <td className={`${tabla.cifra} ${estilos.columnaCifra}`}>
                      {/*
                        El desglose va en el título y no en la celda: son tres
                        cifras más y una frase, y esta columna existe para
                        ocupar lo mínimo. Se pone en los dos casos —con cifra y
                        sin ella— porque en el segundo es cuando más falta hace:
                        dice cuál de las dos notas falta.
                      */}
                      {fila.ponderado?.sobre100 != null ? (
                        <span title={desgloseDelPonderado(fila)}>
                          {fila.ponderado.sobre100}
                        </span>
                      ) : (
                        <span
                          className={estilos.porQue}
                          title={desgloseDelPonderado(fila)}
                        >
                          —
                        </span>
                      )}
                    </td>
                  )}
                  {/*
                    ⚠️ **El veredicto es el grupo de prioridad, no una etiqueta
                    nueva.** El informe del cliente traía un «Fuerte / Sólido /
                    Parcial» calculado con la nota de la PRUEBA, y se reutilizó
                    este grupo porque tiene los mismos cortes —80 y 65—. Pero el
                    grupo se calcula con la nota del PERFIL, una sola vez, cuando
                    la IA termina de calificar el currículum, y además mira el
                    riesgo crítico.

                    ⚠️ **Por eso solo existe en «Perfil integral».** En las otras
                    cuatro pestañas contradecía la nota de al lado —un 95 en la
                    prueba junto a «No priorizado»—, y `columnasDelRanking` ya no
                    la ofrece allí: con `ve('veredicto')` en falso no queda ni
                    la celda ni el guion. Spec
                    `veredicto-solo-en-el-perfil-integral`.

                    Sube de píldora dentro del candidato a columna propia porque
                    ahora se lee al comparar, no al identificar.

                    ⚠️ **Sin semáforo, y eso es deliberado**: pintar
                    «incompatible» en rojo convierte una fila de una mesa de
                    trabajo en un veredicto. Ver `.grupo` en la hoja.

                    ⚠️ `INCOMPATIBLE` está en el catálogo del backend pero hoy
                    **ningún camino del código lo escribe** —sale de requisitos
                    objetivos que aún no se comprueban al postular—. La columna
                    no lo promete: pinta lo que llega.

                    El guion es «la IA todavía no ha calificado su currículum»:
                    el grupo se asigna al terminar esa pasada.

                    ⚠️ **Con `ve('veredicto')`, como su cabecera.** Fue la única
                    celda ocultable pintada sin condición: al apagar Veredicto se
                    iba la cabecera y la celda seguía, y cada fila corría una
                    columna —el veredicto bajo ESTADO, el estado bajo CIUDAD—. Lo
                    vigila «ninguna columna apagada descuadra la tabla», en
                    `Vacante.test.tsx`.
                  */}
                  {ve('veredicto') && (
                    <td className={estilos.columnaCifra}>
                      {rotuloCortoDelGrupo(fila.grupoPrioridad) ? (
                        <span
                          className={estilos.grupo}
                          /*
                            El nombre entero al pasar el cursor, y en la leyenda
                            de debajo para quien no usa el ratón. «Potencial con
                            riesgo» son veinte caracteres y decidían el ancho de
                            esta columna entera.
                          */
                          title={nombreDelGrupo(fila.grupoPrioridad) ?? undefined}
                        >
                          {rotuloCortoDelGrupo(fila.grupoPrioridad)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  )}
                  {/*
                    Una columna por criterio, en el MISMO orden que la cabecera
                    —las dos salen de `criterios`—.

                    ⚠️ **El color va al fondo de la celda, nunca al número.** Un
                    18 verde y un 18 rojo tienen que seguir siendo el mismo 18,
                    y la tabla se tiene que poder leer en escala de grises. Es la
                    misma razón por la que «provisional» va en palabra.

                    ⚠️ **Un hueco NO es un rojo.** Sin nota puede ser que la IA
                    no haya llegado o que ese criterio sea de método PERSONA y le
                    toque a alguien; teñirlo de rojo diría que lo hizo mal.

                    El `title` lleva el nombre entero: la cabecera lo recorta y
                    ocho columnas estrechas se vuelven ilegibles sin él.
                  */}
                  {criterios
                    .filter((c) => ve(`criterio:${claveDelCriterio(c)}`))
                    .map((criterio) => {
                    const nota = notaDelCriterio(fila, claveDelCriterio(criterio))
                    const tono = nota ? tonoDelCriterio(nota) : 'hueco'
                    const cubre = nota ? cuantoCubre(nota) : null
                    return (
                      <td
                        key={claveDelCriterio(criterio)}
                        className={`${tabla.cifra} ${estilos.celdaCriterio} ${estilos[tono]!}`}
                        title={
                          nota?.estado === 'PENDIENTE' && cubre === null
                            ? `${criterio.nombre}: pendiente, le falta su parte calificada`
                            : cubre === null
                            ? `${criterio.nombre}: todavía sin nota`
                            : `${criterio.nombre}: ${Math.round(cubre * 100)} % del criterio` +
                              (criterio.peso === 0
                                ? ' · no pondera: no mueve la nota final'
                                : '')
                        }
                      >
                        {notaEscrita(nota)}
                      </td>
                    )
                  })}
                  {/* El retrato del currículum vive en la ficha: ver el
                      comentario de `columnasDelRanking`. */}
                  {/*
                    ⚠️ **En dos líneas a propósito, y ninguna se parte.** Sin
                    esto «Perfil Integral · por confirmar» se partía solo en
                    cuatro líneas dentro de sus 111 px y estiraba la fila a 109,
                    mientras la de al lado —«Cerrada»— medía 66. En una tabla que
                    se lee por columnas eso es lo peor: el mismo puntaje ocupa un
                    bloque de color de distinto tamaño según lo largo que sea el
                    estado de esa persona, y el ojo lee «más grande» como «más
                    importante».
                  */}
                  {ve('estado') && (
                    <td className={estilos.celdaEstado}>
                      {(() => {
                        const { etapa, momento } = estadoEnDos(fila.estadoNombre)
                        return momento === null ? (
                          <span className={estilos.momentoEstado}>{etapa}</span>
                        ) : (
                          <>
                            <span className={estilos.etapaEstado}>{etapa}</span>
                            <span className={estilos.momentoEstado}>{momento}</span>
                          </>
                        )
                      })()}
                    </td>
                  )}
                  {/* La ciudad, al final: ver el comentario de `columnasDelRanking`. */}
                  {ve('ciudad') && (
                    <td className={estilos.celdaCiudad}>{fila.ciudad ?? '—'}</td>
                  )}
                  {/*
                    Las reseñas de empresas (V63). Pulsar la celda abre la ficha de
                    esa fila, que es donde se leen enteras. El guion es «ninguna
                    reseña visible», y solo puede significar eso: sin permiso la
                    columna no existe.
                  */}
                  {ve('resenas') && (
                    <td className={estilos.celdaResenas}>
                      {resenasDichas(fila) ? (
                        <button
                          type="button"
                          className={estilos.abrirResenas}
                          aria-expanded={abierta === fila.postulacionId}
                          aria-label={`Reseñas de ${fila.candidato}: ${resenasDichas(fila)}. Abrir la ficha`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setAbierta(abierta === fila.postulacionId ? null : fila.postulacionId)
                          }}
                        >
                          <IconoEstrella tamano={14} />
                          {resenasDichas(fila)}
                        </button>
                      ) : (
                        <span className={estilos.porQue} title="Sin reseñas de empresas">
                          —
                        </span>
                      )}
                    </td>
                  )}
                </tr>
                {abierta === fila.postulacionId && (
                  <tr>
                    <td id={`ficha-${fila.postulacionId}`} colSpan={columnas} className={estilos.celdaDetalle}>
                      <DetalleDelPostulante
                        fila={fila}
                        vacanteId={vacanteId}
                        etapa={etapa}
                        recorrido={recorrido}
                        pruebaPropia={pruebaPropia}
                        pesoDeLoBuscado={cabeceraDelCv.pesoQueBuscarEnElCv}
                        puedeVolverABuscar={
                          cabeceraDelCv.puedeVolverABuscar === true && !archivada && !cerrada
                        }
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {visibles.length === 0 && (
              <tr>
                <td colSpan={columnas} className={tabla.vacia}>
                  {/*
                    ⚠️ **Ahora son TRES vacíos**, y confundirlos manda a buscar
                    en el sitio equivocado. Sin nadie en la etapa es lo NORMAL en
                    Validación y Decisión casi siempre: se dice sin alarma y se
                    nombra el escape con las palabras que lleva escritas.

                    El tercero es nuevo y lo trae la barra de filtros: si el
                    corte SÍ tiene gente y lo que la esconde es un filtro
                    puesto, decir «nadie tiene nota» sería falso —los hay— y
                    mandaría a pulsar el corte de al lado, que tampoco es. Se
                    nombra el filtro, que es lo que hay que quitar.

                    En un <p>, y no suelto: la celda mide lo que miden las
                    columnas, y en un teléfono la frase acababa a la derecha del
                    scroll. Ver `.vacia` en `Tabla.module.css`.
                  */}
                  {/*
                    El del filtro ofrece quitarlo ahí mismo: al conservarse los
                    filtros entre etapas, una pestaña puede abrirse ya vacía por
                    un rango que en la anterior sí traía gente.
                  */}
                  {filas.length > 0 && delCorte.length > 0 ? (
                    <div className={estilos.vacioPorFiltro}>
                      <p>
                        Ningún resultado con estos filtros. Hay {delCorte.length} sin filtrar en
                        este corte.
                      </p>
                      <button type="button" className={estilos.quitarFiltros} onClick={borrarFiltros}>
                        Borrar filtros
                      </button>
                    </div>
                  ) : (
                    <p>
                      {filas.length === 0
                        ? 'Todavía no hay postulaciones en esta vacante.'
                        : vista === 'por-revisar'
                          ? `Nadie espera tu decisión en ${laEtapa.nombre} ahora mismo. ` +
                            `Pulsa «Toda la tanda» para las ${filas.length} de la vacante.`
                          : `Nadie tiene nada pendiente en ${laEtapa.nombre} ahora mismo. ` +
                            `Pulsa «Toda la tanda» para las ${filas.length} de la vacante.`}
                    </p>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/*
        La leyenda solo existe mientras hay algo que leer. Una leyenda de colores
        sobre una tabla sin colores es ruido, y además enseñaría tres tonos que
        no aparecen en ninguna celda.

        El hueco va nombrado con sus dos causas, que es lo que impide leerlo como
        un cero.
      */}
      {/*
        Qué es cada letra, SIEMPRE a la vista.

        ⚠️ **Sin esto la cabecera de una letra no se sostiene.** Una «R» encima
        de un 43 no dice nada, y dejar su significado solo detrás del cursor
        obliga a pasar por ocho columnas para leer una fila —y no existe con
        teclado ni en una impresión—. La tabla se estrecha arriba y el precio se
        paga una vez aquí abajo, no una vez por celda.
      */}
      {/*
        Qué es cada veredicto, para quien no pasa el cursor.

        La píldora dice «Con riesgo» y el nombre entero es «Potencial con
        riesgo»: lo mismo que pasa con las letras de los criterios, y se paga en
        el mismo sitio —una vez aquí abajo, y no una vez por celda—.

        ⚠️ **Sale de las filas, no del catálogo.** `INCOMPATIBLE` existe en el
        backend y hoy no lo escribe nadie: una leyenda fija explicaría un rótulo
        que no aparece en ninguna fila, que es justo lo que la celda de al lado
        se niega a hacer —«pinta lo que llega»—. Y antes de la primera pasada de
        la IA no hay ningún grupo: entonces esta línea no sale.

        ⚠️ Sale con la columna: si alguien la apaga, esta línea sobra. Y la
        columna solo existe en «Perfil integral», así que en las otras cuatro
        pestañas tampoco sale, aunque las filas traigan su grupo.
      */}
      {ve('veredicto') && veredictosDeLaTanda(filas).length > 0 && (
        <p className={estilos.leyendaLetras}>
          {veredictosDeLaTanda(filas).map((v) => (
            <span key={v.corto} title={v.entero}>
              <b>{v.corto}</b> {v.entero}
            </span>
          ))}
        </p>
      )}

      {criterios.filter((c) => ve(`criterio:${claveDelCriterio(c)}`)).length > 0 && (
        <p className={estilos.leyendaLetras}>
          {criterios
            .filter((c) => ve(`criterio:${claveDelCriterio(c)}`))
            .map((c) => (
              <span key={claveDelCriterio(c)} title={c.nombre}>
                <b>{c.inicial}</b> {c.rotulo}
                {/*
                  El peso, aqui y no en la cabecera. No es decoracion: un 90 en
                  un criterio que pesa 25 y un 90 en uno que pesa 5 se leen igual
                  en pantalla y no valen lo mismo.
                */}
                <i>{c.peso === 0 ? 'no pondera' : `peso ${c.peso}`}</i>
              </span>
            ))}
        </p>
      )}

      {criterios.filter((c) => ve(`criterio:${claveDelCriterio(c)}`)).length > 0 && (
        <p className={estilos.leyendaCriterios}>
          <span>
            <i className={estilos.bien} /> cubre 70 % o más del criterio
          </span>
          <span>
            <i className={estilos.duda} /> entre 40 y 69 %
          </span>
          <span>
            <i className={estilos.mal} /> menos del 40 %
          </span>
          <span>
            <i className={estilos.hueco} /> sin nota: la IA aún no llegó, o ese criterio lo
            puntúa una persona
          </span>
        </p>
      )}

      {/*
        Cuántas hay marcadas, dicho a quien lee con lector de pantalla cada vez
        que cambia —también al marcar todo con la casilla de la cabecera, que no
        dice nada por sí sola de a cuántas alcanzó—.

        ⚠️ **Montada siempre, y solo escondida.** Naciendo con su contenido no
        se anuncia nada: para el lector no hubo cambio.
      */}
      <p className="solo-lectores" role="status">
        {marcadosVisibles.length === 0
          ? ''
          : `${marcadosVisibles.length} ${marcadosVisibles.length === 1 ? 'persona marcada' : 'personas marcadas'}` +
            (fueraDeVista.length > 0 ? `, ${fueraDeVista.length} fuera de vista por los filtros` : '')}
      </p>

      {/*
        La barra de lo marcado, pegada abajo: sustituye a la mesa que vivía aquí
        y obligaba a bajar al final de la tabla para actuar.

        ⚠️ **El motivo es UNO y vale para las dos acciones.** Se marca a quien
        sea y después se elige qué hacer, que es el orden en que se trabaja la
        tabla; «Descartar…» abre su ventana con los nombres escritos, que es
        donde se atrapa haber dejado marcada a alguien de más.

        `puedeMoverEnLote` sale de la tanda: no hay endpoint de «mis permisos».
        Sin él, «Descartar…» no sale y «Avanzar» falla por fila con el mensaje
        del backend, igual que antes.
      */}
      <BarraDeLaSeleccion
        marcadas={marcadosVisibles.map((f) => ({
          postulacionId: f.postulacionId,
          candidato: f.candidato,
        }))}
        fueraDeVista={fueraDeVista.length}
        motivo={motivo}
        alCambiarMotivo={setMotivo}
        avanzando={avanzando}
        alAvanzar={() => void avanzarMarcados()}
        puedeAvanzar={marcadosVisibles.some((f) => !sinEtapaSiguiente(recorrido, f.estado))}
        puedeDescartar={puedeMoverEnLote}
        alTerminarDescarte={(dicho, conFallos) => {
          setMarcados(new Set())
          setMotivo('')
          setResultadoConFallos(conFallos)
          setResultado(dicho)
          void refrescar()
        }}
        alSoltarOcultas={() =>
          setMarcados((antes) => {
            const quedan = new Set(antes)
            for (const id of fueraDeVista) quedan.delete(id)
            return quedan
          })
        }
        alSoltarTodo={() => setMarcados(new Set())}
        resultado={resultado}
        conFallos={resultadoConFallos}
        actualizando={actualizando}
        alCerrarResultado={() => setResultado(null)}
      />
    </>
  )
}

// ---------- La barra de filtros, y la descarga de lo que se ve ----------

/**
 * La barra de encima de la tabla, de izquierda a derecha: la búsqueda por
 * nombre, «Filtros», «Columnas», «Borrar filtros» si hay algo puesto, y las
 * acciones de la tanda —calificar y descargar el Excel—.
 *
 * ⚠️ **La búsqueda por nombre se queda a la vista y el resto va al panel.** Es
 * la que se usa a diario —«¿dónde está Camila?»— y las demás son de recortar
 * una tanda entera, que se hace de vez en cuando.
 *
 * ⚠️ **Pero un filtro dentro del panel NO puede quedar escondido.** El botón
 * lleva cuántos hay puestos, debajo va una etiqueta por cada uno, y debajo aún
 * cuántas filas quedan de cuántas: un recorte que no se ve es la trampa del
 * indicador que miente.
 *
 * En el teléfono, «Columnas» y las acciones de la tanda se recogen en «Más»:
 * arriba solo caben la búsqueda y «Filtros», que son lo que se usa.
 */
function BarraDeFiltros({
  etapa,
  filtros,
  alCambiar,
  ciudades,
  trae,
  calificaciones,
  pruebas,
  cuantasSeVen,
  cuantasHabia,
  puedeDescargar,
  descargando,
  alDescargar,
  columnas,
  calificar,
  alBorrar,
  botonDeFiltros,
}: {
  etapa: EtapaPanel
  filtros: Filtros
  alCambiar: (f: Filtros) => void
  /** «Borrar filtros»: los quita todos y deja el foco en «Filtros». */
  alBorrar: () => void
  /** El botón «Filtros», de `Ranking`: ahí vuelve el foco al quitar algo. */
  botonDeFiltros: RefObject<HTMLButtonElement | null>
  /** Las que de verdad hay en la tanda. Vacío significa que todavía no hay ninguna. */
  ciudades: CiudadDelRanking[]
  /** Qué columnas nuevas trae la tanda. Lo que no trae, no se ofrece filtrar. */
  trae: QueTraeLaTanda
  /** Cuántas hay en cada estado de la IA, de la tanda sin filtrar. */
  calificaciones: Record<EstadoDeLaIa, number>
  /** Cuántas hay en cada estado de la prueba, en el corte (V89). */
  pruebas: ReturnType<typeof cuantasPorPrueba>
  cuantasSeVen: number
  cuantasHabia: number
  puedeDescargar: boolean
  descargando: boolean
  alDescargar: () => void
  columnas: ReactNode
  /**
   * El boton de calificar la tanda, o nada si esta etapa no se califica.
   *
   * Llega hecho desde arriba, igual que `columnas`: esta barra pinta acciones
   * sobre la tabla y no sabe —ni tiene por que— de colas ni de sondeos.
   */
  calificar: ReactNode
}) {
  const [masAbierto, setMasAbierto] = useState(false)
  const idMas = `mas-acciones-${etapa}`

  const puesto = hayFiltroPuesto(filtros, etapa)
  /*
    La insignia y las etiquetas salen de la MISMA lista: contadas en dos sitios,
    la cifra del botón y las etiquetas de debajo acabarían discrepando.
  */
  const puestos = filtrosActivos(filtros, etapa, ciudades, new Date(ahora()).getFullYear())

  return (
    <div className={estilos.filtros}>
      <div className={estilos.filaFiltros} data-mas-abierto={masAbierto}>
        <label className={estilos.campoFiltro}>
          <span className={estilos.rotuloFiltro}>Buscar por nombre</span>
          {/*
            `type="search"` y no `text`: trae la cruz de borrar del sistema y el
            teclado de búsqueda en el móvil, gratis. Es la regla de la plataforma
            primero, la misma por la que el registro usa un `<select>` nativo.
          */}
          <input
            className={estilos.buscador}
            type="search"
            value={filtros.texto}
            onChange={(e) => alCambiar({ ...filtros, texto: e.target.value })}
            placeholder="Parte del nombre"
          />
        </label>

        <FiltrosDelRanking
          etapa={etapa}
          filtros={filtros}
          alCambiar={alCambiar}
          ciudades={ciudades}
          trae={trae}
          calificaciones={calificaciones}
          pruebas={pruebas}
          cuantasSeVen={cuantasSeVen}
          cuantasHabia={cuantasHabia}
          cuantosPuestos={puestos.length}
          boton={botonDeFiltros}
        />

        {/* Solo en el teléfono: en escritorio lo de dentro ya está a la vista. */}
        <button
          type="button"
          className={estilos.mas}
          aria-expanded={masAbierto}
          aria-controls={`${idMas}-columnas ${idMas}-tanda`}
          onClick={() => setMasAbierto(!masAbierto)}
        >
          Más
        </button>

        <div id={`${idMas}-columnas`} className={estilos.enMas}>
          {columnas}
        </div>

        {puesto && (
          <button type="button" className={estilos.quitarFiltros} onClick={alBorrar}>
            Borrar filtros
          </button>
        )}

        {/*
          ⚠️ **Sin violeta.** En esta pantalla el violeta es «Avanzar a N
          personas», la acción principal, y vive en la barra de abajo. Calificar
          y descargar una hoja no compiten con eso.

          ⚠️ **Y el botón dice si está trabajando.** Armar el Excel de setenta y
          ocho filas con su detalle tarda; un botón que no cambia invita a
          pulsarlo tres veces y a bajar tres archivos iguales.
        */}
        <div id={`${idMas}-tanda`} className={`${estilos.enMas} ${estilos.accionesDeLaTanda}`}>
          {calificar}

          {puedeDescargar && (
            <button
              type="button"
              className={estilos.descargar}
              onClick={alDescargar}
              disabled={descargando || cuantasSeVen === 0}
              aria-busy={descargando}
            >
              {descargando
                ? 'Preparando el Excel…'
                : cuantasSeVen === 0
                  ? 'Nada que descargar'
                  : `Descargar Excel (${cuantasSeVen})`}
            </button>
          )}
        </div>
      </div>

      <EtiquetasDeFiltros
        puestos={puestos}
        alQuitar={(clave) => {
          alCambiar(quitarFiltro(filtros, clave))
          // La etiqueta que tenía el foco desaparece: se devuelve al botón.
          botonDeFiltros.current?.focus()
        }}
      />

      {/*
        Cuántas quedan de cuántas, en cuanto hay un filtro puesto. Es la misma
        regla que la cifra dentro de cada corte: ocultar sin decirlo es el
        indicador que miente.

        ⚠️ **La región viva se monta siempre y solo se esconde.** Naciendo con su
        contenido, el lector de pantalla no anuncia nada: para él no hubo cambio,
        apareció un párrafo nuevo. `.solo-lectores` de `mundo.css` deja el texto
        en el árbol de accesibilidad y fuera de la vista.
      */}
      <p className={puesto ? estilos.cuantasFiltradas : 'solo-lectores'} role="status">
        {puesto &&
          `Se ven ${cuantasSeVen} de ${cuantasHabia} de este corte.` +
            (puedeDescargar ? ' El Excel lleva exactamente estas, en este orden.' : '')}
      </p>
    </div>
  )
}

// ---------- La ficha, abierta debajo de la fila ----------

/**
 * En qué etapa está una postulación, con su nombre del catálogo. Antes de la
 * primera etapa (Postulada) no hay etapa: se dice el estado.
 */
function etapaDeLaFicha(estado: string, estadoNombre: string, catalogos: Catalogos | undefined): string {
  const codigo = catalogos?.estados.find((e) => e.codigo === estado)?.etapaCodigo
  const nombre = codigo ? catalogos?.etapas.find((e) => e.codigo === codigo)?.nombre : undefined
  return nombre ?? estadoNombre
}

function DetalleDelPostulante({
  fila,
  vacanteId,
  etapa,
  pruebaPropia = false,
  pesoDeLoBuscado,
  puedeVolverABuscar = false,
  recorrido = RECORRIDO_DE_SIEMPRE,
}: {
  fila: FilaRanking
  /** Para «Ver informes», que abre el visor de la vacante en esta persona. */
  vacanteId: number
  etapa: EtapaPanel
  /** Las etapas de la vacante (V95): «Contratar» no avisa si no le falta ninguna. */
  recorrido?: readonly string[]
  /** La vacante rinde la prueba escrita en su editor (V67): otra pestaña «Prueba». */
  pruebaPropia?: boolean
  /** Cuánto pesa «Qué buscar en el CV» en la nota del CV, en % (V80). */
  pesoDeLoBuscado?: number | null
  /** `ajustar_nota` y la vacante ni cerrada ni archivada: ofrece «Volver a buscar». */
  puedeVolverABuscar?: boolean
}) {
  const catalogos = useQuery({
    queryKey: ['panel-catalogos'],
    queryFn: verCatalogos,
  })
  const nombreDeEstado = (codigo: string) =>
    catalogos.data?.estados.find((e) => e.codigo === codigo)?.nombre ?? codigo

  const ficha = useQuery({
    queryKey: ['panel-ficha', fila.postulacionId],
    queryFn: () => verFicha(fila.postulacionId),
  })
  const historial = useQuery({
    queryKey: ['panel-historial', fila.postulacionId],
    queryFn: () => verHistorial(fila.postulacionId),
  })

  const cache = useQueryClient()
  /*
    El ranking se invalida por prefijo, sin la vacante ni la etapa: una nota
    nueva cambia el orden de las cinco tablas, no solo el de la que se esta
    mirando, y aqui dentro no se conoce el id de la vacante.
  */
  const refrescarLasNotas = (clave: string) => () => {
    cache.invalidateQueries({ queryKey: [clave, fila.postulacionId] })
    cache.invalidateQueries({ queryKey: ['panel-ranking'] })
  }

  return (
    <div className={estilos.detalle}>
      {/* Lo primero de la ficha, en cualquier pestaña (V80). Sin líneas no sale nada. */}
      <LoBuscadoEnLaFicha
        fila={fila}
        peso={pesoDeLoBuscado}
        puedeVolverABuscar={puedeVolverABuscar}
      />
      <div className={estilos.cabeceraPostulante}>
        <section className={estilos.columnaDetalle}>
        <h3 className={estilos.tituloDetalle}>La ficha</h3>
        {ficha.data && (
          <>
            <p className={estilos.dato}>
              <b>{ficha.data.candidato}</b> · {ficha.data.correo}
            </p>
            <p className={estilos.dato}>
              Postuló el {formatearFechaCorta(ficha.data.creadoEn)} ·{' '}
              {ficha.data.estadoNombre}
            </p>
            {/*
              Los informes en PDF de la etapa, junto al nombre (spec
              informe-pdf-por-etapa): CV y Evaluación en Perfil Integral, Prueba
              en Prueba del puesto. Sin permiso para una etapa, su botón no sale.
            */}
            <BarraDeInformes postulacionId={fila.postulacionId} vacanteId={vacanteId} etapa={etapa} />
            {/*
              Por qué espera en «por confirmar» en vez de haber pasado sola a la prueba,
              cuando la razón es su nota (V72). Junto al estado, porque es lo que lo
              explica. Lo escribe el servidor con la regla del pase, y no sale mientras la
              IA trabaja: entonces manda la «nota en camino».
            */}
            {ficha.data.porQueEsperaElPase && (
              <p className={estilos.porQueEsperaFicha}>
                {ficha.data.porQueEsperaElPase}
              </p>
            )}
            {/*
              Lo que pidió, o por qué no hay nada que enseñar.

              Aquí y no solo en la tabla: esta es la pantalla donde se decide
              sobre UNA persona, y decidir sin saber si su cifra entra en el
              presupuesto es descubrirlo en la llamada.

              El motivo del hueco viene escrito del servidor porque son tres y
              solo uno es verdad cada vez — y el único que el panel podría
              deducir por su cuenta es justo el que acusa al candidato.
            */}
            {ficha.data.pretensionDeclarada ? (
              <p className={estilos.dato}>
                <b>Pide {ficha.data.pretensionDeclarada}</b> al mes
              </p>
            ) : (
              ficha.data.porQueSinPretension && (
                <p className={estilos.porQueSinPretensionFicha}>
                  {ficha.data.porQueSinPretension}
                </p>
              )
            )}
            {ficha.data.resultadoOrgulloso && (
              <>
                <h4 className={estilos.subtitulo}>El resultado del que está orgulloso</h4>
                <p className={estilos.texto}>{ficha.data.resultadoOrgulloso}</p>
              </>
            )}
            {ficha.data.enlaces.length > 0 && (
              <p className={estilos.dato}>
                Enlaces:{' '}
                {ficha.data.enlaces.map((enlace) => (
                  <a href={enlace} target="_blank" rel="noreferrer" key={enlace}>
                    {enlace}
                  </a>
                ))}
              </p>
            )}
            {fila.archivoNombre && (
              <p className={estilos.dato}>
                Currículum: {ficha.data.archivoCvId != null ? (
                  <DescargarCv archivoId={ficha.data.archivoCvId} nombre={fila.archivoNombre} />
                ) : fila.archivoNombre}
              </p>
            )}
            {/*
              Al final de la ficha y no arriba, y ese orden es el de la
              decision: quien es, como llego, que entrego —y solo entonces, si
              sigue o no. Un boton de descartar junto al nombre invita a cerrar
              a alguien antes de haber leido por que estaba ahi.

              ⚠️ **`esFinal` sale del catalogo y no de un campo de la ficha.**
              `FichaPostulacion` trae el codigo del estado, no si ese estado
              cierra el recorrido; preguntarselo al catalogo —que esta pedido
              aqui al lado para traducir los nombres del historial— evita
              inventarse una lista de estados finales en el navegador que se
              quede vieja el dia que se añada uno.
            */}
            <DescartarPostulacion
              postulacionId={fila.postulacionId}
              candidato={ficha.data.candidato}
              /*
                ⚠️ **Sin catálogo se manda `undefined`, no `false`.** Son dos
                consultas en paralelo y esta ficha se pinta en cuanto llega la
                suya: dando por «no terminada» la que todavia no se sabe, el
                boton sale sobre alguien ya cerrado —se lee que le va a salir un
                correo, se escribe el motivo y el backend contesta 409—. El `??`
                aqui invertia el fallo seguro: ante la duda ofrecia la accion.
              */
              yaTermino={
                catalogos.isSuccess
                  ? (catalogos.data.estados.find((e) => e.codigo === ficha.data.estado)?.esFinal ??
                    false)
                  : undefined
              }
              puedeMover={ficha.data.puedeMoverPostulacion}
              /*
                Los tres se invalidan porque el estado cambia en los tres: la
                ficha lo pinta, el historial gana un paso y el ranking reparte
                las filas por etapa. Sin el ranking, quien acaba de descartar
                sigue viendo a esa persona en la tabla de la que la sacó.
              */
              alDescartar={() => {
                cache.invalidateQueries({ queryKey: ['panel-ficha', fila.postulacionId] })
                cache.invalidateQueries({ queryKey: ['panel-historial', fila.postulacionId] })
                cache.invalidateQueries({ queryKey: ['panel-ranking'] })
              }}
            />
            {/*
              Reabrir (diciembre de 2026): solo a quien quedó fuera por no marcar
              un requisito indispensable al postular. Si se pinta lo decide el
              servidor con `puedeReabrir`; invalida lo mismo que descartar,
              porque el estado cambia en los mismos tres sitios.
            */}
            <ReabrirPostulacion
              postulacionId={fila.postulacionId}
              candidato={ficha.data.candidato}
              puedeReabrir={ficha.data.puedeReabrir ?? false}
              alReabrir={() => {
                cache.invalidateQueries({ queryKey: ['panel-ficha', fila.postulacionId] })
                cache.invalidateQueries({ queryKey: ['panel-historial', fila.postulacionId] })
                cache.invalidateQueries({ queryKey: ['panel-ranking'] })
              }}
            />
            {/*
              Contratar (V64): la decisión en verde, desde cualquier etapa. La
              etapa sale del catálogo, como `esFinal` arriba; sin catálogo se usa
              el nombre del estado, que la ficha ya trae.
            */}
            <ContratarDesdeLaFicha
              postulacionId={fila.postulacionId}
              candidato={ficha.data.candidato}
              vacante={ficha.data.vacante}
              etapa={etapaDeLaFicha(ficha.data.estado, ficha.data.estadoNombre, catalogos.data)}
              enDecision={
                catalogos.data?.estados.find((e) => e.codigo === ficha.data.estado)?.etapaCodigo ===
                  'DECISION' || noLeFaltanEtapas(recorrido, ficha.data.estado)
              }
              puedeContratar={Boolean(ficha.data.puedeContratar) && catalogos.isSuccess}
              contratado={ficha.data.estado === 'CONTRATADO'}
              colaboradorId={ficha.data.colaboradorId ?? null}
              puedeDarDeAlta={Boolean(ficha.data.puedeDarDeAlta)}
              puedeVerColaborador={Boolean(ficha.data.puedeVerColaborador)}
              alContratar={() => {
                cache.invalidateQueries({ queryKey: ['panel-ficha', fila.postulacionId] })
                cache.invalidateQueries({ queryKey: ['panel-historial', fila.postulacionId] })
                cache.invalidateQueries({ queryKey: ['panel-ranking'] })
                cache.invalidateQueries({ queryKey: ['panel-colaboradores-pendientes'] })
              }}
            />
          </>
        )}

        </section>
        <section className={estilos.columnaDetalle}>
        <h3 className={estilos.tituloDetalle}>Cómo llegó hasta aquí</h3>
        {historial.data && (
          <ol className={estilos.historial} role="list">
            {historial.data.map((paso, i) => (
              <li className={estilos.paso} key={`${paso.ocurridaEn}-${i}`}>
                <span className={estilos.cuandoPaso}>
                  {formatearFechaLarga(paso.ocurridaEn)}
                </span>
                <span>
                  {nombreDeEstado(paso.estadoNuevo)}
                  {paso.motivo ? ` — ${paso.motivo}` : ''}
                </span>
              </li>
            ))}
          </ol>
        )}
        </section>
      </div>

      <div className={estilos.columnaDetalle}>
        {/*
          V89: arriba, si no la completó —«No la completó · se le acabó el
          tiempo…» y «Darle más tiempo»— o quién le dio más tiempo. En las dos
          pruebas: la del editor y la de plantilla (que solo puede no abrirse).
        */}
        {etapa === 'PRUEBA_PUESTO' && (
          <ElTiempoDeLaPrueba postulacionId={fila.postulacionId} candidato={fila.candidato} />
        )}
        {etapa === 'PRUEBA_PUESTO' && pruebaPropia ? (
          <>
            {/*
              La prueba del editor (V67) no tiene rúbrica de plantilla: su desglose
              es otro y se ajusta por su propio endpoint (decisión 3). El plazo de
              la persona sigue siendo el mismo intento, y por eso se queda.
            */}
            <PruebaDelCandidato postulacionId={fila.postulacionId} />
            <PlazoDeUnaPersona postulacionId={fila.postulacionId} alGuardar={noHayNadaQueRefrescar} />
          </>
        ) : etapa === 'PRUEBA_PUESTO' ? (
          <>
            {/*
              ⚠️ **`ponerNota` es lo que convierte esta lista en el sitio donde
              se cierra la nota.** La rúbrica reserva criterios para una persona
              —la sustentación en video de las pruebas de marketing y de
              talento— y esos NUNCA llegan a la IA. Sin este prop, esa prueba se
              quedaba en «le falta 1 de 6 criterios» para siempre, porque el
              endpoint existía y ninguna pantalla lo llamaba.
            */}
            {/*
              Los dos párrafos del informe del cliente, y van AQUÍ y no en el
              perfil integral.

              ⚠️ **En el perfil integral la frase no cuadraba con su número.**
              La nota de esa etapa mezcla currículum (peso 12) y evaluación del
              banco (peso 28), así que el número venía sobre todo del banco
              mientras las razones —«domina X y Y»— salían solo de los ocho
              criterios del CV. Justificaba una nota con la mitad de sus
              motivos, y con la mitad que menos pesa.

              Aquí no pasa: la nota de la prueba sale ENTERA de esta rúbrica.
              Nota y razones son la misma cosa, que es lo que hacía el informe.
            */}
            <LecturaDeLaPrueba fila={fila} />
            <CriteriosDeEtapa
              titulo="La prueba del puesto, criterio a criterio"
              postulacionId={fila.postulacionId}
              clave="prueba"
              pedir={verNotasPrueba}
              sinDatos="Todavía no rindió la prueba, o nadie la calificó."
              ponerNota={ponerNotaCriterioPrueba}
              permiso="ajustar_nota"
            />
            {/*
              La rubrica dice que nota le pusieron; esto, a que. Van juntas
              porque contrastar la una con la otra es el trabajo: leer un 6 de
              10 sin poder ver el texto que lo merecio es creerse el 6.
            */}
            <CalificarAUno
              postulacionId={fila.postulacionId}
              etapa="PRUEBA_PUESTO"
              alTerminar={refrescarLasNotas('panel-notas-prueba')}
            />
            {/*
              ⚠️ **El paso que faltaba, y por el que la columna salía vacía.**
              Calificar con IA pone la nota de cada criterio; la de la etapa
              nace solo de ponderarlas, y ese endpoint no estaba cableado. En la
              base local había una postulación con sus siete criterios
              calificados y la columna en blanco por esto exactamente.

              Va detrás del botón de la IA porque ese es el orden real: primero
              se califica, después se pondera.
            */}
            <NotaDeLaPrueba
              postulacionId={fila.postulacionId}
              notaEnElRanking={fila.notaEtapa}
              alCalcular={refrescarLasNotas('panel-notas-prueba')}
            />
            {/*
              Entre la nota y lo que escribio, y ese orden es el de la revision:
              cuanto vale, que entrego, que escribio. Sin este bloque la rubrica
              pedia puntuar un video que la pantalla no ensenaba por ningun lado.
            */}
            <EntregablesDePrueba postulacionId={fila.postulacionId} />
            <RespuestasDePrueba postulacionId={fila.postulacionId} />
            {/*
              Al final y no arriba: la fecha propia se toca despues de mirar si
              rindio y que escribio, no antes. Quien no entrego nada es
              justamente de quien se decide si darle mas horas.
            */}
            <PlazoDeUnaPersona
              postulacionId={fila.postulacionId}
              /*
                Sigue sin haber nada que refrescar DESDE AQUI, y no es un
                descuido: el plazo de esta persona no sale en ninguna otra parte
                de la ficha —`FichaPostulacion` no lo trae— y el propio control
                ya relee el suyo (`panel-plazo-prueba`) en cuanto guarda, que es
                lo que hace que la linea de arriba pase a decir «fecha puesta a
                mano». Invalidar el ranking aqui seria pedir datos que ninguna
                columna enseña.
              */
              alGuardar={noHayNadaQueRefrescar}
            />
          </>
        ) : etapa === 'SIMULACION' ? (
          <CriteriosDeEtapa
            titulo="La simulación, criterio a criterio"
            postulacionId={fila.postulacionId}
            clave="simulacion"
            pedir={verNotasSimulacion}
            sinDatos="Todavía no pasó por la simulación, o nadie la calificó."
            ponerNota={ponerNotaCriterioSimulacion}
            /* ⚠️ Otro permiso que el de la prueba, no es un descuido. */
            permiso="calificar_simulacion"
          />
        ) : etapa === 'VALIDACION' ? (
          <Validacion postulacionId={fila.postulacionId} />
        ) : (
          <>
            <LoQueCalificoLaIA fila={fila} etapa={etapa} />
            {/*
              Solo en Perfil integral y no en Decision, aunque las dos ensenen
              el mismo retrato: recalificar es rehacer la preseleccion, y
              ofrecerlo en la mesa donde se decide invita a mover la nota de
              alguien mientras se le esta juzgando.
            */}
            {etapa === 'PERFIL_INTEGRAL' && (
              <CalificarAUno
                postulacionId={fila.postulacionId}
                etapa="PERFIL_INTEGRAL"
                alTerminar={refrescarLasNotas('panel-perfil')}
              />
            )}
          </>
        )}
      </div>

      {/*
        La banda: lo que se compara renglon a renglon va a todo lo ancho, y no
        dentro de una columna. Solo aparece donde hay evaluacion del banco —
        Perfil integral y Decision—; las otras tres etapas caben en su columna.
      */}
      {(etapa === 'PERFIL_INTEGRAL' || etapa === 'DECISION') && (
        <div className={estilos.banda}>
          <LaEvaluacionDelBanco fila={fila} />
        </div>
      )}

      {/*
        Las reseñas de empresas (V63), al final de la ficha y a lo ancho: la de
        mi empresa si la contrató, y las que le dejaron todas. Son de la persona y
        no de la etapa, así que salen igual en las cinco pestañas —y no puntúan en
        ninguna—.
      */}
      <ResenasDeLaFicha postulacionId={fila.postulacionId} />
    </div>
  )
}

/**
 * El perfil integral: las dos tablas. La del CV —los ocho criterios con su
 * porque— y la de la evaluacion del banco —cada respuesta abierta con la nota
 * y la evidencia que cito la IA, lo cerrado, y los semaforos—.
 *
 * En Decision se ensena esto mismo: decidir es mirar el retrato completo.
 */
function LoQueCalificoLaIA({ fila, etapa }: { fila: FilaRanking; etapa: EtapaPanel }) {
  const perfil = useQuery({
    queryKey: ['panel-perfil', fila.postulacionId],
    queryFn: () => verPerfilIntegral(fila.postulacionId),
  })

  /*
    Las cuatro dimensiones del retrato, que son lo que sostiene la nota.
    Llegan **en la propia fila del ranking**, así que se pintan al instante:
    esperar a `verPerfilIntegral` para enseñar cifras que ya se tienen deja la
    justificación en blanco durante el segundo en el que se decide.
  */
  const RETRATO = [
    ['Adecuación', fila.adecuacion, 'cuánto encaja con lo que el puesto pide'],
    ['Potencial', fila.potencial, 'cuánto puede crecer en el puesto'],
    ['Alto rendimiento', fila.altoRendimiento, 'evidencia de haber rendido por encima'],
    ['Confianza en la evidencia', fila.confianzaEvidencia, 'cuánto se apoya en hechos y no en adjetivos'],
  ] as const

  const criteriosDeLaFicha =
    fila.notasCriterio?.length ? fila.notasCriterio : (perfil.data?.notasCriterio ?? [])

  return (
    <>
      <h3 className={estilos.tituloDetalle}>Lo que calificó la IA</h3>

      {/*
        V70: mientras la IA trabaja, la nota del perfil está por llegar —y desde la
        V72 el pase a la prueba la espera—. Se dice, en vez de dejar un hueco que se
        lee como «nadie la va a calificar».
      */}
      {notaEnCamino(fila, etapa) && <p className={estilos.dato}>{NOTA_EN_CAMINO}.</p>}

      {/*
        ⚠️ **Con su procedencia dicha.** Las cuatro salen del `PerfilTalento`,
        que se arma una vez con el currículum y no se recalcula por etapa: en la
        ficha abierta desde Decisión son las mismas de hace tres semanas.
      */}
      {RETRATO.some(([, valor]) => valor !== null) && (
        <>
          <h4 className={estilos.subtitulo}>El retrato del currículum, en cifras</h4>
          <dl className={estilos.retrato}>
            {RETRATO.map(([nombre, valor, porQue]) => (
              <div className={estilos.dimension} key={nombre}>
                <dt className={estilos.nombreDimension}>{nombre}</dt>
                <dd className={estilos.cifraDimension}>{valor ?? '—'}</dd>
                <dd className={estilos.porQueDimension}>{porQue}</dd>
              </div>
            ))}
          </dl>
          <p className={estilos.dato}>
            {fila.fortalezas} fortaleza{fila.fortalezas === 1 ? '' : 's'} ·{' '}
            {fila.riesgosCriticos} riesgo{fila.riesgosCriticos === 1 ? '' : 's'} crítico
            {fila.riesgosCriticos === 1 ? '' : 's'} · {fila.alertas} alerta
            {fila.alertas === 1 ? '' : 's'}
            {fila.actualizadoEn && ` · calificado el ${formatearFechaCorta(fila.actualizadoEn)}`}
            {fila.pasada === 'RAPIDA' && ' · criba rápida: la fina va a pisar esta nota'}
          </p>
        </>
      )}

      {/* El porqué en prosa, también desde la fila: no espera a la petición. */}
      {fila.resumen && <p className={estilos.texto}>{fila.resumen}</p>}

      {perfil.isPending && <p className={estilos.dato}>Cargando el retrato…</p>}
      {perfil.data && (
        <>
          {!perfil.data.resumen && !fila.resumen && !notaEnCamino(fila, etapa) && (
            <p className={estilos.dato}>
              Sin retrato todavía: la calificación está{' '}
              {perfil.data.estadoCalificacion.toLowerCase().replaceAll('_', ' ')}.
            </p>
          )}

          {/*
            «Hallazgos» y ya no «Hallazgos y alertas»: el titular prometía unas
            alertas que esta lista no enseña. Se decidió dejarlas fuera —una
            alerta no descarta a nadie (RF-64), es una pregunta para la
            conversación final— y un titular que nombra lo que no está es peor
            que uno corto.

            ⚠️ Las alertas SIGUEN contándose ahí arriba, en «N alerta(s)», y el
            ranking tiene su columna. Hoy ese número no se puede abrir en ninguna
            pantalla. Es una consecuencia sabida de dejarlas fuera, no un olvido:
            el día que se quieran leer, se añaden aquí debajo.
          */}
          {losQueSeEnsenan(perfil.data.hallazgos).length > 0 && (
            <>
              <h4 className={estilos.subtitulo}>Hallazgos</h4>
              <Hallazgos hallazgos={losQueSeEnsenan(perfil.data.hallazgos)} />
            </>
          )}

        </>
      )}

      {/*
        ⚠️ **Criterio a criterio se pinta de la FILA, no de la petición.** Los
        ocho criterios con su puntaje, su máximo, su peso y su explicación ya
        viajan en `fila.notasCriterio`; estaban llegando y nadie los leía, y la
        ficha volvía a pedir por HTTP lo que ya tenía en memoria. Es el mismo
        razonamiento del retrato de arriba: dejar la justificación en blanco
        durante el segundo en el que se decide es justo lo que no se quiere.

        El respaldo a `perfil.data` no es ceremonia: mientras el backend viaja en
        paralelo, una respuesta antigua puede no traer el campo, y sin esto la
        ficha se quedaría sin criterios en vez de tardar un segundo en tenerlos.
      */}
      {criteriosDeLaFicha.length > 0 && (
        <>
          <h4 className={estilos.subtitulo}>Criterio a criterio</h4>
          <ul className={`${estilos.criterios} ${estilos.criteriosPerfil}`} role="list">
            {criteriosDeLaFicha.map((n) => {
              const cubre = cuantoCubre(n)
              return (
                <li className={estilos.criterio} key={n.criterio}>
                  <span className={estilos.notaCriterio}>{notaEscrita(n)}</span>
                  {/*
                    La barrita mide lo mismo que tiñe la celda de la tabla: sale
                    de `tonoDelCriterio`, así que la ficha y la tabla no pueden
                    discrepar sobre si un criterio está cubierto.

                    `aria-hidden` porque no añade nada a un lector: el «18/20» de
                    al lado ya lo dice, y con más precisión.
                  */}
                  <span className={estilos.barraCriterio} aria-hidden="true">
                    {cubre !== null && (
                      <span
                        className={estilos[tonoDelCriterio(n)]}
                        style={{ width: `${Math.min(100, Math.round(cubre * 100))}%` }}
                      />
                    )}
                  </span>
                  <span>
                    <b>{n.criterio}</b> · peso {n.peso}
                    {/*
                      Quién puso la nota. `motivoAjuste` no nulo significa
                      exactamente una cosa —lo garantiza un CHECK en la base: sin
                      motivo, la nota ajustada no entra— y es lo primero que hay
                      que ver antes de discutir un número.
                    */}
                    {n.motivoAjuste != null
                      ? ' · ajustada a mano'
                      : n.origen === 'AGENTE'
                        ? ' · la puso la IA'
                        : ''}
                    {/*
                      La confianza va de 0 a 100, no de 0 a 1. Tratarla como
                      fracción pintaría un 87 % como un 8.700 %.
                    */}
                    {n.confianza != null && ` · confianza ${n.confianza}`}
                    {n.explicacion && (
                      <span className={estilos.explicacion}>{n.explicacion}</span>
                    )}
                    {n.motivoAjuste && (
                      <span className={estilos.explicacion}>
                        Una persona corrigió esta nota: {n.motivoAjuste}
                      </span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </>
  )
}

/**
 * La evaluacion del banco, en su propia banda.
 *
 * Vivia dentro de la columna derecha, en quinientos pixeles, y con cincuenta
 * preguntas eso era una tabla de tres columnas partida a martillazos al lado de
 * media pantalla vacia. La ficha y el retrato son ORIENTACION —cortos, se leen
 * una vez— y esto es el TRABAJO: se compara renglon a renglon y necesita el
 * ancho entero.
 */
function LaEvaluacionDelBanco({ fila }: { fila: FilaRanking }) {
  const evaluacion = useQuery({
    queryKey: ['panel-desglose-evaluacion', fila.postulacionId],
    queryFn: () => verDesgloseEvaluacion(fila.postulacionId),
  })

  return (
    <>
      <h3 className={estilos.tituloDetalle}>La evaluación del banco</h3>
      {evaluacion.isPending && <p className={estilos.dato}>Abriendo la evaluación…</p>}
      {evaluacion.data && <TablaDeLaEvaluacion desglose={evaluacion.data} />}
    </>
  )
}

/**
 * La evaluacion del banco, abierta por dentro. Una respuesta sin nota se
 * ensena igual: respondida y pendiente es informacion, no un hueco.
 */
function TablaDeLaEvaluacion({ desglose }: { desglose: DesgloseEvaluacion }) {
  if (desglose.estado === null) {
    return (
      <p className={estilos.dato}>
        Esta postulación no lleva evaluación del banco: la vacante se publicó con ella
        apagada.
      </p>
    )
  }

  // Las preguntas propias de la vacante (V66) se leen por criterios, con su propia cuenta:
  // la nota es la suma de los criterios, no la mezcla de cerradas y abiertas.
  if (desglose.porPuntos) {
    return <DesglosePorPuntos postulacionId={desglose.postulacionId} desglose={desglose.porPuntos} />
  }

  const sinNota = desglose.abiertas.filter((a) => a.puntaje === null).length

  return (
    <>
      <p className={estilos.dato}>
        {desglose.notaEvaluacion !== null
          ? `Nota de la evaluación: ${desglose.notaEvaluacion} sobre 100. `
          : 'Todavía sin nota de conjunto. '}
        {desglose.cerradas.preguntas > 0 &&
          `Las ${desglose.cerradas.preguntas} cerradas promedian ${desglose.cerradas.nota}.`}
        {sinNota > 0 &&
          ` ${sinNota} ${sinNota === 1 ? 'respuesta abierta espera' : 'respuestas abiertas esperan'} calificación.`}
      </p>

      {/*
        Los patrones del cuestionario completo: lo que ninguna respuesta suelta
        deja ver. No descartan a nadie —son preguntas para la conversación
        final—, así que van en ámbar y no en rojo: «lo que cambia tu decisión»,
        que es lo que ese color significa en este sistema.
      */}
      {desglose.patrones.length > 0 && (
        <ul className={estilos.patrones} role="list">
          {desglose.patrones.map((p) => (
            <li key={p.codigo}>
              <b>{p.titulo}</b>
              <span>{p.descripcion}</span>
            </li>
          ))}
        </ul>
      )}

      {desglose.abiertas.length > 0 &&
        porPilar(desglose.abiertas).map(({ pilar, respuestas }) => (
          <div key={pilar ?? 'sin-pilar'}>
            {/*
              El pilar como título de grupo. Sin él las abiertas son una lista
              plana y no se puede saber cuáles sostienen «Iniciativa».

              «Sin pilar» es un grupo normal y va al final: una pregunta puede no
              colgar de ninguno, y un banco anterior no cuelga de ninguno en
              absoluto. No es un error.
            */}
            <h4 className={estilos.subtitulo}>
              {pilar ?? 'Sin pilar asignado'}
              <span className={estilos.cuantasDelPilar}>
                {respuestas.length}{' '}
                {respuestas.length === 1 ? 'respuesta' : 'respuestas'}
              </span>
            </h4>
            <div className={tabla.envoltura}>
              <table className={`${tabla.tabla} ${estilos.tablaEvaluacion}`}>
                <thead>
                  <tr>
                    <th>Pregunta y respuesta</th>
                    <th className={estilos.celdaNota}>Nota</th>
                    <th>Lo que vio la IA</th>
                  </tr>
                </thead>
                <tbody>
                  {respuestas.map((a, i) => (
                    <tr key={i}>
                      <td className={estilos.celdaRespuesta}>
                        <b>{a.pregunta}</b>
                        <span className={estilos.respuestaDada}>{a.respuesta}</span>
                      </td>
                      <td className={tabla.cifra}>
                        {a.puntaje !== null ? `${a.puntaje}/4` : '—'}
                        {/*
                          Las cuatro se abren porque «3 de 4» sin decir cuál
                          faltó no se puede discutir con la persona.

                          ⚠️ **El puntaje NO es su conteo**, y por eso hace falta
                          la frase de abajo: «Contó un episodio» es una PUERTA
                          —sin ella el puntaje es 0 aunque las otras tres estén—,
                          y cuando falta el dato la pregunta puede recortar el
                          máximo. Un 0 con casillas marcadas es correcto, y sin
                          explicarlo parece un error de cálculo.

                          ⚠️ Vacías significa que ESE BANCO no las medía, no que
                          no se cumpliera ninguna. Por eso hay una frase en vez
                          de cuatro noes.
                        */}
                        {a.senales ? (
                          <>
                            <ul className={estilos.senales} role="list">
                              {SENALES.map(([clave, dicho]) => (
                                <li
                                  key={clave}
                                  className={
                                    a.senales![clave] ? estilos.senalSi : estilos.senalNo
                                  }
                                >
                                  {dicho}
                                </li>
                              ))}
                            </ul>
                            {/*
                              El caso que parece un fallo y no lo es: sin
                              episodio el puntaje es 0 por mucho que las otras
                              estén. Se dice solo cuando pasa.
                            */}
                            {a.puntaje === 0 && !a.senales.episodio && (
                              <span className={estilos.sinSenales}>
                                Cero porque no contó un episodio: sin eso, lo demás no
                                puntúa.
                              </span>
                            )}
                          </>
                        ) : (
                          a.puntaje !== null && (
                            <span className={estilos.sinSenales}>
                              Este banco no medía las cuatro señales
                            </span>
                          )
                        )}
                      </td>
                      <td className={estilos.celdaExplicacion}>
                        {a.explicacion ?? 'Pendiente de calificar.'}
                        {a.evidenciaCitada && (
                          <span className={estilos.evidencia}>Citó: {a.evidenciaCitada}</span>
                        )}
                        {a.motivoAjuste && (
                          <span className={estilos.evidencia}>
                            Nota ajustada a mano: {a.motivoAjuste}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {desglose.alineacion.length > 0 && (
        <>
          <h4 className={estilos.subtitulo}>Alineación personal</h4>
          <ul className={estilos.hallazgos} role="list">
            {desglose.alineacion.map((a) => (
              <li className={estilos.hallazgo} key={a.bloque}>
                <span className={`${estilos.etiqueta} ${tonoDe(a.semaforo)}`}>
                  {enPalabras(a.semaforo)}
                </span>
                <span>
                  <b>{a.bloque}</b>
                  {a.explicacion ? ` — ${a.explicacion}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/**
 * Las notas por criterio de una etapa que califica con rubrica: la prueba y
 * la simulacion comparten forma porque el backend les da la misma.
 *
 * ⚠️ **La lista sale de la RÚBRICA, no de las notas puestas.** `verNotas`
 * recorre los criterios de la rúbrica y le pega encima la nota si la hay, así
 * que un criterio sin calificar **sí aparece**, con un guion. Es lo que permite
 * ofrecerle ahí mismo el botón de calificarlo: si la lista viniera de las notas
 * guardadas, el criterio que falta seria justo el unico invisible.
 */
const autorDeLaNota = (origen: string) =>
  origen === 'AGENTE' ? 'calificó la IA' : origen === 'PERSONA' ? 'la puso una persona' : origen

/**
 * Los dos párrafos que explican la nota de la prueba.
 *
 * ⚠️ **Comparte la clave de consulta con `CriteriosDeEtapa`**, así que no pide
 * nada al servidor: la rúbrica ya está en la caché cuando esto se pinta. Si
 * alguna vez dejan de compartirla, esta ficha empieza a hacer dos peticiones
 * para la misma lista.
 *
 * ⚠️ **En una rúbrica de prueba, `puntosMaximos` ES el peso.** No hay un campo
 * de peso aparte porque no hace falta: la rúbrica está obligada a sumar 100 al
 * publicarse, así que lo que un criterio vale es lo que puede repartir. Por eso
 * se traduce a los dos campos que espera `lecturaDeLaNota` — y por eso «lo que
 * más pesa» sale de aquí sin que nadie declare cuál es el núcleo del puesto: en
 * Administrador son caja (20) y divisas (15), los dos mayores.
 */
function LecturaDeLaPrueba({ fila }: { fila: FilaRanking }) {
  const notas = useQuery({
    queryKey: ['panel-notas-prueba', fila.postulacionId],
    queryFn: () => verNotasPrueba(fila.postulacionId),
    retry: false,
  })

  // Sin rúbrica no hay nada que leer, y eso es normal: la vacante puede rendir
  // el cuestionario técnico, que se califica pregunta a pregunta y no por
  // criterios. Un párrafo ahí hablaría de una rúbrica que no existe.
  if (!notas.data || notas.data.length === 0) return null

  const { porQue, lectura } = lecturaDeLaNota(
    fila.notaEtapa,
    notas.data.map((n) => ({
      criterio: n.nombre,
      codigo: null,
      puntaje: n.puntaje,
      maximo: n.puntosMaximos,
      peso: n.puntosMaximos ?? 0,
      explicacion: n.explicacion,
      origen: n.origen,
      confianza: null,
      motivoAjuste: null,
    })),
    'PRUEBA_PUESTO',
  )

  return (
    <>
      <p className={estilos.porQueContratarlo}>
        <span>¿Por qué contratarlo?</span>
        {porQue}
      </p>
      {lectura && (
        <p className={estilos.lecturaDeLaNota}>
          <span>Lectura de la prueba</span>
          {lectura}
        </p>
      )}
    </>
  )
}

function CriteriosDeEtapa({
  titulo,
  postulacionId,
  clave,
  pedir,
  sinDatos,
  ponerNota,
  permiso,
}: {
  titulo: string
  postulacionId: number
  clave: string
  pedir: (postulacionId: number) => Promise<NotaCriterioEtapa[]>
  sinDatos: string
  /*
    Opcional a proposito, y no por comodidad. De los tres sitios que usan esta
    lista, solo la prueba y la simulacion tienen endpoint para poner la nota de
    un criterio; las metricas del periodo de validacion NO lo tienen. Poner el
    boton por defecto le daria a ese tercer bloque un boton que responde 404.
  */
  ponerNota?: (
    postulacionId: number,
    criterioId: number,
    puntaje: number,
    explicacion: string,
  ) => Promise<void>
  /** El que exige el endpoint, para traducir el 403 a algo accionable. */
  permiso?: string
}) {
  const notas = useQuery({
    queryKey: [`panel-notas-${clave}`, postulacionId],
    queryFn: () => pedir(postulacionId),
    retry: false,
  })

  return (
    <>
      <h3 className={estilos.tituloDetalle}>{titulo}</h3>
      {notas.isPending && <p className={estilos.dato}>Cargando las notas…</p>}
      {notas.isError && <p className={estilos.dato}>{leerFallo(notas.error, sinDatos)}</p>}
      {notas.data &&
        (notas.data.length === 0 ? (
          <p className={estilos.dato}>{sinDatos}</p>
        ) : (
          <ul className={estilos.criterios} role="list">
            {notas.data.map((n) => (
              <li className={estilos.criterio} key={n.criterioId}>
                <span className={estilos.notaCriterio}>
                  {n.puntaje !== null
                    ? `${n.puntaje}${n.puntosMaximos ? `/${n.puntosMaximos}` : ''}`
                    : '—'}
                </span>
                <span className={estilos.cuerpoCriterio}>
                  {/*
                    ⚠️ **El nombre y el autor van en el MISMO envoltorio.** El
                    de fuera apila en columna —la explicación debajo, y el botón
                    debajo de ella—, y en una columna un « · calificó la IA»
                    suelto se convierte en su propia línea: un separador
                    huérfano, sin nada a la izquierda que separar. Inline aquí
                    dentro, en columna ahí fuera.
                  */}
                  <span>
                    <b>{n.nombre}</b>
                    {/*
                    ⚠️ **Los dos valores son `AGENTE` y `PERSONA`**, nunca `IA`:
                    los escriben `PuentePruebaIaImpl` y `ServicioCalificacionPrueba`.
                    Comparando con `'IA'`, toda nota puesta por el agente caía en
                    el `else` y decía «ajustado a mano» — es decir, que un humano
                    tocó una nota que nadie tocó.

                    Un valor que no se conozca se enseña tal cual en vez de
                    caer en una de las dos ramas: inventarle un autor es peor
                    que no saberlo.

                    ⚠️ **`PERSONA` ya no dice «ajustado a mano».** Desde que
                    esta lista deja calificar, una nota de persona es casi
                    siempre la PRIMERA de ese criterio —la rúbrica se lo
                    reservaba— y no una corrección de nada. «La puso una
                    persona» es cierto en los dos casos; «ajustado» solo en uno.
                  */}
                    {n.origen && ` · ${autorDeLaNota(n.origen)}`}
                  </span>
                  {n.explicacion && (
                    <span className={estilos.explicacion}>{n.explicacion}</span>
                  )}
                  {ponerNota && (
                    <CalificarCriterioAMano
                      postulacionId={postulacionId}
                      criterio={n}
                      clave={clave}
                      ponerNota={ponerNota}
                      permiso={permiso}
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        ))}
    </>
  )
}

/**
 * Poner o corregir a mano la nota de UN criterio.
 *
 * ⚠️ **Es lo que faltaba para poder cerrar la nota de la etapa.** La rúbrica
 * decide criterio por criterio quién lo mira, y los que dice que los mira una
 * persona **nunca se le mandan a la IA**: en la prueba de marketing, la
 * sustentación en video son 10 de los 100 puntos y es de persona. La nota de la
 * etapa exige los seis criterios, así que sin esta caja esa prueba no se podía
 * cerrar por ninguna vía — se veía «le falta 1 de 6 criterios» y ningún botón
 * en toda la pantalla.
 *
 * ⚠️ **Pisar la nota de la IA es intencional.** El servidor sustituye lo que
 * hubiera y deja registrado quién lo cambió y con qué motivo; por eso la
 * explicación es obligatoria y por eso el aviso cambia de texto cuando el
 * criterio ya tenía nota. Que se pueda corregir un criterio de la IA es la
 * misma facultad de siempre —el permiso ya la gobierna—, solo que hasta ahora
 * no tenía dónde ejercerse.
 */
function CalificarCriterioAMano({
  postulacionId,
  criterio,
  clave,
  ponerNota,
  permiso,
}: {
  postulacionId: number
  criterio: NotaCriterioEtapa
  clave: string
  ponerNota: (
    postulacionId: number,
    criterioId: number,
    puntaje: number,
    explicacion: string,
  ) => Promise<void>
  permiso?: string
}) {
  const cache = useQueryClient()
  const [abierto, setAbierto] = useState(false)
  const [guardada, setGuardada] = useState(false)
  /*
    ⚠️ **Al cerrar, el formulario desaparece y el foco se cae al `body`.** Quien
    navega con el teclado tendría que recorrer la lista de criterios entera para
    volver a donde estaba. Se le devuelve al botón que lo abrió.
  */
  const disparador = useRef<HTMLButtonElement>(null)
  /*
    Texto y no numero: un `<input type="number">` vacio da `''`, y convertirlo a
    numero antes de tiempo transforma «todavia no escribi nada» en un 0, que es
    una nota legitima. Se valida al enviar.
  */
  const [puntaje, setPuntaje] = useState('')
  const [explicacion, setExplicacion] = useState('')
  const [fallo, setFallo] = useState<string | null>(null)

  const yaTenia = criterio.puntaje !== null
  const maximo = criterio.puntosMaximos

  const guardar = useMutation({
    mutationFn: () => ponerNota(postulacionId, criterio.criterioId, Number(puntaje), explicacion.trim()),
    onSuccess: () => {
      setFallo(null)
      setAbierto(false)
      setGuardada(true)
      setPuntaje('')
      setExplicacion('')
      // El formulario ya no existe: sin esto el foco se queda en ningún sitio.
      requestAnimationFrame(() => disparador.current?.focus())
      /*
        La misma clave que lee `NotaDeLaPrueba` para contar lo que falta. Al
        invalidarla, el «le faltan N criterios» baja solo y, cuando llega a
        cero, aparece por su cuenta el boton de calcular la nota de la etapa.
        Ese encadenado es el arreglo entero: aqui no hace falta nada mas.
      */
      cache.invalidateQueries({ queryKey: [`panel-notas-${clave}`, postulacionId] })
      cache.invalidateQueries({ queryKey: ['panel-ranking'] })
    },
    onError: (causa: unknown) => {
      if (causa instanceof ErrorApi && causa.estado === 403) {
        setFallo(
          permiso
            ? `Hace falta el permiso «${permiso}» para poner esta nota.`
            : 'No tienes permiso para poner esta nota.',
        )
        return
      }
      setFallo(causa instanceof Error ? causa.message : 'No se pudo guardar la nota.')
    },
  })

  if (!abierto) {
    return (
      <>
        {guardada && (
          <p className={estilos.guardadaCriterio} role="status">
            Nota guardada.
          </p>
        )}
      <button
        ref={disparador}
        className={estilos.calificarCriterio}
        type="button"
        onClick={() => {
          setAbierto(true)
          setFallo(null)
          setGuardada(false)
          // Se parte de lo que hay: corregir un 7 empieza en 7, no en blanco.
          setPuntaje(criterio.puntaje !== null ? String(criterio.puntaje) : '')
        }}
      >
        <span aria-hidden="true">
          {yaTenia ? 'Corregir esta nota' : 'Calificar a mano'}
        </span>
        {/*
          ⚠️ **Seis criterios, seis botones que se llaman igual.** Quien navega
          con lector de pantalla oiría «Calificar a mano» seis veces sin saber
          cuál es cuál. En la pantalla el nombre está justo encima; en el árbol
          de accesibilidad hay que ponerlo dentro.
        */}
        <span className="solo-lectores">
          {yaTenia ? 'Corregir la nota de' : 'Calificar a mano'} {criterio.nombre}
        </span>
      </button>
      </>
    )
  }

  /*
    El servidor rechaza las dos cosas con un 400, pero enterarse despues de
    escribir la explicacion entera es peor que no poder pulsar: el boton dice
    lo que falta antes de intentarlo.
  */
  const numero = Number(puntaje)
  const puntajeValido =
    puntaje.trim() !== '' &&
    Number.isFinite(numero) &&
    numero >= 0 &&
    (maximo === null || numero <= maximo)
  const listo = puntajeValido && explicacion.trim() !== ''

  return (
    <form
      className={estilos.formaCriterio}
      /*
        ⚠️ **La validación es de este componente, no del navegador.** Con `step`
        y `max` puestos, el navegador bloqueaba en silencio envíos que el botón
        había dado por buenos —un 7,05 pasa la comprobación de rango y no es
        múltiplo de 0,1— y en vez del aviso propio salía un globo del navegador.
        Dos jueces con reglas distintas es peor que uno.
      */
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (listo) guardar.mutate()
      }}
    >
      <label className={estilos.campoCriterio}>
        <span className={estilos.etiquetaCriterio}>
          Puntaje {maximo !== null ? `(0 a ${maximo})` : ''}
        </span>
        <input
          className={estilos.puntajeCriterio}
          type="number"
          inputMode="decimal"
          step="0.1"
          min={0}
          max={maximo ?? undefined}
          value={puntaje}
          onChange={(e) => setPuntaje(e.target.value)}
          autoFocus
        />
      </label>
      <label className={estilos.campoCriterio}>
        <span className={estilos.etiquetaCriterio}>
          Por qué esa nota {yaTenia && '· queda registrado como corrección'}
        </span>
        <textarea
          className={estilos.explicacionCriterio}
          value={explicacion}
          onChange={(e) => setExplicacion(e.target.value)}
          rows={3}
          placeholder="Qué viste en su entrega que justifica ese puntaje."
        />
      </label>
      <div className={estilos.accionesCriterio}>
        <button
          className={estilos.guardarCriterio}
          type="submit"
          disabled={!listo || guardar.isPending}
        >
          {guardar.isPending ? 'Guardando…' : 'Guardar la nota'}
        </button>
        <button
          className={estilos.cancelarCriterio}
          type="button"
          onClick={() => {
            setAbierto(false)
            setFallo(null)
            requestAnimationFrame(() => disparador.current?.focus())
          }}
          disabled={guardar.isPending}
        >
          Cancelar
        </button>
      </div>
      {fallo && (
        <p className={estilos.falloCriterio} role="alert">
          {fallo}
        </p>
      )}
    </form>
  )
}

/** El periodo de validacion: la cabecera del periodo y sus metricas. */
function Validacion({ postulacionId }: { postulacionId: number }) {
  // 404 mientras nadie la habilite: es lo normal antes de llegar aqui.
  const periodo = useQuery({
    queryKey: ['panel-validacion', postulacionId],
    queryFn: () => verValidacion(postulacionId),
    retry: false,
  })

  return (
    <>
      <h3 className={estilos.tituloDetalle}>El periodo de validación</h3>
      {periodo.isPending && <p className={estilos.dato}>Cargando el periodo…</p>}
      {periodo.isError && (
        <p className={estilos.dato}>
          Todavía no tiene un periodo de validación habilitado.
        </p>
      )}
      {periodo.data && (
        <p className={estilos.dato}>
          {periodo.data.dias ? `${periodo.data.dias} días` : 'Sin plazo definido'}
          {periodo.data.modalidad ? ` · ${periodo.data.modalidad}` : ''}
          {' · '}
          {periodo.data.inicioEn
            ? `del ${formatearFechaCorta(periodo.data.inicioEn)}`
            : 'sin empezar'}
          {periodo.data.finEn ? ` al ${formatearFechaCorta(periodo.data.finEn)}` : ''}
          {' · '}
          {periodo.data.estado.toLowerCase().replaceAll('_', ' ')}
        </p>
      )}
      {periodo.data && (
        <CriteriosDeEtapa
          titulo="Las métricas del periodo"
          postulacionId={postulacionId}
          clave="validacion"
          pedir={verMetricasValidacion}
          sinDatos="Sin métricas completadas todavía."
        />
      )}
    </>
  )
}

// ---------- Los requisitos indispensables ----------

function Requisitos({ vacanteId }: { vacanteId: number }) {
  const cache = useQueryClient()
  const requisitos = useQuery({
    queryKey: ['panel-requisitos', vacanteId],
    queryFn: () => listarRequisitos(vacanteId),
  })
  const [descripcion, setDescripcion] = useState('')
  const [fallo, setFallo] = useState<string | null>(null)

  const invalidar = () =>
    cache.invalidateQueries({ queryKey: ['panel-requisitos', vacanteId] })

  const alta = useMutation({
    // La regla es la descripcion misma: el backend la guarda para poder
    // explicar despues por que se cerro una postulacion.
    mutationFn: () => crearRequisito(vacanteId, descripcion.trim(), descripcion.trim()),
    onSuccess: async () => {
      setDescripcion('')
      await invalidar()
    },
    onError: (c) => setFallo(c instanceof Error ? c.message : 'No se pudo añadir.'),
  })
  const baja = useMutation({
    mutationFn: (requisitoId: number) => quitarRequisito(vacanteId, requisitoId),
    onSuccess: invalidar,
    onError: (c) => setFallo(c instanceof Error ? c.message : 'No se pudo desactivar.'),
  })

  const activos = (requisitos.data ?? []).filter((r) => r.esActivo)

  return (
    <section className={estilos.seccion}>
      <h2 className={estilos.tituloSeccion}>Requisitos indispensables</h2>
      <p className={estilos.notaRequisitos}>
        Lo único que descarta sin intervención humana: quien postule y no confirme uno,
        queda fuera en el acto. Por eso se escriben como frases que se responden con sí o
        no.
      </p>

      <ul className={estilos.requisitos} role="list">
        {activos.map((r) => (
          <li className={estilos.requisito} key={r.id}>
            <span>{r.descripcion}</span>
            <button
              className={estilos.quitarRequisito}
              type="button"
              onClick={() => baja.mutate(r.id)}
              disabled={baja.isPending}
            >
              Desactivar
            </button>
          </li>
        ))}
        {activos.length === 0 && (
          <li className={estilos.sinRequisitos}>
            No hay ninguno: nadie será descartado automáticamente.
          </li>
        )}
      </ul>

      <div className={estilos.altaRequisito}>
        <label className={estilos.campoMotivo}>
          <span>Nuevo requisito indispensable</span>
        <input
          className={estilos.entradaMotivo}
          type="text"
          placeholder="«Tengo disponibilidad para trabajar de forma híbrida en Lima.»"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
        </label>
        <button
          className={estilos.anadir}
          type="button"
          onClick={() => alta.mutate()}
          disabled={alta.isPending || descripcion.trim() === ''}
        >
          Añadir requisito
        </button>
      </div>
      {fallo && (
        <p className={estilos.avisoMalo} role="alert">
          {fallo}
        </p>
      )}
    </section>
  )
}

// ---------- Lo que hace falta para poder publicar ----------

/**
 * El banco de preguntas que va a responder quien postule a esta vacante.
 *
 * No se elige: se publica por NIVEL en Configuracion y rige para toda la
 * organizacion, asi que la vacante lo hereda del nivel de su puesto. Es la
 * misma resolucion que hace el backend en `crearAlPostular`, adelantada aqui
 * para poder decir de antemano que se va a responder y cuanto durara.
 *
 * Vive fuera de la seccion porque **la cabecera tambien lo necesita**: sin
 * banco del nivel el backend rechaza publicar, y el boton tiene que decirlo
 * antes de pulsarlo. Las dos consultas comparten `queryKey`, asi que llamarlo
 * dos veces no cuesta una peticion mas.
 */
/**
 * Si el cuestionario técnico de esta vacante está publicado.
 *
 * <p>Comparte `queryKey` con la tarjeta de estado, así que no cuesta una petición más. Y
 * distingue las tres cosas que no son lo mismo: todavía no se sabe, no se puede saber
 * —`ver_vacantes` alcanza, pero un 403 o un 500 no son un «no hay»— y no hay.
 */
function useCuestionarioPublicado(vacanteId: number) {
  const cuestionario = useQuery({
    queryKey: claveDelCuestionario(vacanteId),
    queryFn: () => verCuestionarioTecnico(vacanteId),
  })
  if (cuestionario.isPending || cuestionario.isError) {
    return null      // no se sabe: no se afirma que falte
  }
  return cuestionario.data.estado === 'PUBLICADA'
}

function useBancoDelNivel(puestoId: number | undefined, bancoFijo?: BancoFijo | null) {
  // Todos, también los desactivados (V64): una vacante conserva su puesto aunque
  // Configuración lo haya retirado de las opciones, y su nivel sigue mandando.
  const puestos = useQuery({ queryKey: ['panel-puestos-todos'], queryFn: () => listarPuestos(true) })
  const bancos = useQuery({
    queryKey: ['panel-versiones-banco'],
    queryFn: listarVersionesBanco,
  })

  const puesto = puestoId == null ? undefined : puestos.data?.find((p) => p.id === puestoId)
  const nivel = puesto?.nivelPuestoCodigo

  /*
    ⚠️ **`isError` es tan importante como `isPending`, y por motivos distintos.**
    `GET /banco-preguntas/versiones` pide `ver_banco_preguntas`, que el detalle
    de la vacante NO pide: un rol con `ver_vacantes` y sin aquel recibe un 403
    aqui. Sin esta rama, `data` llega vacio, `isPending` es falso y la pantalla
    afirmaria «no hay ningun banco publicado para este nivel» —que es mentira, y
    ademas contradice al backend, que si lo ve y deja publicar—.

    Lo mismo con el puesto: si no llega —la lista falla, o no lo trae—, la
    vacante se quedaria en «buscando» para siempre. Por eso se pide la lista con
    los desactivados, que una vacante conserva (V64).
  */
  const noSePuedeSaber =
    bancos.isError ||
    puestos.isError ||
    (puestoId != null && !puestos.isPending && puesto == null)

  /*
    Mismo desempate que el backend: `publicadaEn desc`, la mas reciente. El
    orden en que llega la lista es `creadoEn desc`, que NO es lo mismo — con dos
    publicadas del mismo nivel (situacion que el panel del banco documenta y
    avisa) el panel nombraria una y el candidato responderia la otra.
  */
  const banco = !nivel
    ? undefined
    : (bancos.data ?? [])
        .filter(
          (b) =>
            b.tipoBanco === 'NIVEL' &&
            b.estado === 'PUBLICADA' &&
            b.nivelPuestoCodigo === nivel,
        )
        .sort((a, b) => (b.publicadaEn ?? '').localeCompare(a.publicadaEn ?? ''))[0]

  /*
    ⚠️ **Una vacante vieja con el banco de RENASER lo tiene fijado (V74)**, y el
    banco de RENASER ya no sale en la lista de versiones de una empresa cliente:
    buscarlo ahi diria «no hay ningun banco publicado» sobre una vacante que si
    tiene examen. La version fija viene en el detalle y manda.
  */
  if (bancoFijo) {
    return {
      banco: { etiqueta: bancoFijo.etiqueta, minutosObjetivo: bancoFijo.minutosObjetivo },
      nivel,
      noSePuedeSaber: false,
      buscando: false,
    }
  }

  return {
    banco,
    nivel,
    noSePuedeSaber,
    buscando: !noSePuedeSaber && (puestos.isPending || bancos.isPending || !nivel),
  }
}

/**
 * La configuracion de la vacante: que responde, que prueba rinde y que pesos rigen.
 *
 * Existe porque **sin esto no se puede publicar**: el backend exige la version
 * de la prueba y —si la evaluacion del banco esta encendida— un banco publicado
 * del nivel del puesto, y rechaza la publicacion con un mensaje que, sin esta
 * pantalla, no tenia donde resolverse.
 *
 * ⚠️ **La plantilla de evaluacion ya no se elige aqui, ni se filtra, ni se
 * exige.** La resuelve el nivel desde la V44: era una pregunta con una sola
 * respuesta legal y, con las cuotas retiradas, tampoco decide que preguntas
 * caen. En su sitio hay una linea que dice que banco se va a responder.
 */
/**
 * La prueba de RENASER que una vacante vieja conserva (V74), como una opcion mas
 * del desplegable. Solo lleva lo que el desplegable lee: su id, su plantilla, su
 * numero y que esta publicada.
 */
const deLaPrestada = (prestada: PruebaPrestada): VersionPrueba =>
  ({
    id: prestada.versionId,
    plantillaPruebaId: prestada.plantillaPruebaId,
    version: prestada.version,
    estado: 'PUBLICADA',
  }) as VersionPrueba

function ConfiguracionDeLaVacante({ vacante }: { vacante: VacantePanel }) {
  const cache = useQueryClient()
  const [fallo, setFallo] = useState<string | null>(null)

  const {
    banco: bancoDelNivel,
    nivel,
    noSePuedeSaber,
    buscando: buscandoElBanco,
  } = useBancoDelNivel(vacante.puestoId, vacante.bancoFijo)
  const plantillasPrueba = useQuery({
    queryKey: ['panel-plantillas-prueba'],
    queryFn: listarPlantillasPrueba,
  })
  /*
    Las versiones de cada plantilla, ahora que el backend sabe listarlas.

    Aqui habia un rastreo que **adivinaba ids** —de ocho en ocho hasta dar con
    un hueco— porque `GET /plantillas-prueba/{id}/versiones` no existia. Ya
    existe: se pregunta plantilla por plantilla y se juntan. Cuelga de
    `plantillasPrueba` a proposito, y por eso el `enabled`: sin el, la primera
    pasada preguntaria por una lista vacia y el desplegable saldria sin
    opciones antes de que nadie lo tocara.
  */
  const idsDePlantillas = (plantillasPrueba.data ?? []).map((p) => p.id)
  const versionesPrueba = useQuery({
    queryKey: [
      'panel-versiones-prueba',
      idsDePlantillas,
      vacante.versionPlantillaPruebaId,
    ],
    /*
      ⚠️ **Se espera a que las plantillas TERMINEN, no a que acierten.** Con
      `isSuccess`, un fallo al listarlas dejaba esta consulta apagada para
      siempre: `isPending` no baja nunca, el desplegable se queda deshabilitado
      diciendo «Buscando las pruebas…», y ninguno de los tres carteles de abajo
      —que exigen `!isPending`— llega a salir. Una espera eterna sin explicar,
      que es la version silenciosa del indicador que miente. Terminando en
      error, se corre igual con la lista vacia y el cartel dice qué pasó.
    */
    enabled: !plantillasPrueba.isLoading,
    queryFn: async () => {
      const porPlantilla = await Promise.all(
        idsDePlantillas.map((id) => listarVersionesPrueba(id)),
      )
      const todas = porPlantilla.flat()

      /*
        ⚠️ **La que la vacante ya tiene puesta se busca aparte si hace falta.**
        Normalmente esta entre las de arriba: el backend valida la asignacion
        contra el mismo dueño que resuelve el listado de plantillas. Pero si esa
        resolucion cambio despues de asignarla —la empresa personalizo sus
        instrumentos—, su plantilla ya no sale en la lista y la version elegida
        no llegaria nunca. El `<select>` se quedaria sin su `<option>` y diria
        «Elige la prueba…» sobre una vacante que si tiene prueba.
      */
      const puesta = vacante.versionPlantillaPruebaId
      if (puesta === null || todas.some((v) => v.id === puesta)) return todas
      /*
        ⚠️ **Una vacante vieja que ya tenia una prueba de RENASER la conserva**
        (V74), pero las pruebas de RENASER ya no se listan ni se leen por id: esa
        version contesta 404. El detalle trae su nombre en `pruebaPrestada`, y
        con el se pinta su opcion; las demas de RENASER no se ofrecen.
      */
      const prestada = vacante.pruebaPrestada
      if (prestada && prestada.versionId === puesta) {
        return [...todas, deLaPrestada(prestada)]
      }
      const suelta = await verVersionDePrueba(puesta).catch(() => null)
      return suelta === null ? todas : [...todas, suelta.version]
    },
  })

  const refrescar = () =>
    cache.invalidateQueries({ queryKey: ['panel-vacante', vacante.id] })
  const alFallar = (c: unknown) =>
    setFallo(c instanceof Error ? c.message : 'No se pudo guardar.')

  /*
    Todos los guardados de la tuerca van en el mismo turno que la mínima y el origen de las
    preguntas: pulsar cualquiera de ellos es salir del campo de la mínima, y lo que se pulsa
    después espera a que ella se guarde en vez de adelantársele (QA-F04, QA-F05).
  */
  const prueba = useMutation({
    mutationFn: (id: number) => asignarPlantillaPrueba(vacante.id, id),
    scope: turnoDeLaVacante(vacante.id),
    onSuccess: refrescar,
    onError: alFallar,
  })
  const automatica = useMutation({
    mutationFn: (activa: boolean) => activarCalificacionAutomatica(vacante.id, activa),
    scope: turnoDeLaVacante(vacante.id),
    onSuccess: refrescar,
    onError: alFallar,
  })
  /*
    Qué se rinde en la etapa técnica, y en cuántos minutos. Van juntos en la misma
    llamada porque el backend los recibe juntos: los minutos son parte de la vara, no un
    ajuste aparte, y cambiarlos con gente dentro se frena igual que cambiar de
    instrumento.
  */
  const instrumento = useMutation({
    mutationFn: (datos: DatosDelInstrumento) => elegirInstrumentoTecnico(vacante.id, datos),
    scope: turnoDeLaVacante(vacante.id),
    onSuccess: refrescar,
    onError: alFallar,
  })


  /*
    ⚠️ `Number('')` es `0`, no `undefined`.

    Elegir la linea vacia de un desplegable mandaba un id `0` al backend, que
    contesta «not found with id: '0'» sobre una fila que nadie escogio. Volver a
    «Elige…» no es una eleccion: no se manda nada.
  */
  const alElegir = (valor: string, mutar: (id: number) => void) => {
    if (valor !== '') {
      mutar(Number(valor))
    }
  }

  /*
    Las pruebas que sirven para ESTE puesto.

    Sin filtrar, una vacante de Desarrollador web ofrecia el «Cuestionario
    tecnico · Administrador General»: elegirla es escoger una prueba de otro
    puesto sin que nada avise. Es la misma razon por la que el banco lo fija el
    nivel y no se elige.

    ⚠️ **Una plantilla con `puestoId` null es generica y vale para cualquiera**,
    asi que se queda: filtrarla fuera dejaria sin opciones a casi toda vacante.
  */
  /*
    Las que se pueden elegir de verdad: publicadas.

    Antes no se sabia —el rastreo por ids no traia el estado— y el desplegable
    ofrecia borradores que el backend rechaza con un 409 («Esa version todavia
    esta en borrador»). Ahora el estado llega, y el cartel de mas abajo ya
    decia lo que hay que hacer con ellas: «falta crear y publicar una version».
  */
  const versionesUsables = (versionesPrueba.data ?? []).filter(
    (v) => v.estado === 'PUBLICADA' || v.id === vacante.versionPlantillaPruebaId,
  )

  const pruebasDelPuesto = versionesUsables.filter((v) => {
    /*
      ⚠️ **La que la vacante YA tiene puesta no se filtra nunca.** El backend
      no valida el puesto al asignarla, asi que existen asignaciones cruzadas
      legitimas; escondiendola, el `<select>` no encontraria su `<option>` y
      diria «Elige la prueba…» sobre una vacante que si tiene prueba elegida.
    */
    if (v.id === vacante.versionPlantillaPruebaId) return true
    const suyo = plantillasPrueba.data?.find((p) => p.id === v.plantillaPruebaId)
    return suyo == null || suyo.puestoId == null || suyo.puestoId === vacante.puestoId
  })

  const nombreDePlantillaPrueba = (plantillaPruebaId: number) =>
    plantillasPrueba.data?.find((p) => p.id === plantillaPruebaId)?.nombre ??
    (vacante.pruebaPrestada?.plantillaPruebaId === plantillaPruebaId
      ? vacante.pruebaPrestada.nombre
      : `Plantilla ${plantillaPruebaId}`)

  // La misma regla que el boton de publicar, y por eso mira lo mismo: el banco en vez de
  // la plantilla de evaluacion, y el instrumento que la vacante eligio para su etapa
  // tecnica. Si las dos se separan, el boton y el cartel se contradicen en la misma
  // pantalla — que es como se descubrio la vez anterior.
  const cuestionarioPublicado = useCuestionarioPublicado(vacante.id)
  const preguntasListas = usePreguntasListas(vacante)
  const pruebaLista = usePruebaLista(vacante)
  const laSuya = rindeLaPruebaPropia(vacante)
  // Sin la prueba del puesto en su recorrido (V95), ni se exige ni se configura.
  const conPrueba = tieneEtapa(vacante, ETAPA_PRUEBA)
  const listaParaPublicar =
    (!vacante.aplicaEvaluacion ||
      (vacante.origenPreguntas === 'VACANTE' ? preguntasListas === true : bancoDelNivel != null)) &&
    (!conPrueba ||
      (laSuya
        ? pruebaLista === true
        : vacante.instrumentoEtapaTecnica === 'CUESTIONARIO_TECNICO'
          ? cuestionarioPublicado === true
          : vacante.versionPlantillaPruebaId !== null))

  return (
    <section className={estilos.seccion}>
      <h2 className={estilos.tituloSeccion}>Qué responderá quien postule</h2>

      {vacante.estado === 'BORRADOR' && listaParaPublicar && (
        <p className={estilos.listaParaPublicar} role="status">
          Todo listo: ya se puede publicar.
        </p>
      )}

      <div className={estilos.configuracion}>
        {/* El recorrido de la vacante (V95): va primero, porque de él depende lo demás. */}
        <EtapasDeLaVacante vacante={vacante} alGuardar={refrescar} alFallar={alFallar} />

        <fieldset className={estilos.grupoConfiguracion}>
          <legend>Cómo avanza esta vacante</legend>
          <label className={estilos.ajuste}>
            <span className={estilos.etiquetaAjuste}>Calificar y avanzar sola</span>
            <span className={estilos.interruptor}>
              <input
                type="checkbox"
                checked={vacante.calificacionAutomatica}
                onChange={(e) => automatica.mutate(e.target.checked)}
                disabled={automatica.isPending}
              />
              {/* Nombra la etapa que sigue al Perfil en ESTE recorrido (V95). */}
              {textoDelPase(vacante)}
            </span>
          </label>
          {/*
            La nota mínima del pase (V72), debajo del interruptor del que depende: apagado,
            no hace nada y por eso se ve desactivada. Se habilita con el permiso del pase
            (`puedeConfigurarElPase`, el mismo que exige la API al interruptor), y su error sale
            en el mismo aviso, al pie de la configuración.
          */}
          <NotaMinimaDelPase vacante={vacante} alGuardar={refrescar} alFallar={setFallo} />
        </fieldset>

        <fieldset className={estilos.grupoConfiguracion}>
          <legend>Las preguntas del Perfil Integral</legend>
        <OrigenDeLasPreguntas vacante={vacante} alCambiar={refrescar} alFallar={alFallar} />

        {/*
          Qué banco responderá quien postule. **Es una línea, no un desplegable**,
          y eso es el cambio: aquí se elegía la plantilla de evaluación, una
          pregunta obligatoria para publicar que solo tenía una respuesta legal
          —hay una publicada por nivel, y el backend rechazaba las de otro—. Y
          desde que se retiraron las cuotas, la plantilla ni siquiera decide qué
          preguntas caen: el examen es el banco entero del nivel.

          Lo que faltaba no era elegir mejor, era decir qué va a pasar. Antes la
          pantalla nombraba «el cuestionario del banco» sin decir cuál, así que
          quien publicaba una vacante no tenía forma de saber qué se iba a
          responder ni cuánto duraría.
        */}
        {vacante.aplicaEvaluacion && vacante.origenPreguntas !== 'VACANTE' && (
          <div className={estilos.ajuste}>
            <span className={estilos.etiquetaAjuste}>
              Qué evaluación responderá{nivel ? ` · nivel ${nivel}` : ''}
            </span>
            {noSePuedeSaber ? (
              /*
                No se dice ni que hay banco ni que no lo hay: no se sabe. La
                causa mas comun es un permiso —`ver_banco_preguntas` no viene
                con `ver_vacantes`— y afirmar cualquiera de las dos cosas
                contradiria al backend, que si lo ve.
              */
              <span className={estilos.ayudaAjuste} role="status">
                No se pudo averiguar qué banco le toca a este nivel. Publicar seguirá
                funcionando si lo hay: quien decide es el backend. Suele faltar el permiso
                para ver el banco de preguntas.
              </span>
            ) : buscandoElBanco ? (
              <p className={estilos.bancoQueRige} role="status">
                Buscando el banco de este nivel…
              </p>
            ) : bancoDelNivel ? (
              <>
                <p className={estilos.bancoQueRige}>{bancoDelNivel.etiqueta}</p>
                {/*
                  ⚠️ `typeof … === 'number'`, no `!== null`. El campo nacio en la V44,
                  asi que un backend anterior NO LO MANDA y llega `undefined`: con un
                  `!== null` eso cae en la otra rama y pinta «undefined minutos» en la
                  cara de quien publica la vacante. Lo encontro el e2e contra un backend
                  sin la migracion, que es exactamente lo que pasa mientras el portal va
                  por delante en un despliegue.
                */}
                <span className={estilos.ayudaAjuste}>
                  {typeof bancoDelNivel.minutosObjetivo === 'number'
                    ? `${bancoDelNivel.minutosObjetivo} minutos. Lo fija el nivel del puesto: para cambiarlo se publica otra versión en Configuración.`
                    : 'Lo fija el nivel del puesto. Para cambiarlo se publica otra versión en Configuración.'}
                </span>
              </>
            ) : (
              /*
                Ámbar y no rojo: nadie se ha equivocado, pero cambia lo que se
                puede hacer ahora. Es lo que impide publicar, así que dice dónde
                se arregla y cuál es la otra salida.
              */
              <p className={estilos.pista} role="status">
                No hay ningún banco publicado para este nivel, así que la vacante no se puede
                publicar todavía. Se publica uno en Configuración, o se apaga la evaluación aquí
                arriba{/* Sin la prueba en su recorrido (V95), no hay prueba con la que bastar. */}
                {conPrueba ? ' y basta con la prueba del puesto.' : '.'}
              </p>
            )}
          </div>
        )}

        </fieldset>
        {conPrueba && (
        <fieldset className={estilos.grupoConfiguracion}>
          <legend>Prueba técnica</legend>
        {/* Una vacante nueva (V67): sin nada que elegir, el estado y «Armar la prueba». */}
        {laSuya && <PruebaDeLaVacante vacante={vacante} />}
        {!laSuya && (
        <>
        <label className={`${estilos.ajuste} ${estilos.instrumentoTecnico}`}>
          <span className={estilos.etiquetaAjuste}>Qué rendirá en la etapa técnica</span>
          <select
            className={estilos.eleccion}
            value={vacante.instrumentoEtapaTecnica}
            onChange={(e) =>
              instrumento.mutate({
                instrumento: e.target.value as InstrumentoTecnico,
                minutos: vacante.minutosEtapaTecnica,
              })
            }
            disabled={instrumento.isPending}
          >
            <option value="PLANTILLA">Prueba del puesto existente</option>
            <option value="CUESTIONARIO_TECNICO">
              Cuestionario técnico con IA
            </option>
          </select>
          <span className={estilos.ayudaAjuste}>
            {vacante.instrumentoEtapaTecnica === 'CUESTIONARIO_TECNICO'
              ? 'Preguntas escritas para este puesto y esta empresa, a partir de lo que cuente el dueño. Se contestan escribiendo: aquí no se entrega ningún archivo.'
              : 'Un problema nuevo que resolver, con su enunciado y lo que hay que entregar. Se elige abajo.'}
          </span>
        </label>



        {/* Todo lo que no sea el cuestionario es la prueba del puesto, incluido un campo
            que no llegara: `PLANTILLA` es el valor por defecto del servidor, y esconder
            los dos desplegables dejaría la vacante sin forma de configurarse. */}
        {vacante.instrumentoEtapaTecnica !== 'CUESTIONARIO_TECNICO' && (
        <label className={estilos.ajuste}>
          <span className={estilos.etiquetaAjuste}>Qué prueba del puesto rendirá</span>
          <select
            className={estilos.eleccion}
            value={vacante.versionPlantillaPruebaId ?? ''}
            onChange={(e) => alElegir(e.target.value, prueba.mutate)}
            disabled={prueba.isPending || versionesPrueba.isPending}
          >
            <option value="">
              {versionesPrueba.isPending ? 'Buscando las pruebas…' : 'Elige la prueba…'}
            </option>
            {pruebasDelPuesto.map((v) => (
              <option value={v.id} key={v.id}>
                {nombreDePlantillaPrueba(v.plantillaPruebaId)} · v{v.version}
              </option>
            ))}
          </select>
          {/*
            Un desplegable con una sola linea y esa vacia no dice nada: quien lo
            abre no sabe si el panel sigue cargando, si le falta permiso o si de
            verdad no hay ninguna prueba escrita. Y como esta eleccion es
            obligatoria para publicar, quedarse callado aqui es dejar la vacante
            atascada sin explicar en que. Las plantillas SI se listan de verdad,
            asi que se puede distinguir «no hay ninguna prueba» de «hay
            plantillas pero ninguna version que se pueda usar».
          */}
          {!versionesPrueba.isPending && pruebasDelPuesto.length === 0 && (
            <span className={estilos.ayudaAjuste} role="status">
              {/* ⚠️ El fallo va primero: sin esta rama, no poder leer las pruebas
                  se contaba como que no hay ninguna, y mandaba a escribir una
                  que a lo mejor ya existe. */}
              {plantillasPrueba.isError
                ? 'No se pudieron cargar las pruebas del puesto, así que no hay ninguna que ofrecer aquí. Puede ser un problema de permiso o del servidor: al recargar se vuelve a intentar.'
                : (plantillasPrueba.data ?? []).length === 0
                ? 'No hay ninguna prueba escrita todavía, y sin una la vacante no se puede publicar.'
                : versionesUsables.length === 0
                  ? `Hay ${(plantillasPrueba.data ?? []).length} prueba(s) escritas, pero ninguna con una versión publicada que se pueda usar aquí. Falta terminar y publicar una versión.`
                  : 'Ninguna de las pruebas escritas es de este puesto. Hace falta una para él, o una genérica que valga para cualquiera. Sin ella la vacante no se puede publicar.'}
              {/* Sin enlace: la pantalla «Pruebas» donde se escribían se retiró
                  (spec fuga-del-catalogo-de-preguntas). Queda la explicación. */}
            </span>
          )}
        </label>
        )}

        {/* El `id` es el destino del enlace «Ajustar los minutos →» de «Plazos
            de la prueba»: con el cuestionario tecnico no hay fecha que fijar y
            el tiempo se cambia aqui, unas lineas mas arriba en la misma pagina. */}
        <label className={estilos.ajuste} id="tiempo-de-la-etapa-tecnica">
          <span className={estilos.etiquetaAjuste}>Cuánto tiempo tendrá</span>
          <MinutosDeLaEtapa vacante={vacante} alGuardar={instrumento.mutate}
                            guardando={instrumento.isPending} />
        </label>
        </>
        )}
        </fieldset>
        )}
        <fieldset className={estilos.grupoConfiguracion}>
          <legend>Pesos de la decisión</legend>
          {/* Con candidatos dentro también: recalcula a todos tras confirmar (V74). */}
          <PesosDeLaDecision vacante={vacante} alFallar={alFallar} />
        </fieldset>
      </div>

      {/*
        La prueba tecnica del puesto —la ficha del dueño y el cuestionario que
        redacta la IA— es de esta misma familia, lo que se le pide a quien
        postule, pero no cabe en un desplegable: tiene su pagina. Aqui queda el
        estado y el enlace. No entra en `leFalta` ni en `listaParaPublicar`: el
        servidor no lo exige para publicar la vacante.
      */}
      {/* La vacante nueva (V67) no tiene la tarjeta de la ficha y el cuestionario. */}
      {conPrueba && !laSuya && <EstadoDeLaPruebaTecnica vacanteId={vacante.id} />}

      {/*
        Fuera de la rejilla de los tres desplegables, y no como un cuarto: una
        fecha con su motivo, sus dos acciones y lo que contesta el servidor no
        cabe en una celda hecha para un `select` de una linea. Y no lleva `key`
        ni se remonta al refrescar la vacante: las cifras de a quien alcanzo el
        cambio viven en su estado, y remontarlo las borraria justo despues de
        pulsar.
      */}
      {/*
        Tres casos en los que el control NO se ofrece, y uno en el que se ofrece
        distinto. Los cuatro salen de lo que contesta el backend, comprobado
        llamandolo y no leyendo el codigo:

        - **Vacante cerrada**: 409 «Una vacante cerrada no se edita».
        - **Cuestionario tecnico**: 409 explicando que su etapa tecnica no se
          cierra con una fecha — su plazo son los minutos de la vacante, que se
          ajustan aqui mismo, unas lineas mas arriba.
        - **Sin version de prueba elegida**: 409 «Esta vacante no rinde una
          prueba del puesto…».

        ⚠️ **La regla vieja escondia tambien la CRONOMETRADA**, que sí admite
        fecha: desde que empezar se queda con el plazo que caiga antes entre el
        reloj y la fecha de la convocatoria, las dos conviven. Esconderlo dejaba
        sin forma de decir «nadie sigue después del domingo» en las pruebas que
        mas lo necesitan.

        En los tres primeros se dice por que en vez de esconderlo sin mas: un
        hueco callado en la pantalla que ordena la prueba se lee como que falta
        una pieza del panel. Y el desplegable se abre igual, porque es donde
        quien busca la fecha va a mirar.
      */}
      {/* La prueba del editor (V68) lleva su fecha límite en su configuración: aquí no sale. */}
      {conPrueba && !laSuya && (
        <details className={estilos.plazosPlegables}>
          <summary>Plazos de la prueba</summary>
          {vacante.estado === 'CERRADA' ? (
            <p className={estilos.ayudaAjuste}>
              La vacante está cerrada, así que su prueba ya no admite una fecha nueva.
            </p>
          ) : vacante.instrumentoEtapaTecnica === 'CUESTIONARIO_TECNICO' ? (
            <p className={estilos.ayudaAjuste}>
              {typeof vacante.minutosPruebaVigentes === 'number'
                ? `Esta vacante rinde el cuestionario técnico: cada persona tiene ${vacante.minutosPruebaVigentes} minutos desde que lo abre, así que no se cierra con una fecha.`
                : 'Esta vacante rinde el cuestionario técnico: cada persona tiene los minutos que rijan desde que lo abre, así que no se cierra con una fecha.'}{' '}
              <a href="#tiempo-de-la-etapa-tecnica">Ajustar los minutos →</a>
            </p>
          ) : vacante.versionPlantillaPruebaId === null ? (
            <p className={estilos.ayudaAjuste}>
              Para fijar cuándo cierra la prueba hay que elegir antes cuál rendirá, aquí
              arriba en «Qué prueba del puesto rendirá»: el plazo se cuenta sobre la versión
              de la plantilla.
            </p>
          ) : (
            <CierreDeLaVacante vacante={vacante} alGuardar={refrescar} />
          )}
        </details>
      )}

      {fallo && (
        <p className={estilos.avisoMalo} role="alert">
          {fallo}
        </p>
      )}
    </section>
  )
}

/**
 * Cuánto tiempo tiene el candidato en la etapa técnica.
 *
 * ⚠️ **Con un botón, no al escribir.** Cada tecla en un campo numérico es un valor
 * distinto —`4`, `45`, `450`— y guardar al vuelo mandaría los tres; peor aún, el servidor
 * frena el cambio cuando alguien ya empezó, así que cada tecla sería un 409 en la cara de
 * quien escribe.
 *
 * Vacío es un valor: significa «el que traiga el instrumento elegido», y es lo que tienen
 * todas las vacantes que existían antes de esto.
 *
 * ⚠️ **El suelo son cinco minutos, no uno.** Este número manda sobre el reloj del
 * instrumento —hasta convierte una prueba de plazo abierto en cronometrada—, así que un uno
 * es una prueba que el servidor entrega sola sesenta segundos después de que el candidato la
 * abra. El mismo suelo lo valida el backend, y aquí se dice antes de intentarlo.
 */
/** El suelo del reloj de la etapa técnica. El mismo que valida el backend. */
const MINIMO = 5

function MinutosDeLaEtapa({
  vacante,
  alGuardar,
  guardando,
}: {
  vacante: VacantePanel
  alGuardar: (datos: DatosDelInstrumento) => void
  guardando: boolean
}) {
  const guardados = vacante.minutosEtapaTecnica
  const [escrito, setEscrito] = useState(guardados === null ? '' : String(guardados))
  useEffect(() => {
    setEscrito(guardados === null ? '' : String(guardados))
  }, [guardados])

  const limpio = escrito.trim()
  const comoNumero = limpio === '' ? null : Number(limpio)
  const valido = comoNumero === null || (Number.isInteger(comoNumero) && comoNumero >= MINIMO)
  const cambio = comoNumero !== guardados

  return (
    <>
      <span className={estilos.filaMinutos}>
        <input
          className={estilos.eleccion}
          type="number"
          min={MINIMO}
          inputMode="numeric"
          value={escrito}
          placeholder="El del instrumento"
          onChange={(e) => setEscrito(e.target.value)}
          disabled={guardando}
        />
        {cambio && valido && (
          <button
            className={estilos.guardarMinutos}
            type="button"
            onClick={() =>
              alGuardar({
                instrumento: vacante.instrumentoEtapaTecnica,
                minutos: comoNumero,
              })
            }
            disabled={guardando}
          >
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        )}
      </span>
      {/*
        Tres frases y no una, porque el campo dice tres cosas distintas.

        La de en blanco ya estaba y sigue siendo cierta para los dos instrumentos. La del
        número escrito es nueva y es el arreglo: antes este campo no hacía nada con la prueba
        del puesto, y ahora manda sobre el reloj de la plantilla —incluso sobre una de plazo
        abierto, que pasa a contar minutos—. Quien lo escribe tiene que saberlo aquí, no
        descubrirlo por lo que le pase al candidato.
      */}
      <span className={estilos.ayudaAjuste}>
        {!valido
          ? `Los minutos son un número entero de ${MINIMO} o más, o se deja vacío.`
          : comoNumero === null
            ? 'En blanco, rige el tiempo que traiga el instrumento elegido. El reloj de cada candidato arranca cuando abre su prueba, no antes.'
            : 'Este tiempo manda sobre el que traiga el instrumento elegido. El reloj de cada candidato arranca cuando abre su prueba, no antes.'}
      </span>
    </>
  )
}
