import { useEffect, useState, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  descargarInformeGeneral,
  generarInformeGeneral,
  verInformeGeneral,
  type ContenidoDelPdf,
  type InformeGeneral,
} from '@/panel/api/informeGeneral'
import { guardarArchivo } from '@/panel/api/informes'
import { ErrorApi } from '@/panel/api/cliente'
import { rutas } from '@/rutas'
import { Button } from '@/ui/shadcn/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/shadcn/dropdown-menu'
import { IconoDescargar, IconoDesplegar, IconoPersonas } from '@/ui/Iconos'
import { useCorte } from '@/ui/useCorte'
import piezas from '@/estilos/piezas.module.css'
import { fechaYHoraEnLima } from '../horaDeLima'
import estilosVacante from '../Vacante.module.css'
import { CambiarPersonas } from './CambiarPersonas'
import { Criterios, ElegirPar, LadoALado } from './Comparar'
import { Duelos, Entrevista, Prioridades, Respuestas, hayEntrevista } from './LoEscrito'
import { ParaDecidir } from './ParaDecidir'
import { Escribiendo } from './Escribiendo'
import e from './InformeGeneral.module.css'

/** Cada cuánto se pregunta si ya terminó de escribirse. */
const CADA_CUANTO = 4_000

/** Las personas de la dirección (`?personas=11,12`); nulo si no pide a nadie: los primeros. */
export function personasDe(texto: string | null): number[] | null {
  const ids = (texto ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0)
  return ids.length > 0 ? ids : null
}

const consultaDe = (vacanteId: number, personas: number[] | null) =>
  ['panel-informe-general', vacanteId, personas ? [...personas].sort((a, b) => a - b).join() : 'primeros'] as const

/** A quiénes hay que pedir para volver a este informe: nulo si son los primeros de la vacante. */
const suGrupo = (i: InformeGeneral) => (i.sonLosPrimeros ? null : i.personas.map((p) => p.postulacionId))

/**
 * El informe general de una vacante: los 5 primeros por nota ponderada, comparados (spec
 * informe-del-grupo).
 *
 * La tabla y los criterios son datos y salen siempre; los textos los escribe la IA al pulsar
 * «Generar informe» y se guardan. Abrir la página, recargarla o cambiar de personas no la usa.
 * Mientras se escribe se puede salir: la página pregunta cada pocos segundos si terminó.
 *
 * Quiénes se comparan va en la dirección, así que un grupo elegido se puede recargar y pasar a
 * otra persona. Una dirección con alguien que no está entre los calificados vuelve a los primeros.
 */
export function PaginaDelInformeGeneral() {
  const { id = '' } = useParams()
  const vacanteId = Number(id)
  const [query, setQuery] = useSearchParams()
  const pedidas = query.get('personas')
  const personas = personasDe(pedidas)
  const cache = useQueryClient()

  const informe = useQuery({
    queryKey: consultaDe(vacanteId, personas),
    queryFn: () => verInformeGeneral(vacanteId, personas),
    enabled: Number.isFinite(vacanteId),
    // Una nota pudo cambiar en otra pantalla: al abrirlo se vuelve a mirar si sigue al día.
    staleTime: 0,
    // Al cambiar de personas, la comparación anterior se queda a la vista hasta que llega la nueva.
    placeholderData: (previo) => (previo?.vacanteId === vacanteId ? previo : undefined),
    refetchInterval: (consulta) => (consulta.state.data?.estado === 'ESCRIBIENDO' ? CADA_CUANTO : false),
  })

  const elegir = (quienes: number[] | null) =>
    setQuery(quienes ? { personas: quienes.join(',') } : {}, { replace: true })

  const noEstan = pedidas !== null && informe.error instanceof ErrorApi && informe.error.estado === 400
  useEffect(() => {
    if (noEstan) setQuery({}, { replace: true })
  }, [noEstan, setQuery])

  const generar = useMutation({
    mutationFn: (quienes: number[] | null) => generarInformeGeneral(vacanteId, quienes),
    onSuccess: async (nuevo) => {
      // Puede ser el de otras personas: el que ya se estaba escribiendo en esta vacante.
      const quienes = suGrupo(nuevo)
      const consulta = consultaDe(vacanteId, quienes)
      await cache.cancelQueries({ queryKey: consulta })
      cache.setQueryData(consulta, nuevo)
      elegir(quienes)
    },
  })

  if (informe.isError && !noEstan && !informe.data) {
    return (
      <div className={estilosVacante.pagina}>
        <Link className={piezas.volver} to={rutas.adminInformes(vacanteId)}>
          ← Volver a Informes
        </Link>
        <p role="alert">
          {informe.error instanceof Error ? informe.error.message : 'No pudimos abrir el informe general.'}
        </p>
      </div>
    )
  }
  if (!informe.data) return <div className={estilosVacante.pagina}>Cargando el informe general…</div>

  return (
    <MotionConfig reducedMotion="user">
      <Informe
        // Otro grupo empieza de cero: la etapa abierta, la pareja y la persona elegidas eran del anterior.
        key={informe.data.personas.map((p) => p.postulacionId).join()}
        informe={informe.data}
        cambiandoDeGrupo={informe.isPlaceholderData}
        pidiendo={generar.isPending}
        falloAlPedir={generar.isError ? generar.error.message : null}
        generar={() => generar.mutate(informe.data.sonLosPrimeros ? null : informe.data.paraGenerar)}
        elegir={(quienes) => {
          generar.reset()
          elegir(quienes)
        }}
      />
    </MotionConfig>
  )
}

interface PropsDelInforme {
  informe: InformeGeneral
  cambiandoDeGrupo: boolean
  pidiendo: boolean
  falloAlPedir: string | null
  generar: () => void
  /** Nulo: los primeros de la vacante. */
  elegir: (personas: number[] | null) => void
}

function Informe({ informe: i, cambiandoDeGrupo, pidiendo, falloAlPedir, generar, elegir }: PropsDelInforme) {
  const estrecho = useCorte('(max-width: 760px)')
  const [cambiando, setCambiando] = useState(false)
  const [par, setPar] = useState<[number, number]>([0, 1])
  const [descargando, setDescargando] = useState(false)
  const [falloAlDescargar, setFalloAlDescargar] = useState<string | null>(null)

  const textos = i.textos
  const escribiendo = i.estado === 'ESCRIBIENDO'
  const fallo = escribiendo ? null : (falloAlPedir ?? i.motivo)
  const desactualizado = i.estado === 'GENERADO' && i.cambios.length > 0
  const noSePuede = pidiendo || cambiandoDeGrupo || i.paraGenerar.length < 2
  // En el teléfono no caben cinco columnas: se comparan dos, las que se elijan.
  const vistas = estrecho ? [...par].sort((a, b) => a - b) : i.personas.map((_, cual) => cual)

  async function descargar(contenido: ContenidoDelPdf) {
    setDescargando(true)
    setFalloAlDescargar(null)
    try {
      guardarArchivo(await descargarInformeGeneral(i.vacanteId, suGrupo(i), contenido), 'Informe general.pdf')
    } catch (causa) {
      setFalloAlDescargar(causa instanceof Error ? causa.message : 'No pudimos preparar el PDF.')
    } finally {
      setDescargando(false)
    }
  }

  const secciones = [
    ['decidir', 'Para decidir'],
    ['lado', 'Lado a lado'],
    ...(i.criterios.length > 0 ? [['criterios', 'Criterio por criterio']] : []),
    ...(textos ? [['frente', 'Uno frente al siguiente']] : []),
    ...(textos && textos.prioridades.length > 0 ? [['importa', 'Según lo que te importe']] : []),
    ...(i.preguntas.length > 0 ? [['respuestas', 'Misma pregunta']] : []),
    ...(textos && hayEntrevista(textos) ? [['entrevista', 'Entrevista']] : []),
  ] as [string, string][]

  const volverAGenerar = (rotulo: string) => (
    <Button className="h-11" disabled={noSePuede} onClick={generar}>
      {rotulo}
    </Button>
  )

  return (
    <div className={e.pagina} aria-busy={cambiandoDeGrupo}>
      <Link className={piezas.volver} to={rutas.adminInformes(i.vacanteId)}>
        ← Volver a Informes
      </Link>
      <header className={e.cabecera}>
        <div>
          <h1>Informe general</h1>
          <p className={e.bajo}>
            {i.vacante}. {quienesSon(i)}.
            {textos && i.generadoEn && (
              <span className={e.generado}>
                Generado el {fechaYHoraEnLima(i.generadoEn)}
                {i.generadoPor ? ` por ${i.generadoPor}` : ''}.
              </span>
            )}
          </p>
        </div>
        <div className={e.acciones}>
          <Button
            variant="outline"
            className="h-11"
            disabled={i.candidatos.length <= 2 || escribiendo || pidiendo || cambiandoDeGrupo}
            onClick={() => setCambiando(true)}
          >
            <IconoPersonas tamano={18} /> Cambiar personas
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="h-11" disabled={!textos || descargando || cambiandoDeGrupo}>
                <IconoDescargar tamano={18} /> {descargando ? 'Preparando…' : 'Descargar PDF'}{' '}
                <IconoDesplegar tamano={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => void descargar('completo')}>
                <b className="font-medium">Completo</b>
                <span className="text-muted-foreground">
                  La comparación, una hoja por persona y sus informes con preguntas y respuestas
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void descargar('comparacion')}>
                <b className="font-medium">Solo la comparación</b>
                <span className="text-muted-foreground">Las primeras hojas, para compartir o imprimir</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {desactualizado && (
        <Aviso accion={fallo ? null : volverAGenerar('Volver a generar')}>
          <b>Desactualizado.</b> {i.cambios.join(' ')} Los textos siguen siendo los de antes.
        </Aviso>
      )}
      {fallo && (
        <Aviso mal accion={volverAGenerar('Reintentar')}>
          <b>No se pudo {textos ? 'volver a ' : ''}escribir la comparación.</b> {fallo}{' '}
          {textos
            ? 'Los textos siguen siendo los de antes.'
            : 'Las notas de abajo están completas; solo faltan los textos.'}
        </Aviso>
      )}
      {falloAlDescargar && <Aviso mal>{falloAlDescargar}</Aviso>}

      <nav className={e.indice} aria-label="Partes del informe">
        {secciones.map(([id, nombre]) => (
          <button key={id} type="button" onClick={() => irA(id)}>
            {nombre}
          </button>
        ))}
      </nav>

      <section id="decidir" className={e.decidir} aria-label="Para decidir">
        <ParaDecidir informe={i} escribiendo={escribiendo}>
          {textos?.porQueVaPrimero && <p>{textos.porQueVaPrimero}</p>}
          {escribiendo && <Escribiendo />}
          {!textos && !escribiendo && (
            <p>
              Las notas ya están comparadas. Falta escribir el porqué, qué separa a cada persona de la
              siguiente y qué preguntarles.
            </p>
          )}
          {!textos && !escribiendo && !fallo && volverAGenerar('Generar informe')}
        </ParaDecidir>
      </section>

      {estrecho && i.personas.length > 2 && <ElegirPar personas={i.personas} par={par} alCambiar={setPar} />}

      <LadoALado informe={i} vistas={vistas} />
      {i.criterios.length > 0 && <Criterios informe={i} vistas={vistas} estrecho={estrecho} />}

      {!textos && (
        <section className={e.porEscribir} aria-busy={escribiendo}>
          <h2>{escribiendo ? 'Escribiendo la comparación…' : 'Lo que falta escribir'}</h2>
          <ul>
            <li>
              <b>Uno frente al siguiente.</b> Por qué va antes y qué cambiaría el orden.
            </li>
            <li>
              <b>Según lo que te importe.</b> Quién encaja mejor en cada prioridad.
            </li>
            <li>
              <b>Guía de entrevista.</b> Qué preguntar a cada persona y qué esperar.
            </li>
          </ul>
          {escribiendo ? (
            <p>Puedes salir de esta página. El informe se guarda al terminar.</p>
          ) : (
            volverAGenerar(fallo ? 'Reintentar' : 'Generar informe')
          )}
        </section>
      )}

      {textos && <Duelos duelos={textos.duelos} />}
      {textos && <Prioridades prioridades={textos.prioridades} />}
      <Respuestas informe={i} vistas={vistas} />
      {textos && <Entrevista personas={i.personas} textos={textos} />}

      <p className={e.cierre}>Este informe compara y explica. La decisión la toma una persona.</p>

      <CambiarPersonas
        abierto={cambiando}
        cerrar={() => setCambiando(false)}
        candidatos={i.candidatos}
        elegidos={i.paraGenerar}
        primeros={i.primeros}
        guardar={(ids) => {
          setCambiando(false)
          elegir(ids)
        }}
      />
    </div>
  )
}

/** «Los 5 primeros de 8 calificados», «3 personas elegidas de 8 calificados» o «Los 4 calificados». */
function quienesSon(i: InformeGeneral): string {
  const cuantas = i.personas.length
  if (cuantas >= i.calificados) return `Los ${cuantas} calificados`
  return `${i.sonLosPrimeros ? `Los ${cuantas} primeros` : `${cuantas} personas elegidas`} de ${i.calificados} calificados`
}

function irA(id: string) {
  const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView?.({ behavior: quieto ? 'auto' : 'smooth' })
}

function Aviso({ mal, accion, children }: { mal?: boolean; accion?: ReactNode; children: ReactNode }) {
  return (
    <div role={mal ? 'alert' : 'status'} className={mal ? e.avisoMal : e.aviso}>
      <p>{children}</p>
      {accion}
    </div>
  )
}
