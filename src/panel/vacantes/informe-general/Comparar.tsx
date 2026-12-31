import { useState, type ReactNode } from 'react'
import type { CriterioComparado, InformeGeneral, NotaDeCriterio, PersonaComparada } from '@/panel/api/informeGeneral'
import { IconoDesplegar } from '@/ui/Iconos'
import { ToggleGroup, ToggleGroupItem } from '@/ui/shadcn/toggle-group'
import { ETAPA_PRUEBA } from '../etapasDeLaVacante'
import { Seccion } from './Seccion'
import e from './InformeGeneral.module.css'

export const DEL_GRUPO = 'h-11 px-4 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground'
const SIN_DATO = 'Sin dato'

const mayor = (notas: (number | null | undefined)[]) => Math.max(...notas.map((n) => n ?? -1))
const cuantosPuntos = (n: number) => (n === 1 ? '1 punto' : `${n} puntos`)

/** En el teléfono: a quién se compara con quién. Elegir a la otra persona las intercambia. */
export function ElegirPar({
  personas,
  par,
  alCambiar,
}: {
  personas: PersonaComparada[]
  par: [number, number]
  alCambiar: (par: [number, number]) => void
}) {
  const cambiar = (lado: 0 | 1, quien: number) => {
    const otro = par[lado === 0 ? 1 : 0]
    const elOtro = otro === quien ? par[lado] : otro
    alCambiar(lado === 0 ? [quien, elOtro] : [elOtro, quien])
  }
  return (
    <div className={e.elegirPar}>
      {([0, 1] as const).map((lado) => (
        <label key={lado}>
          {lado === 0 ? 'Comparar a' : 'con'}
          <select value={par[lado]} onChange={(ev) => cambiar(lado, Number(ev.target.value))}>
            {personas.map((p, i) => (
              <option key={p.postulacionId} value={i}>
                {p.lugar}.º {p.corto}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  )
}

function Encabezado({ personas }: { personas: PersonaComparada[] }) {
  return (
    <thead>
      <tr>
        <td />
        {personas.map((p) => (
          <th key={p.postulacionId} scope="col">
            <small>{p.lugar}.º</small>
            {p.corto}
          </th>
        ))}
      </tr>
    </thead>
  )
}

// ---------- Lado a lado ----------

/** Una columna por persona y una fila por dato. La etapa más avanzada va arriba. */
export function LadoALado({ informe, vistas }: { informe: InformeGeneral; vistas: number[] }) {
  const personas = vistas.map((i) => informe.personas[i]!)
  const conPonderada = informe.etapas.length > 1 && informe.personas.some((p) => p.ponderada !== null)
  const conRequisitos = informe.personas.some((p) => p.requisitos.length > 0)
  const dato = (titulo: string, valor: (p: PersonaComparada) => ReactNode, bajo?: string) => (
    <tr>
      <th scope="row">
        {titulo}
        {bajo && <small>{bajo}</small>}
      </th>
      {personas.map((p) => (
        <td key={p.postulacionId}>{valor(p)}</td>
      ))}
    </tr>
  )
  return (
    <Seccion id="lado" titulo="Lado a lado" bajo="Lo mejor de cada fila va en azul.">
      <div className={e.rueda}>
        <table className={e.tabla}>
          <Encabezado personas={personas} />
          <tbody>
            {conPonderada && <Ponderada personas={personas} />}
            {informe.etapas
              .map((etapa, cual) => {
                const mejor = mayor(personas.map((p) => p.notas[cual]))
                return (
                  <tr key={etapa.codigo}>
                    <th scope="row">
                      {etapa.nombre}
                      {etapa.peso && <small>{etapa.peso}</small>}
                    </th>
                    {personas.map((p) => (
                      <CasillaConBarra
                        key={p.postulacionId}
                        valor={p.notas[cual] ?? null}
                        texto={String(p.notas[cual])}
                        mejor={p.notas[cual] === mejor}
                      />
                    ))}
                  </tr>
                )
              })
              .reverse()}
            {dato('Experiencia', (p) => (
              <b>{p.experiencia}</b>
            ))}
            {dato('Último puesto', (p) => (
              <>
                {p.ultimoPuesto}
                {p.ultimoDetalle && <small>{p.ultimoDetalle}</small>}
              </>
            ))}
            {dato('Formación', (p) => p.formacion)}
            {dato('Lo más fuerte', (p) => p.masFuerte ?? SIN_DATO)}
            {dato('Lo más riesgoso', (p) => (
              <Riesgo p={p} />
            ))}
            {conRequisitos &&
              dato('Requisitos', (p) =>
                p.requisitos.length === 0
                  ? 'Los marcó todos'
                  : p.requisitos.map((r) => (
                      <span key={r} className={e.rojo}>
                        No cumple: {r}
                      </span>
                    )),
              )}
            {dato('Por verificar', (p) => cuantosPuntos(p.porVerificar.length))}
            {informe.vePretension && dato('Pretensión', (p) => p.pretension ?? SIN_DATO, 'No sale en el PDF')}
          </tbody>
        </table>
      </div>
    </Seccion>
  )
}

/** Solo se marca la mejor entre quienes tienen todas las etapas: con menos, no es comparable. */
function Ponderada({ personas }: { personas: PersonaComparada[] }) {
  const mejor = mayor(personas.map((p) => (p.completa ? p.ponderadaValor : null)))
  return (
    <tr className={e.filaGrande}>
      <th scope="row">
        Nota ponderada<small>con las etapas a las que llegó</small>
      </th>
      {personas.map((p) => (
        <CasillaConBarra
          key={p.postulacionId}
          valor={p.ponderadaValor}
          texto={p.ponderada ?? ''}
          mejor={p.completa && p.ponderadaValor === mejor}
          bajo={p.etapasHechas}
        />
      ))}
    </tr>
  )
}

function CasillaConBarra({
  valor,
  texto,
  mejor,
  bajo,
}: {
  valor: number | null
  texto: string
  mejor: boolean
  bajo?: string | null
}) {
  if (valor === null) return <td className={e.sinNota}>Aún sin nota</td>
  return (
    <td className={mejor ? e.mejor : undefined}>
      <span className={e.valor}>{texto}</span>
      {bajo && <small>{bajo}</small>}
      <span className={e.pista} aria-hidden="true">
        <i style={{ width: `${valor}%` }} />
      </span>
    </td>
  )
}

function Riesgo({ p }: { p: PersonaComparada }) {
  if (!p.masRiesgoso) return 'Ninguno encontrado'
  if (p.criticos.length === 0) return p.masRiesgoso
  return (
    <span className={e.rojo}>
      <b>Riesgo crítico.</b> {p.masRiesgoso}
    </span>
  )
}

// ---------- Criterio por criterio ----------

const tramo = (n: number) => (n >= 90 ? e.t5 : n >= 80 ? e.t4 : n >= 70 ? e.t3 : n >= 60 ? e.t2 : e.t1)

/**
 * Los criterios de una etapa entre las personas a la vista, primero donde más se diferencian.
 *
 * El backend ya los trae así para todo el grupo; en el teléfono se ven dos, y la diferencia que
 * se dice —y el orden— es la de esas dos.
 */
function deLaEtapa(informe: InformeGeneral, etapa: string, vistas: number[]) {
  const suyos = informe.criterios.filter((c) => c.etapa === etapa)
  if (vistas.length === informe.personas.length) return suyos
  const entreEllas = suyos.map((c) => ({ ...c, diferencia: diferenciaEntre(c, vistas) }))
  // Con versiones distintas, las de otra persona solo dirían «Otra versión» en las dos casillas.
  const conNota = entreEllas.filter((c) => vistas.some((i) => c.notas[i]))
  return (conNota.length > 0 ? conNota : entreEllas).sort((a, b) => b.diferencia - a.diferencia)
}

function diferenciaEntre(c: CriterioComparado, vistas: number[]) {
  const notas = vistas.flatMap((i) => (c.notas[i] ? [c.notas[i].porcentaje] : []))
  return notas.length < 2 ? 0 : Math.max(...notas) - Math.min(...notas)
}

export function Criterios({
  informe,
  vistas,
  estrecho,
}: {
  informe: InformeGeneral
  vistas: number[]
  estrecho: boolean
}) {
  const etapas = informe.etapas.filter((et) => informe.criterios.some((c) => c.etapa === et.codigo)).reverse()
  const [etapa, setEtapa] = useState(etapas[0]?.codigo ?? '')
  const [abierto, setAbierto] = useState<string | null>(null)
  const personas = vistas.map((i) => informe.personas[i]!)
  return (
    <Seccion
      id="criterios"
      titulo="Criterio por criterio"
      bajo="Arriba, donde más se diferencian. Abre una fila para leer el porqué de cada nota."
      lado={
        etapas.length > 1 && (
          <ToggleGroup
            type="single"
            variant="outline"
            className="max-w-full overflow-x-auto"
            value={etapa}
            onValueChange={(elegida) => {
              if (!elegida) return
              setEtapa(elegida)
              setAbierto(null)
            }}
            aria-label="Etapa"
          >
            {etapas.map((et) => (
              <ToggleGroupItem key={et.codigo} value={et.codigo} className={DEL_GRUPO}>
                {et.codigo === ETAPA_PRUEBA ? et.corto : et.nombre}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )
      }
    >
      <div className={e.rueda}>
        <table className={`${e.tabla} ${e.mapa}`}>
          <Encabezado personas={personas} />
          {deLaEtapa(informe, etapa, vistas).map((c) => (
            <Criterio
              key={c.clave}
              criterio={c}
              vistas={vistas}
              personas={personas}
              estrecho={estrecho}
              abierto={abierto === c.clave}
              alternar={() => setAbierto(abierto === c.clave ? null : c.clave)}
            />
          ))}
        </table>
      </div>
    </Seccion>
  )
}

function Criterio({
  criterio: c,
  vistas,
  personas,
  estrecho,
  abierto,
  alternar,
}: {
  criterio: CriterioComparado
  vistas: number[]
  personas: PersonaComparada[]
  estrecho: boolean
  abierto: boolean
  alternar: () => void
}) {
  return (
    <tbody>
      <tr>
        <th scope="row">
          <button type="button" aria-expanded={abierto} onClick={alternar}>
            <span>
              {c.nombre}
              {c.version && <small>{c.version}</small>}
              <small>{cuantosPuntos(c.diferencia)} de diferencia</small>
            </span>
            <IconoDesplegar tamano={18} className={abierto ? e.girado : e.flecha} />
          </button>
        </th>
        {vistas.map((i) => (
          <CasillaDelCriterio key={i} nota={c.notas[i] ?? null} falta={c.sinNota[i] ?? null} />
        ))}
      </tr>
      {abierto && (
        <tr className={e.porques}>
          {estrecho ? (
            // En dos columnas de un teléfono no se puede leer: va a todo el ancho.
            <td colSpan={vistas.length + 1}>
              {vistas.map((i, columna) => (
                <Porque key={i} nota={c.notas[i] ?? null} quien={personas[columna]!.corto} />
              ))}
            </td>
          ) : (
            <>
              <td />
              {vistas.map((i) => (
                <td key={i}>
                  <Porque nota={c.notas[i] ?? null} />
                </td>
              ))}
            </>
          )}
        </tr>
      )}
    </tbody>
  )
}

function CasillaDelCriterio({ nota, falta }: { nota: NotaDeCriterio | null; falta: string | null }) {
  if (!nota) return <td className={e.sinNota}>{falta ?? 'Aún sin nota'}</td>
  return (
    <td className={`${e.casilla} ${tramo(nota.porcentaje)}`}>
      {nota.nota}
      {nota.sobre && <span className={e.sobre}> {nota.sobre}</span>}
      {nota.ajustada && (
        <span className={e.sobre} role="img" aria-label="Ajustada a mano" title={ajusteDe(nota)}>
          {' '}
          ✎
        </span>
      )}
    </td>
  )
}

const ajusteDe = (n: NotaDeCriterio) => `Ajustada a mano${n.motivoAjuste ? `: ${n.motivoAjuste}` : ''}`

function Porque({ nota, quien }: { nota: NotaDeCriterio | null; quien?: string }) {
  if (!nota) return null
  return (
    <div className={e.porque}>
      {nota.ajustada && <p>✎ {ajusteDe(nota)}</p>}
      <p>
        {quien && <b>{quien}. </b>}
        {nota.porque ?? 'El porqué está en su informe.'}
      </p>
    </div>
  )
}
