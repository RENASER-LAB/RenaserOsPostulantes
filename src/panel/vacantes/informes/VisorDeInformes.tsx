import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  RUTA_DE_LA_ETAPA,
  descargarInforme,
  descargarInformesDeLaVacante,
  descargarInformesDelPostulante,
  guardarArchivo,
  verInforme,
  verInformesDelPostulante,
  verVisorDeLaVacante,
  type CelularDelVisor,
  type CodigoDeEtapa,
  type EstadoDeUnInforme,
  type EtapaDelInforme,
  type PostulanteDelVisor,
} from '@/panel/api/informes'
import { ErrorApi } from '@/panel/api/cliente'
import { verCatalogos, verFicha, verRanking, verVacante } from '@/panel/api/panel'
import type { FilaRanking } from '@/panel/api/tipos'
import { rutas } from '@/rutas'
import {
  IconoAnterior,
  IconoDeEnlace,
  IconoDescargar,
  IconoDocumento,
  IconoLapiz,
  IconoLupa,
  IconoReloj,
  IconoSiguiente,
  IconoTelefono,
  IconoWhatsapp,
} from '@/ui/Iconos'
import piezas from '@/estilos/piezas.module.css'
import { ETAPA_FIJA, ETAPA_PRUEBA, terminoSuRecorrido, tieneEtapa } from '../etapasDeLaVacante'
import { nombreDelGrupo, rotuloCortoDelGrupo } from '../ranking'
import { BarraDeLaSeleccion } from '../BarraDeLaSeleccion'
import { DescartarPostulacion } from '../DescartarPostulacion'
import { BotonInformeGeneral } from '../informe-general/BotonInformeGeneral'
import estilosVacante from '../Vacante.module.css'
import { CuerpoDelInforme } from './CuerpoDelInforme'
import estilos from './Visor.module.css'

const ROTULO: Record<CodigoDeEtapa, string> = { CV: 'CV', EVALUACION: 'Evaluación', PRUEBA: 'Prueba' }
const ETAPA_DE_LA_RUTA: Record<EtapaDelInforme, CodigoDeEtapa> = {
  cv: 'CV',
  evaluacion: 'EVALUACION',
  prueba: 'PRUEBA',
}
/** La pestaña del ranking donde vive cada informe: «Abrir ficha» lleva ahí. */
const PESTANA_DE_LA_FICHA: Record<CodigoDeEtapa, string> = {
  CV: 'PERFIL_INTEGRAL',
  EVALUACION: 'PERFIL_INTEGRAL',
  PRUEBA: 'PRUEBA_PUESTO',
}

const redondear = (n: number | null) => (n == null ? '—' : String(Math.round(n)))

/**
 * El visor de informes de una vacante (paso 1b de la spec informe-pdf-por-etapa).
 *
 * A la izquierda, los postulantes —en el orden de su nota ponderada, el mismo del informe
 * general; quienes todavía no la tienen, debajo—, con buscador, sus tres notas y su grupo; a
 * la derecha, el informe del elegido en sus tres pestañas. Se pasa de uno a otro sin recargar
 * la página, y quién y qué pestaña van en la dirección para que la ficha pueda abrir aquí a
 * una persona.
 *
 * Una vacante sin la prueba del puesto en su recorrido (V95, AC-16) no tiene informe de la
 * prueba: el servidor la ordena por la nota del Perfil Integral —mientras nadie tenga nota en
 * una etapa posterior—, y la pantalla lo dice así, sin la columna de la prueba y con dos informes por persona. Si la vacante no se puede leer,
 * se pinta como siempre, con la prueba.
 *
 * **Aquí se descarta** (12/12/2026): a la persona abierta, y a varias marcadas en la lista, con
 * las mismas piezas que la ficha y el ranking. Avanzar, contratar, ajustar notas, calificar con
 * IA, los plazos de la prueba y el historial siguen en la ficha: «Abrir ficha» lleva a ella.
 *
 * El visor no trae estado ni permisos de nadie: la persona abierta los toma de su ficha
 * (`panel-ficha`) y la lista, de la tanda del ranking (`panel-ranking` del Perfil Integral, la
 * misma consulta que la pantalla de la vacante, que trae a todas). Sin ellos no hay botones
 * ni casillas.
 */
export function VisorDeInformes() {
  const { id = '' } = useParams()
  const vacanteId = Number(id)
  const [query, setQuery] = useSearchParams()
  const [busqueda, setBusqueda] = useState('')
  const [preparando, setPreparando] = useState(false)
  const [descargando, setDescargando] = useState<'PDF' | 'TRES' | null>(null)
  const [aviso, setAviso] = useState<{ texto: string; fallo: boolean } | null>(null)

  const visor = useQuery({
    queryKey: ['panel-visor-informes', vacanteId],
    queryFn: () => verVisorDeLaVacante(vacanteId),
    enabled: Number.isFinite(vacanteId),
  })
  // El recorrido de la vacante: la misma consulta que la pantalla de la vacante, ya en caché
  // si se llega desde ella.
  const vacante = useQuery({
    queryKey: ['panel-vacante', vacanteId],
    queryFn: () => verVacante(vacanteId),
    enabled: Number.isFinite(vacanteId),
  })
  const tienePrueba = tieneEtapa(vacante.data, ETAPA_PRUEBA)
  const cuantosInformes = tienePrueba ? 3 : 2
  const postulantes = useMemo(() => visor.data?.postulantes ?? [], [visor.data])
  // Sin prueba ordena la nota del Perfil Integral, hasta que alguien tiene nota en una etapa posterior.
  const porPonderada = tienePrueba || visor.data?.masAllaDeLaPrueba === true
  const pedido = Number(query.get('postulante'))
  const actual: PostulanteDelVisor | undefined =
    postulantes.find((p) => p.postulacionId === pedido) ?? postulantes[0]
  const indice = actual ? postulantes.indexOf(actual) : -1
  const cache = useQueryClient()

  /*
    De dónde sale lo que el visor no trae. La ficha de la persona abierta, con sus permisos;
    el catálogo, para `esFinal`; y la tanda del ranking, para el estado y el permiso de mover
    de cada fila de la lista. Las tres con la misma clave que la ficha y el ranking: si se
    llega desde la vacante ya están en caché.
  */
  const catalogos = useQuery({ queryKey: ['panel-catalogos'], queryFn: verCatalogos })
  const ranking = useQuery({
    queryKey: ['panel-ranking', vacanteId, ETAPA_FIJA],
    queryFn: () => verRanking(vacanteId, ETAPA_FIJA),
    enabled: Number.isFinite(vacanteId),
  })
  const ficha = useQuery({
    queryKey: ['panel-ficha', actual?.postulacionId],
    queryFn: () => verFicha(actual!.postulacionId),
    enabled: actual != null,
  })
  const filaDe = useMemo(
    () => new Map<number, FilaRanking>((ranking.data?.filas ?? []).map((f) => [f.postulacionId, f])),
    [ranking.data],
  )
  // ⚠️ `undefined` mientras no hay catálogo: no se sabe si terminó, y entonces no se ofrece nada.
  const catalogo = catalogos.isSuccess ? catalogos.data : undefined
  /*
    Casillas solo con el permiso de mover (de la tanda, como en el ranking) y con el catálogo
    a mano. Una persona se puede marcar si la tanda la trae y no ha terminado su recorrido.
  */
  const conCasillas = ranking.data?.puedeMoverPostulacion === true && catalogo !== undefined
  const marcable = (id: number) => {
    const fila = filaDe.get(id)
    return conCasillas && fila !== undefined && terminoSuRecorrido(fila.estado, catalogo) === false
  }
  const [marcados, setMarcados] = useState<ReadonlySet<number>>(() => new Set())
  const [motivoLote, setMotivoLote] = useState('')
  const [actualizando, setActualizando] = useState(false)
  const [resultadoLote, setResultadoLote] = useState<string | null>(null)
  const [loteConFallos, setLoteConFallos] = useState(false)
  /*
    Al descartar a la persona abierta se abre otra en el mismo sitio. Con la página bajada —en
    el teléfono, siempre— ni el aviso ni el nombre nuevo se veían, y quedaban los mismos botones
    sobre otra persona: se sube hasta el aviso. `nearest`: si ya se ve, no se mueve nada.
  */
  const lineaDeAviso = useRef<HTMLParagraphElement>(null)
  const [decididas, setDecididas] = useState(0)
  useEffect(() => {
    if (decididas > 0) lineaDeAviso.current?.scrollIntoView?.({ block: 'nearest' })
  }, [decididas])
  // Un 403 no es un fallo: es que el rol no llega, y entonces no se ofrece nada y ya.
  const sinCargar = [ficha, catalogos, ranking].filter(
    (c) => c.isError && !(c.error instanceof ErrorApi && c.error.estado === 403),
  )

  const estados = useQuery({
    queryKey: ['panel-informes', actual?.postulacionId],
    queryFn: () => verInformesDelPostulante(actual!.postulacionId),
    enabled: actual != null,
    refetchInterval: (consulta) =>
      consulta.state.data?.informes.some((i) => i.motivo === 'La IA está calificando') ? 15_000 : false,
  })
  const deLasEtapas: EstadoDeUnInforme[] = estados.data?.informes ?? []
  const rutaPedida = query.get('etapa') as EtapaDelInforme | null
  const etapaPedida = rutaPedida && ETAPA_DE_LA_RUTA[rutaPedida]
  const pestana: CodigoDeEtapa | undefined =
    deLasEtapas.find((e) => e.etapa === etapaPedida && e.disponible)?.etapa ??
    deLasEtapas.find((e) => e.disponible)?.etapa ??
    deLasEtapas[0]?.etapa
  const estadoDeLaPestana = deLasEtapas.find((e) => e.etapa === pestana)

  const informe = useQuery({
    queryKey: ['panel-informe', actual?.postulacionId, pestana],
    queryFn: () => verInforme(actual!.postulacionId, RUTA_DE_LA_ETAPA[pestana!]),
    enabled: actual != null && pestana != null && estadoDeLaPestana?.disponible === true,
    // Mientras el redactor escribe, se vuelve a pedir: los textos llegan sin recargar.
    refetchInterval: (consulta) => (consulta.state.data?.textosEnCamino ? 20_000 : false),
  })

  const filtrados = postulantes.filter((p) =>
    p.candidato.toLocaleLowerCase('es').includes(busqueda.trim().toLocaleLowerCase('es')),
  )
  /*
    ⚠️ **Lo que cuenta es lo que se VE**, como en el ranking: una marca que el buscador esconde
    se conserva pero no cuenta en los botones, y la barra lo dice. Y quien ya terminó —o dejó de
    venir en la tanda— se cae de la cuenta aunque siga marcado.
  */
  const marcadasVisibles = filtrados.filter((p) => marcados.has(p.postulacionId) && marcable(p.postulacionId))
  const fueraDeVista = postulantes
    .filter((p) => marcados.has(p.postulacionId) && marcable(p.postulacionId) && !filtrados.includes(p))
    .map((p) => p.postulacionId)

  function alternar(id: number) {
    setMarcados((antes) => {
      const nuevos = new Set(antes)
      if (nuevos.has(id)) nuevos.delete(id)
      else nuevos.add(id)
      return nuevos
    })
  }

  /**
   * Volver a pedir lo que cambia al descartar: lo mismo que invalida la ficha (su ficha, su
   * historial, el ranking) y lo del visor (la lista, sus informes) más el anillo de la vacante.
   */
  async function refrescarTrasDescartar(ids: number[]) {
    await Promise.all([
      cache.invalidateQueries({ queryKey: ['panel-ranking'] }),
      cache.invalidateQueries({ queryKey: ['panel-visor-informes', vacanteId] }),
      cache.invalidateQueries({ queryKey: ['panel-embudo', vacanteId] }),
      ...ids.flatMap((id) => [
        cache.invalidateQueries({ queryKey: ['panel-ficha', id] }),
        cache.invalidateQueries({ queryKey: ['panel-historial', id] }),
        cache.invalidateQueries({ queryKey: ['panel-informes', id] }),
      ]),
    ])
  }

  /**
   * Tras descartar a la persona abierta: se pasa a la siguiente que siga en proceso,
   * entre las que deja ver el buscador, y se dice qué pasó, porque su cabecera se va.
   */
  function trasDescartarALaAbierta(texto: string) {
    if (!actual) return
    const decidida = actual.postulacionId
    const despues = postulantes.slice(indice + 1).find((p) => {
      const fila = filaDe.get(p.postulacionId)
      return filtrados.includes(p) && !(fila && terminoSuRecorrido(fila.estado, catalogo))
    })
    if (despues) elegir(despues.postulacionId)
    setAviso({ texto, fallo: false })
    setDecididas((n) => n + 1)
    setMarcados((antes) => {
      if (!antes.has(decidida)) return antes
      const quedan = new Set(antes)
      quedan.delete(decidida)
      return quedan
    })
    void refrescarTrasDescartar([decidida])
  }

  function elegir(postulacionId: number, etapa?: CodigoDeEtapa) {
    const siguiente = new URLSearchParams(query)
    siguiente.set('postulante', String(postulacionId))
    if (etapa) siguiente.set('etapa', RUTA_DE_LA_ETAPA[etapa])
    setQuery(siguiente, { replace: true })
    setAviso(null)
  }

  async function descargarPdf() {
    if (!actual || !pestana) return
    setDescargando('PDF')
    setAviso(null)
    try {
      guardarArchivo(await descargarInforme(actual.postulacionId, RUTA_DE_LA_ETAPA[pestana]), 'Informe.pdf')
    } catch (causa) {
      setAviso({ texto: causa instanceof Error ? causa.message : 'No pudimos preparar el PDF.', fallo: true })
    } finally {
      setDescargando(null)
    }
  }

  async function descargarSusTres() {
    if (!actual) return
    setDescargando('TRES')
    setAviso(null)
    try {
      guardarArchivo(await descargarInformesDelPostulante(actual.postulacionId), 'Informes.zip')
      const faltan = deLasEtapas.filter((e) => !e.disponible)
      setAviso({
        texto: faltan.length
          ? `Se descargaron sus informes. Falta ${faltan
              .map((e) => `${ROTULO[e.etapa]} (${(e.motivo ?? '').toLowerCase()})`)
              .join(', ')}.`
          : `Se descargaron sus ${cuantosInformes} informes.`,
        fallo: false,
      })
    } catch (causa) {
      setAviso({ texto: causa instanceof Error ? causa.message : 'No pudimos preparar el .zip.', fallo: true })
    } finally {
      setDescargando(null)
    }
  }

  async function descargarLaVacante() {
    setPreparando(true)
    try {
      guardarArchivo(await descargarInformesDeLaVacante(vacanteId), 'Informes de la vacante.zip')
      setAviso({ texto: 'Listo: se descargaron los informes de toda la vacante.', fallo: false })
    } catch (causa) {
      setAviso({
        texto: causa instanceof Error ? causa.message : 'No pudimos preparar los informes de la vacante.',
        fallo: true,
      })
    } finally {
      setPreparando(false)
    }
  }

  // Se espera también al recorrido: sin él, la columna de la prueba salía y se iba.
  if (visor.isPending || vacante.isPending) {
    return <div className={estilosVacante.pagina}>Cargando los informes…</div>
  }
  if (visor.isError) {
    return (
      <div className={estilosVacante.pagina}>
        <Link className={piezas.volver} to={rutas.adminVacante(vacanteId)}>
          ← Volver a la vacante
        </Link>
        <p role="alert">{visor.error instanceof Error ? visor.error.message : 'No pudimos abrir los informes.'}</p>
      </div>
    )
  }

  const anterior = indice > 0 ? postulantes[indice - 1] : undefined
  const siguiente = indice >= 0 && indice < postulantes.length - 1 ? postulantes[indice + 1] : undefined
  const posicion = indice >= 0 ? `${indice + 1} de ${postulantes.length}` : `0 de ${postulantes.length}`

  // La persona abierta, por su ficha: estado, permisos, pretensión y por qué espera.
  const datos = actual && ficha.data?.id === actual.postulacionId ? ficha.data : undefined
  const yaTermino = datos ? terminoSuRecorrido(datos.estado, catalogo) : undefined
  const puedeDescartarla = datos?.puedeMoverPostulacion === true && yaTermino === false

  return (
    <div className={estilosVacante.pagina}>
      <Link className={piezas.volver} to={rutas.adminVacante(vacanteId)}>
        ← Volver a la vacante
      </Link>

      <header className={estilosVacante.cabecera}>
        <div>
          <p className={estilos.etiqueta}>Visor de informes</p>
          <h1>{visor.data.vacante ?? 'Vacante'}</h1>
          {visor.data.puesto && <p className={estilosVacante.datosVacante}>{visor.data.puesto}</p>}
        </div>
        <div className={estilos.cabeceraAcciones}>
          <div className={estilos.deLaVacante}>
            <button
              type="button"
              className={piezas.secundario}
              disabled={preparando || postulantes.length === 0}
              onClick={() => void descargarLaVacante()}
            >
              <IconoDescargar tamano={16} />
              &nbsp;{preparando ? 'Preparando…' : 'Descargar los de toda la vacante'}
            </button>
            <BotonInformeGeneral vacanteId={vacanteId} />
          </div>
          <span className={estilos.cuantos}>
            {postulantes.length} {postulantes.length === 1 ? 'postulante' : 'postulantes'}, ordenados por{' '}
            {porPonderada ? 'nota ponderada' : 'la nota del Perfil Integral'}
          </span>
        </div>
      </header>

      {aviso && (
        <p ref={lineaDeAviso} role="status" className={aviso.fallo ? estilos.estadoFallo : estilos.estado}>
          {aviso.texto}
        </p>
      )}

      {sinCargar.length > 0 && (
        <p role="alert" className={estilos.estadoFallo}>
          No pudimos cargar lo necesario para descartar desde aquí.{' '}
          <button
            type="button"
            className={estilos.reintentar}
            onClick={() => sinCargar.forEach((c) => void c.refetch())}
          >
            Reintentar
          </button>
        </p>
      )}

      {postulantes.length === 0 ? (
        <p className={estilos.vacio}>Esta vacante todavía no tiene postulantes.</p>
      ) : (
        <div className={estilos.cuerpo}>
          <div className={estilos.barraMovil}>
            <button
              type="button"
              className={estilos.flecha}
              aria-label="Postulante anterior"
              disabled={!anterior}
              onClick={() => anterior && elegir(anterior.postulacionId)}
            >
              <IconoAnterior tamano={18} />
            </button>
            <select
              className={estilos.selector}
              aria-label="Elegir postulante"
              value={actual?.postulacionId ?? ''}
              onChange={(e) => elegir(Number(e.target.value))}
            >
              {postulantes.map((p, i) => (
                <option key={p.postulacionId} value={p.postulacionId}>
                  {i + 1} de {postulantes.length} · {p.candidato}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={estilos.flecha}
              aria-label="Postulante siguiente"
              disabled={!siguiente}
              onClick={() => siguiente && elegir(siguiente.postulacionId)}
            >
              <IconoSiguiente tamano={18} />
            </button>
          </div>

          <aside
            className={[
              estilos.lista,
              tienePrueba ? '' : estilos.listaSinPrueba,
              conCasillas ? estilos.listaConCasillas : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label="Postulantes de la vacante"
          >
            <div className={estilos.listaCabeza}>
              <div className={estilos.entreDos}>
                <span className={estilos.etiqueta}>Postulantes</span>
                <span className={estilos.meta}>{postulantes.length}</span>
              </div>
              <label className={estilos.buscador}>
                <IconoLupa tamano={16} />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre"
                  aria-label="Buscar postulante"
                />
              </label>
              <div className={estilos.columnas} aria-hidden="true">
                <span>#</span>
                <span>Nombre</span>
                <span className={estilos.numero}>CV</span>
                <span className={estilos.numero}>Eva</span>
                {tienePrueba && <span className={estilos.numero}>Pru</span>}
              </div>
            </div>
            <div>
              {filtrados.map((p) => {
                const deLaTanda = filaDe.get(p.postulacionId)
                const termino = deLaTanda ? terminoSuRecorrido(deLaTanda.estado, catalogo) : undefined
                return (
                <div key={p.postulacionId} className={p === actual ? estilos.renglonActual : estilos.renglon}>
                {conCasillas &&
                  (marcable(p.postulacionId) ? (
                    <input
                      type="checkbox"
                      className={estilos.casilla}
                      checked={marcados.has(p.postulacionId)}
                      onChange={() => alternar(p.postulacionId)}
                      aria-label={`Marcar a ${p.candidato}`}
                    />
                  ) : (
                    <span className={estilos.casillaVacia} aria-hidden="true" />
                  ))}
                <button
                  type="button"
                  className={estilos.fila}
                  aria-current={p === actual ? 'true' : undefined}
                  onClick={() => elegir(p.postulacionId)}
                >
                  <span className={estilos.puesto}>{p.puesto}</span>
                  <span className={estilos.nombreFila}>
                    <span style={{ fontWeight: p === actual ? 550 : 400 }}>{p.candidato}</span>
                    {/*
                      El ponderado va en la línea del grupo y no en una columna: la lista
                      mide ~300 px y una cuarta cifra partía los nombres en tres líneas.
                    */}
                    {(p.grupo || p.ponderado != null || termino) && (
                      <span className={estilos.lineaGrupo}>
                        {/* Quien ya terminó sigue en la lista si el backend lo trae: se dice cómo acabó. */}
                        {termino && deLaTanda && <span className={estilos.terminado}>{deLaTanda.estadoNombre}</span>}
                        {p.grupo && (
                          <span className={estilosVacante.grupo} title={nombreDelGrupo(p.grupo) ?? undefined}>
                            {rotuloCortoDelGrupo(p.grupo)}
                          </span>
                        )}
                        {p.ponderado != null && (
                          <span
                            className={estilos.ponderado}
                            title={`Ponderado ${redondear(p.ponderado)}: con él se ordena la lista · CV ${redondear(p.notaCv)} · EVA ${redondear(p.notaEvaluacion)}${tienePrueba ? ` · PRU ${redondear(p.notaPrueba)}` : ''}`}
                          >
                            Pond. {redondear(p.ponderado)}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                  <span className={estilos.numero} aria-label={`CV ${redondear(p.notaCv)}`}>
                    {redondear(p.notaCv)}
                  </span>
                  <span className={estilos.numero} aria-label={`Evaluación ${redondear(p.notaEvaluacion)}`}>
                    {redondear(p.notaEvaluacion)}
                  </span>
                  {tienePrueba && (
                    <span className={estilos.numero} aria-label={`Prueba ${redondear(p.notaPrueba)}`}>
                      {redondear(p.notaPrueba)}
                    </span>
                  )}
                </button>
                </div>
                )
              })}
              {filtrados.length === 0 && (
                <div className={estilos.ninguno}>Ningún postulante se llama «{busqueda}».</div>
              )}
            </div>
          </aside>

          <div className={estilos.principal}>
            {actual && (
              <section className={estilos.tarjeta} aria-label="Postulante">
                <div className={`${estilos.entreDos} ${estilos.ocultaEnMovil}`}>
                  <span className={estilos.etiqueta}>
                    Puesto {actual.puesto} de {postulantes.length}
                  </span>
                  <div className={estilos.navegar}>
                    <button
                      type="button"
                      className={piezas.secundario}
                      disabled={!anterior}
                      onClick={() => anterior && elegir(anterior.postulacionId)}
                    >
                      ← Anterior
                    </button>
                    <span className={estilos.posicion}>{posicion}</span>
                    <button
                      type="button"
                      className={piezas.secundario}
                      disabled={!siguiente}
                      onClick={() => siguiente && elegir(siguiente.postulacionId)}
                    >
                      Siguiente →
                    </button>
                  </div>
                </div>

                <div className={estilos.quien}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <h2 className={estilos.nombre}>{actual.candidato}</h2>
                      {actual.grupo && (
                        <span className={estilosVacante.grupo}>{nombreDelGrupo(actual.grupo)}</span>
                      )}
                    </div>
                    <div className={estilos.enlaces}>
                      {visor.data.vacante && <span>{visor.data.vacante}</span>}
                      {/* Currículum, luego el celular y después las redes. */}
                      {(informe.data?.enlaces ?? [])
                        .filter((e) => e.tipo === 'CV')
                        .map((e) => (
                          <a key={e.url} href={e.url} target="_blank" rel="noreferrer">
                            <IconoDocumento tamano={16} />
                            Currículum
                          </a>
                        ))}
                      {actual.celular && <Celular celular={actual.celular} />}
                      {(informe.data?.enlaces ?? [])
                        .filter((e) => e.tipo !== 'CV')
                        .map((e) => (
                          <a key={e.url} href={e.url} target="_blank" rel="noreferrer">
                            <IconoDeEnlace tipo={e.tipo} tamano={16} />
                            {e.rotulo}
                          </a>
                        ))}
                      {pestana && (
                        <Link
                          className={estilos.abrirFichaMovil}
                          to={rutas.adminFichaEnLaVacante(vacanteId, actual.postulacionId, PESTANA_DE_LA_FICHA[pestana])}
                        >
                          ✎ Abrir ficha
                        </Link>
                      )}
                    </div>
                    {/*
                      Lo que pidió, o por qué no hay nada que enseñar (con `ver_pretension`; sin
                      él, el motivo lo dice), y por qué espera en «por confirmar» (V72). Los
                      mismos textos que la ficha: aquí también se decide.
                    */}
                    {datos &&
                      (datos.pretensionDeclarada ? (
                        <p className={estilos.pretension}>
                          Pretensión salarial: <b>{datos.pretensionDeclarada}</b> al mes
                        </p>
                      ) : (
                        datos.porQueSinPretension && (
                          <p className={estilos.notaDeLaPersona}>{datos.porQueSinPretension}</p>
                        )
                      ))}
                  </div>
                  <div className={estilos.acciones}>
                    {pestana && (
                      <Link
                        className={`${piezas.secundario} ${estilos.ocultaEnMovil}`}
                        aria-label="Abrir la ficha para avanzar, contratar, ajustar notas o ver su historial"
                        to={rutas.adminFichaEnLaVacante(vacanteId, actual.postulacionId, PESTANA_DE_LA_FICHA[pestana])}
                      >
                        <IconoLapiz tamano={16} />
                        &nbsp;Abrir ficha
                      </Link>
                    )}
                    <button
                      type="button"
                      className={piezas.acentoMenor}
                      disabled={!estadoDeLaPestana?.disponible || descargando !== null}
                      onClick={() => void descargarPdf()}
                    >
                      <IconoDescargar tamano={16} />
                      &nbsp;{descargando === 'PDF' ? 'Generando…' : 'Descargar PDF'}
                    </button>
                    <button
                      type="button"
                      className={piezas.secundario}
                      disabled={!deLasEtapas.some((e) => e.disponible) || descargando !== null}
                      onClick={() => void descargarSusTres()}
                    >
                      {descargando === 'TRES' ? 'Preparando…' : `Descargar sus ${cuantosInformes} informes`}
                    </button>
                  </div>
                </div>

                {/*
                  Descartar, junto a la lectura: aquí el informe ya está leído, así que va en la
                  cabecera y no al final (la regla de la ficha es para quien todavía no ha leído).
                */}
                {datos && (
                  <div className={estilos.decision} key={datos.id}>
                    <div className={estilos.situacion}>
                      <span className={estilos.estadoPersona}>{datos.estadoNombre}</span>
                      {yaTermino && datos.estado !== 'CONTRATADO' && (
                        <p className={estilos.notaDeLaPersona}>
                          {datos.puedeReabrir
                            ? 'Se cerró por un requisito sin marcar: puedes reabrirla desde su ficha.'
                            : 'Ya terminó su recorrido: no queda nada que decidir.'}
                        </p>
                      )}
                      {datos.porQueEsperaElPase && <p className={estilos.notaDeLaPersona}>{datos.porQueEsperaElPase}</p>}
                    </div>
                    {puedeDescartarla && (
                      <div className={estilos.botonesDecision} role="group" aria-label={`Decidir sobre ${datos.candidato}`}>
                        <DescartarPostulacion
                          postulacionId={datos.id}
                          candidato={datos.candidato}
                          yaTermino={yaTermino}
                          puedeMover={datos.puedeMoverPostulacion}
                          modalEnElCuerpo
                          resultadoFuera
                          alDescartar={(avisado) =>
                            trasDescartarALaAbierta(
                              avisado
                                ? `Descartada. A ${datos.candidato} ya le salió el correo.`
                                : `Descartada, sin avisar a ${datos.candidato}. Queda anotado en su historial.`,
                            )
                          }
                        />
                      </div>
                    )}
                  </div>
                )}

                <div role="tablist" aria-label="Informe" className={estilos.pestanasInforme}>
                  {deLasEtapas.map((e) => {
                    const activa = e.etapa === pestana
                    const clase = !e.disponible ? estilos.pestanaApagada : activa ? estilos.pestanaActiva : estilos.pestana
                    return (
                      <button
                        key={e.etapa}
                        type="button"
                        role="tab"
                        aria-selected={activa}
                        aria-disabled={!e.disponible}
                        title={e.disponible ? undefined : (e.motivo ?? undefined)}
                        className={clase}
                        onClick={() => e.disponible && elegir(actual.postulacionId, e.etapa)}
                      >
                        <span>{ROTULO[e.etapa]}</span>
                        <span className={estilos.notaPestana}>{e.disponible ? redondear(e.nota) : ''}</span>
                        {!e.disponible && <IconoReloj tamano={14} />}
                      </button>
                    )
                  })}
                </div>
                {deLasEtapas
                  .filter((e) => !e.disponible)
                  .map((e) => (
                    <span key={e.etapa} className={estilos.porQue}>
                      {ROTULO[e.etapa]}: {e.motivo}
                    </span>
                  ))}
              </section>
            )}

            {estados.isError && (
              <p role="alert" className={estilos.estadoFallo}>
                {estados.error instanceof Error ? estados.error.message : 'No pudimos leer sus informes.'}
              </p>
            )}
            {informe.isPending && estadoDeLaPestana?.disponible && <p className={estilos.meta}>Armando el informe…</p>}
            {informe.isError && (
              <p role="alert" className={estilos.estadoFallo}>
                {informe.error instanceof Error ? informe.error.message : 'No pudimos armar el informe.'}
              </p>
            )}
            {informe.data && estadoDeLaPestana?.disponible && <CuerpoDelInforme informe={informe.data} />}
          </div>
        </div>
      )}

      {/*
        La barra de lo marcado, la misma del ranking sin «Avanzar»: motivo opcional, «Descartar…» (que abre su ventana con los nombres) y «Soltar selección». Pegada abajo
        mientras se lee; en el teléfono no sale, porque allí no hay casillas.
      */}
      <div className={estilos.barraDelLote}>
        <BarraDeLaSeleccion
          marcadas={marcadasVisibles.map((p) => ({ postulacionId: p.postulacionId, candidato: p.candidato }))}
          fueraDeVista={fueraDeVista.length}
          motivo={motivoLote}
          alCambiarMotivo={setMotivoLote}
          avanzando={false}
          alAvanzar={() => {}}
          puedeAvanzar={false}
          puedeDescartar={conCasillas}
          alTerminarDescarte={(dicho, conFallos) => {
            const ids = marcadasVisibles.map((p) => p.postulacionId)
            setMarcados(new Set())
            setMotivoLote('')
            setLoteConFallos(conFallos)
            setResultadoLote(dicho)
            setActualizando(true)
            void refrescarTrasDescartar(ids).finally(() => setActualizando(false))
          }}
          alSoltarOcultas={() =>
            setMarcados((antes) => {
              const quedan = new Set(antes)
              for (const id of fueraDeVista) quedan.delete(id)
              return quedan
            })
          }
          alSoltarTodo={() => setMarcados(new Set())}
          resultado={resultadoLote}
          conFallos={loteConFallos}
          actualizando={actualizando}
          alCerrarResultado={() => setResultadoLote(null)}
          modalEnElCuerpo
        />
      </div>
    </div>
  )
}

/**
 * El celular del candidato, en la fila de enlaces de la cabecera: «☎ 987 654 321» para
 * llamar y, si es un celular peruano, «WhatsApp» para abrir la conversación en otra pestaña.
 * Lo arma el backend (el de su cuenta o, si no tiene, el del CV); aquí solo se pinta, y solo
 * si los enlaces son los que se esperan.
 */
function Celular({ celular }: { celular: CelularDelVisor }) {
  const llamar = celular.llamar.startsWith('tel:') ? celular.llamar : null
  const whatsapp = celular.whatsapp?.startsWith('https://wa.me/') ? celular.whatsapp : null
  return (
    <>
      {llamar ? (
        <a href={llamar} aria-label={`Llamar al ${celular.texto}`}>
          <IconoTelefono tamano={16} />
          {celular.texto}
        </a>
      ) : (
        <span>
          <IconoTelefono tamano={16} /> {celular.texto}
        </span>
      )}
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Escribir por WhatsApp al ${celular.texto}`}>
          <IconoWhatsapp tamano={16} />
          WhatsApp
        </a>
      )}
    </>
  )
}
