/**
 * La lista de vacantes del panel: el resumen, los filtros y una fila por vacante
 * con su anillo de postulantes.
 *
 * Cada fila dice tres cosas sin entrar: cuánta gente tiene (el número del
 * anillo), por dónde va (el anillo partido por etapa y una casilla por cada
 * etapa de SU recorrido, en su orden —V95—) y si hay algo que el equipo tiene
 * que mirar (el arco y la etiqueta verdes). Al pasar por una casilla se resalta
 * su tramo del anillo. Cada etapa lleva su color en cualquier recorrido.
 *
 * ⚠️ **Es una tabla aunque no lo parezca.** Lleva `role="table"`, `row`, `cell`
 * y `columnheader` sobre una rejilla: quien usa lector de pantalla recorre
 * vacantes por columnas igual que antes, y las pruebas y los e2e que buscan una
 * fila por su texto siguen funcionando. La cabecera se esconde a la vista, no al
 * lector.
 *
 * Los números salen de `GET /vacantes/{id}/embudo`, uno por fila, repartidos en
 * `repartoDelEmbudo.ts`. Lo que la fila puede hacer (editar, archivar,
 * eliminar) lo pinta quien la usa, porque los modales viven allí.
 */

import { Fragment, useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ConteoEmbudo, VacantePanel } from '../api/tipos'
import { rutas } from '@/rutas'
import { ETAPAS_PANEL } from './ranking'
import { RECORRIDO_DE_SIEMPRE, recorridoDe, tieneEtapa } from './etapasDeLaVacante'
import { plazoDePostulacion, plazoDePrueba } from './plazosDeLaFila'
import {
  etapasDeLaFila,
  repartoDelEmbudo,
  tramosDelAnillo,
  type RepartoDelEmbudo,
} from './repartoDelEmbudo'
import estilos from './ListaDeVacantes.module.css'

/** Nombres cortos de las etapas: la casilla es estrecha. */
const NOMBRE_CORTO: Record<string, string> = {
  PERFIL_INTEGRAL: 'Perfil',
  PRUEBA_PUESTO: 'Prueba',
  SIMULACION: 'Simulación',
  VALIDACION: 'Validación',
  DECISION: 'Decisión',
}
const nombreCorto = (i: number) => {
  const etapa = ETAPAS_PANEL[i]!
  return NOMBRE_CORTO[etapa.codigo] ?? etapa.nombre
}

/** La Decisión: «En decisión» solo cuenta en las vacantes que la tienen. */
const DECISION = ETAPAS_PANEL.findIndex((e) => e.codigo === 'DECISION')

const ESTADO: Record<string, string> = {
  PUBLICADA: 'Publicada',
  BORRADOR: 'Borrador',
  CERRADA: 'Cerrada',
}

type Filtro = 'TODAS' | 'PUBLICADA' | 'BORRADOR' | 'CERRADA'
const FILTROS: { codigo: Filtro; nombre: string }[] = [
  { codigo: 'TODAS', nombre: 'Todas' },
  { codigo: 'PUBLICADA', nombre: 'Publicadas' },
  { codigo: 'BORRADOR', nombre: 'Borradores' },
  { codigo: 'CERRADA', nombre: 'Cerradas' },
]

const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios)

/** Sin tildes ni mayúsculas: «tecnico» encuentra «Técnico». */
const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** «2 jul 2026»: cabe en una línea junto al estado y la ciudad. */
const fechaBreve = (fecha: string) =>
  new Date(fecha)
    .toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace('.', '')

const movimientoReducido = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

/** El número sube desde cero cuando llega; con movimiento reducido, quieto. */
function Cifra({ valor }: { valor: number }) {
  const [visto, setVisto] = useState(() => (movimientoReducido() ? valor : 0))
  useEffect(() => {
    if (movimientoReducido() || valor === 0) {
      setVisto(valor)
      return
    }
    let marco = 0
    const inicio = performance.now()
    const paso = (t: number) => {
      const p = Math.min(1, (t - inicio) / 400)
      setVisto(Math.round(valor * (1 - Math.pow(1 - p, 3))))
      if (p < 1) marco = requestAnimationFrame(paso)
    }
    marco = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(marco)
  }, [valor])
  return <>{visto}</>
}

interface ConteoDeLaFila {
  reparto: RepartoDelEmbudo | null
  cargando: boolean
}

interface Props {
  vacantes: VacantePanel[]
  /** El embudo de cada vacante, en el mismo orden que `vacantes`. */
  embudos: { data?: ConteoEmbudo; isPending: boolean }[]
  /** Lo que dice la columna «Evaluación». */
  evaluacionDe: (v: VacantePanel) => ReactNode
  /** Los botones de editar, archivar y eliminar de la fila. */
  accionesDe: (v: VacantePanel) => ReactNode
  /**
   * El estado de la fila cuando se puede cambiar desde aquí (publicar o cerrar),
   * o `null` para dejar la etiqueta quieta. Sin la función, siempre quieta: la
   * lista de archivadas no cambia el estado de nada.
   */
  estadoDe?: (v: VacantePanel, etiqueta: ReactNode) => ReactNode
}

/** El punto y el nombre del estado: la etiqueta quieta, o lo que va dentro del botón. */
export function EtiquetaDelEstado({ estado }: { estado: string }) {
  return (
    <>
      <i aria-hidden="true" />
      {ESTADO[estado] ?? estado}
    </>
  )
}

export function ListaDeVacantes({ vacantes, embudos, evaluacionDe, accionesDe, estadoDe }: Props) {
  const [filtro, setFiltro] = useState<Filtro>('TODAS')
  const [busqueda, setBusqueda] = useState('')
  const idBusqueda = useId()

  const conteos = useMemo(
    () =>
      new Map<number, ConteoDeLaFila>(
        vacantes.map((v, i) => {
          const e = embudos[i]
          return [
            v.id,
            { reparto: e?.data ? repartoDelEmbudo(e.data) : null, cargando: e?.isPending ?? true },
          ]
        }),
      ),
    [vacantes, embudos],
  )

  const cuantasPor = (codigo: Filtro) =>
    codigo === 'TODAS' ? vacantes.length : vacantes.filter((v) => v.estado === codigo).length

  // Los recorridos de la lista, para la leyenda y «En decisión». Sin vacantes,
  // las de siempre: no hay recorrido con el que comparar.
  const recorridos = useMemo(
    () => (vacantes.length ? vacantes.map((v) => recorridoDe(v)) : [RECORRIDO_DE_SIEMPRE]),
    [vacantes],
  )

  const visibles = vacantes.filter(
    (v) =>
      (filtro === 'TODAS' || v.estado === filtro) &&
      normalizar(v.titulo).includes(normalizar(busqueda.trim())),
  )

  return (
    <div className={estilos.lista}>
      <Resumen vacantes={vacantes} conteos={conteos} recorridos={recorridos} />

      <div className={estilos.barra}>
        <div className={estilos.filtros} role="group" aria-label="Qué vacantes ver">
          {FILTROS.map((f) => (
            <button
              key={f.codigo}
              type="button"
              className={estilos.filtro}
              aria-pressed={filtro === f.codigo}
              onClick={() => setFiltro(f.codigo)}
            >
              {f.nombre}
              <span className={estilos.cuantas}>{cuantasPor(f.codigo)}</span>
            </button>
          ))}
        </div>
        <label className={estilos.buscar} htmlFor={idBusqueda}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
          <span className={estilos.oculto}>Buscar una vacante por su nombre</span>
          <input
            id={idBusqueda}
            type="search"
            placeholder="Buscar vacante"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </label>
      </div>

      <Leyenda recorridos={recorridos} />

      <div className={estilos.tabla} role="table" aria-label="Vacantes">
        <div className={estilos.cabecera} role="rowgroup">
          <div className={estilos.filaCabecera} role="row">
            <span role="columnheader" className={estilos.oculto}>
              Postulantes
            </span>
            <span role="columnheader" style={{ gridArea: 'titulo' }}>
              Vacante
            </span>
            <span role="columnheader" className={estilos.oculto}>
              Estado
            </span>
            <span role="columnheader" style={{ gridArea: 'etapas' }}>
              Dónde está cada persona
            </span>
            <span role="columnheader" className={estilos.oculto}>
              Evaluación
            </span>
            <span role="columnheader" className={estilos.oculto}>
              Acciones
            </span>
          </div>
        </div>

        <div role="rowgroup">
          {visibles.map((v, i) => (
            <Fila
              key={v.id}
              vacante={v}
              orden={i}
              conteo={conteos.get(v.id)!}
              evaluacion={evaluacionDe(v)}
              acciones={accionesDe(v)}
              estado={estadoDe?.(v, <EtiquetaDelEstado estado={v.estado} />) ?? null}
            />
          ))}
        </div>

        {vacantes.length === 0 && (
          <div className={estilos.vacio} role="row">
            <p role="cell">Todavía no hay vacantes. Crea la primera con el botón de arriba.</p>
          </div>
        )}
        {vacantes.length > 0 && visibles.length === 0 && (
          <div className={estilos.vacio} role="row">
            <p role="cell">
              Ninguna vacante coincide.{' '}
              <button
                type="button"
                className={estilos.limpiar}
                onClick={() => {
                  setFiltro('TODAS')
                  setBusqueda('')
                }}
              >
                Ver todas
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- El resumen de arriba ----------

function Resumen({
  vacantes,
  conteos,
  recorridos,
}: {
  vacantes: VacantePanel[]
  conteos: Map<number, ConteoDeLaFila>
  /** El recorrido de cada vacante, en el mismo orden que `vacantes`. */
  recorridos: readonly (readonly string[])[]
}) {
  const todos = [...conteos.values()]
  const listos = todos.length > 0 && todos.every((c) => !c.cargando)
  const suma = (f: (r: RepartoDelEmbudo) => number) =>
    todos.reduce((s, c) => s + (c.reparto ? f(c.reparto) : 0), 0)
  const postulantes = suma((r) => r.total)
  const porRevisar = suma((r) => r.porRevisar)
  // Solo las vacantes con Decisión en su recorrido; si ninguna la tiene, el dato no sale.
  const conDecision = recorridos.some((r) => r.includes('DECISION'))
  const enDecision = vacantes.reduce(
    (s, v, i) =>
      recorridos[i]?.includes('DECISION')
        ? s + (conteos.get(v.id)?.reparto?.porEtapa[DECISION] ?? 0)
        : s,
    0,
  )
  const publicadas = vacantes.filter((v) => v.estado === 'PUBLICADA').length

  const cifra = (n: number) => (listos ? <Cifra valor={n} /> : '—')

  return (
    <dl className={estilos.resumen} style={{ '--datos': conDecision ? 4 : 3 } as CSSProperties}>
      <div className={estilos.dato}>
        <dt>Postulantes</dt>
        <dd>{cifra(postulantes)}</dd>
        <span>en proceso, en todas las vacantes</span>
      </div>
      <div className={`${estilos.dato} ${porRevisar > 0 ? estilos.datoVerde : ''}`}>
        <dt>
          Esperan tu decisión
          {listos && porRevisar > 0 && <span className={estilos.latido} aria-hidden="true" />}
        </dt>
        <dd>{cifra(porRevisar)}</dd>
        <span>para seguir en su proceso</span>
      </div>
      <div className={estilos.dato}>
        <dt>Publicadas</dt>
        <dd>
          <Cifra valor={publicadas} />
        </dd>
        <span>
          de {vacantes.length} {plural(vacantes.length, 'vacante', 'vacantes')}
        </span>
      </div>
      {conDecision && (
        <div className={estilos.dato}>
          <dt>En decisión</dt>
          <dd>{cifra(enDecision)}</dd>
          <span>llegaron a la última etapa</span>
        </div>
      )}
    </dl>
  )
}

/** Los colores de las etapas que usa alguna vacante de la lista, en el orden del catálogo. */
function Leyenda({ recorridos }: { recorridos: readonly (readonly string[])[] }) {
  const enUso = ETAPAS_PANEL.flatMap((e, i) =>
    recorridos.some((r) => r.includes(e.codigo)) ? [i] : [],
  )
  return (
    <div className={estilos.leyenda} aria-hidden="true">
      {enUso.map((i) => (
        <span key={ETAPAS_PANEL[i]!.codigo}>
          <i data-etapa={i} />
          {nombreCorto(i)}
        </span>
      ))}
      <span>
        <i className={estilos.aroVerde} />
        Esperan tu decisión
      </span>
    </div>
  )
}

// ---------- Una vacante ----------

function Fila({
  vacante: v,
  orden,
  conteo,
  evaluacion,
  acciones,
  estado,
}: {
  vacante: VacantePanel
  orden: number
  conteo: ConteoDeLaFila
  evaluacion: ReactNode
  acciones: ReactNode
  /** El estado con su menú, o `null` para la etiqueta quieta. */
  estado: ReactNode
}) {
  const [resaltada, setResaltada] = useState<number | null>(null)
  const { reparto, cargando } = conteo
  // Las etapas de SU recorrido, en su orden (V95), como índices de ETAPAS_PANEL.
  const etapas = useMemo(() => etapasDeLaFila(recorridoDe(v), reparto), [v, reparto])
  const plazos = [plazoDePostulacion(v), plazoDePrueba(v, tieneEtapa(v, 'PRUEBA_PUESTO'))].filter(
    (p) => p !== null,
  )
  // Con un plazo en rojo la cuenta va en horas: se rehace cada minuto para que no se quede atrás.
  const hayUrgencia = plazos.some((p) => p.urge)
  const [, alMinuto] = useState(0)
  useEffect(() => {
    if (!hayUrgencia) return
    const id = setInterval(() => alMinuto((n) => n + 1), 60_000)
    return () => clearInterval(id)
  }, [hayUrgencia])

  return (
    <div
      className={estilos.fila}
      role="row"
      style={{ '--orden': orden } as CSSProperties}
      data-resaltada={resaltada ?? undefined}
    >
      <div role="cell" style={{ gridArea: 'anillo' }}>
        <Anillo
          vacante={v}
          reparto={reparto}
          etapas={etapas}
          cargando={cargando}
          resaltada={resaltada}
        />
      </div>

      <div role="cell" className={estilos.titulo} style={{ gridArea: 'titulo' }}>
        {v.titulo}
      </div>

      <div role="cell" className={estilos.meta} style={{ gridArea: 'meta' }}>
        {estado ?? (
          <span className={estilos.estado} data-estado={v.estado}>
            <EtiquetaDelEstado estado={v.estado} />
          </span>
        )}
        {v.ciudad?.nombre && <span>{v.ciudad.nombre}</span>}
        {v.publicadaEn && <span>Desde el {fechaBreve(v.publicadaEn)}</span>}
        {plazos.length > 0 && (
          <span className={estilos.plazos}>
            {plazos.map((p) => (
              <span key={p.texto} className={p.urge ? estilos.urge : undefined}>
                {/* Solo se parte en el «·»: «en 2» y «días» nunca en líneas distintas. */}
                {/*
                  El espacio va FUERA del trozo sin corte: dentro, no queda ningún sitio
                  donde partir y a 390 px «en 12 días» se salía de la tarjeta.
                */}
                {p.texto.split(' · ').map((trozo, i) => (
                  <Fragment key={i}>
                    {i > 0 && ' '}
                    <span className={estilos.sinCorte}>
                      {i > 0 && '· '}
                      {trozo}
                    </span>
                  </Fragment>
                ))}
              </span>
            ))}
          </span>
        )}
      </div>

      <div role="cell" className={estilos.celdaEtapas} style={{ gridArea: 'etapas' }}>
        {cargando ? (
          <span className={estilos.etapasCargando} aria-label="Contando postulantes" />
        ) : !reparto ? (
          <span className={estilos.apoyo}>No se pudo contar a los postulantes.</span>
        ) : reparto.total === 0 ? (
          <span className={estilos.apoyo}>
            {v.estado === 'BORRADOR'
              ? 'Publícala para empezar a recibir postulantes.'
              : reparto.terminadas > 0
                ? 'Nadie sigue en proceso.'
                : 'Todavía nadie postuló.'}
          </span>
        ) : (
          <>
            <ul
              className={estilos.etapas}
              aria-label="Postulantes por etapa"
              data-dos-filas={etapas.length > 3 ? true : undefined}
              style={
                {
                  '--casillas': etapas.length,
                  '--casillas-movil': Math.min(etapas.length, 3),
                } as CSSProperties
              }
            >
              {etapas.map((i) => (
                <li
                  key={ETAPAS_PANEL[i]!.codigo}
                  className={estilos.etapa}
                  data-etapa={i}
                  data-vacia={reparto.porEtapa[i] ? undefined : true}
                  onMouseEnter={() => setResaltada(i)}
                  onMouseLeave={() => setResaltada(null)}
                  title={ETAPAS_PANEL[i]!.nombre}
                >
                  <span>
                    <i aria-hidden="true" />
                    {nombreCorto(i)}
                  </span>
                  <b>{reparto.porEtapa[i]}</b>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div role="cell" className={estilos.evaluacion} style={{ gridArea: 'evaluacion' }}>
        {evaluacion}
      </div>

      <div role="cell" className={estilos.acciones} style={{ gridArea: 'acciones' }}>
        <div className={estilos.principal}>
          {reparto && reparto.porRevisar > 0 ? (
            <span className={estilos.chip}>
              <span className={estilos.latido} aria-hidden="true" />
              {reparto.porRevisar} {plural(reparto.porRevisar, 'espera', 'esperan')} tu decisión
            </span>
          ) : reparto && reparto.total > 0 ? (
            <span className={`${estilos.chip} ${estilos.chipQuieto}`}>
              Nadie espera tu decisión
            </span>
          ) : null}
          <Link
            to={rutas.adminVacante(v.id)}
            className={estilos.ver}
            aria-label="Ver postulantes y gestionar"
          >
            Ver postulantes <span aria-hidden="true">→</span>
          </Link>
        </div>
        {/* Editar, archivar, eliminar: su propia columna, alineada en todas las filas. */}
        <div className={estilos.herramientas}>{acciones}</div>
      </div>
    </div>
  )
}

// ---------- El anillo ----------

function Anillo({
  vacante,
  reparto,
  etapas,
  cargando,
  resaltada,
}: {
  vacante: VacantePanel
  reparto: RepartoDelEmbudo | null
  /** Las etapas de la fila, en el orden de su recorrido: el de los tramos. */
  etapas: readonly number[]
  cargando: boolean
  resaltada: number | null
}) {
  // El trazo arranca vacío y se estira en el siguiente cuadro: así la
  // transición de CSS tiene un «antes» desde el que dibujarse.
  const [dibujado, setDibujado] = useState(() => movimientoReducido())
  useEffect(() => {
    if (cargando || dibujado) return
    const marco = requestAnimationFrame(() => requestAnimationFrame(() => setDibujado(true)))
    return () => cancelAnimationFrame(marco)
  }, [cargando, dibujado])

  if (cargando) return <span className={estilos.anilloCargando} aria-hidden="true" />

  const total = reparto?.total ?? 0
  const tramos = reparto ? tramosDelAnillo(reparto, 1.6, etapas) : []
  const verde = reparto && total ? (reparto.porRevisar / total) * 100 : 0
  const nombre = !reparto
    ? `${vacante.titulo}: sin conteo`
    : `${total} ${plural(total, 'postulante', 'postulantes')}` +
      (reparto.porRevisar
        ? `, ${reparto.porRevisar} ${plural(reparto.porRevisar, 'espera', 'esperan')} tu decisión`
        : '')

  return (
    <Link
      to={rutas.adminVacante(vacante.id)}
      className={estilos.anillo}
      data-vacio={total === 0 ? true : undefined}
      aria-label={nombre}
      tabIndex={-1}
    >
      <svg viewBox="0 0 84 84" aria-hidden="true">
        {total === 0 ? (
          <circle className={estilos.pistaVacia} cx="42" cy="42" r="32" />
        ) : (
          <>
            <circle className={estilos.pista} cx="42" cy="42" r="32" />
            {tramos.map((t, k) => (
              <circle
                key={t.etapa}
                className={estilos.tramo}
                data-etapa={t.etapa}
                data-apagado={resaltada !== null && resaltada !== t.etapa ? true : undefined}
                cx="42"
                cy="42"
                r="32"
                pathLength={100}
                style={{
                  strokeDasharray: `${dibujado ? t.largo : 0} 100`,
                  strokeDashoffset: -t.desde,
                  transitionDelay: `${k * 40}ms, 0s, 0s`,
                }}
              />
            ))}
            {verde > 0 && (
              <circle
                className={estilos.arcoVerde}
                cx="42"
                cy="42"
                r="39.5"
                pathLength={100}
                style={{ strokeDasharray: `${dibujado ? verde : 0} 100` }}
              />
            )}
          </>
        )}
      </svg>
      <span className={estilos.centro} aria-hidden="true">
        <b>{reparto ? <Cifra valor={total} /> : '—'}</b>
      </span>
    </Link>
  )
}
