import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type {
  Duelo,
  InformeGeneral,
  PersonaComparada,
  PreguntaDeEntrevista,
  Prioridad,
  TextosDelInforme,
} from '@/panel/api/informeGeneral'
import { ToggleGroup, ToggleGroupItem } from '@/ui/shadcn/toggle-group'
import { DEL_GRUPO } from './Comparar'
import { Seccion } from './Seccion'
import e from './InformeGeneral.module.css'

/** La pastilla azul que se desliza hasta lo elegido. */
const MUELLE = { type: 'spring', stiffness: 400, damping: 36 } as const

export const hayEntrevista = (t: TextosDelInforme) =>
  t.paraTodos.length > 0 || t.porPersona.some((suyas) => suyas.length > 0)

/** Por qué va antes cada persona que la que le sigue, y qué lo cambiaría. */
export function Duelos({ duelos }: { duelos: Duelo[] }) {
  const [cual, setCual] = useState(0)
  const pastilla = useId()
  const d = duelos[cual]
  if (!d) return null
  return (
    <Seccion id="frente" titulo="Uno frente al siguiente" bajo="Por qué va antes y qué podría cambiar el orden.">
      <div className={duelos.length > 1 ? e.duelo : undefined}>
        {duelos.length > 1 && (
          <div className={e.pares} role="group" aria-label="Elegir pareja">
            {duelos.map((par, i) => (
              <button key={par.va} type="button" aria-pressed={i === cual} onClick={() => setCual(i)}>
                {i === cual && <motion.span layoutId={pastilla} className={e.parActivo} transition={MUELLE} />}
                <span>
                  {par.nombreVa} y {par.nombreSigue}
                </span>
                <small>{par.ventaja}</small>
              </button>
            ))}
          </div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={cual}
            className={e.careo}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
          >
            <div className={e.va}>
              <h3>{d.nombreVa} va antes</h3>
              <p>{d.porque}</p>
              {duelos.length === 1 && <small>{d.ventaja}</small>}
            </div>
            {d.mejorDelOtro && (
              <div>
                <h3>En qué es mejor {d.nombreSigue}</h3>
                <p>{d.mejorDelOtro}</p>
              </div>
            )}
            {d.cambiaria && (
              <div>
                <h3>Qué cambiaría el orden</h3>
                <p>{d.cambiaria}</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Seccion>
  )
}

export function Prioridades({ prioridades }: { prioridades: Prioridad[] }) {
  if (prioridades.length === 0) return null
  return (
    <Seccion
      id="importa"
      titulo="Según lo que más te importe"
      bajo="El primero de la lista no siempre es quien mejor encaja."
    >
      <ul className={e.prioridades}>
        {prioridades.map((p) => (
          <li key={p.necesitas}>
            <p className={e.necesitas}>
              Si necesitas <b>{p.necesitas}</b>
            </p>
            <p className={e.elegida}>
              <b>{p.nombre}</b>
              <small>va {p.lugar}.º</small>
            </p>
            <p>{p.motivo}</p>
          </li>
        ))}
      </ul>
    </Seccion>
  )
}

/** «Ana», «Ana y Bruno», «Ana, Bruno y Carla». */
export const juntos = (nombres: string[]) => new Intl.ListFormat('es', { type: 'conjunction' }).format(nombres)

/** Las respuestas completas a una misma pregunta, una junto a otra. Son datos: salen sin generar. */
export function Respuestas({ informe, vistas }: { informe: InformeGeneral; vistas: number[] }) {
  const [cual, setCual] = useState(0)
  const p = informe.preguntas[cual]
  if (!p) return null
  const quienes = vistas.map((i) => ({ persona: informe.personas[i]!, suya: p.respuestas[i] ?? null }))
  const faltan = quienes.filter((q) => !q.suya).map((q) => q.persona.corto)
  return (
    <Seccion
      id="respuestas"
      titulo="La misma pregunta, distintas respuestas"
      lado={
        informe.preguntas.length > 1 && (
          <ToggleGroup
            type="single"
            variant="outline"
            value={String(cual)}
            onValueChange={(elegida) => elegida && setCual(Number(elegida))}
            aria-label="Pregunta"
          >
            {informe.preguntas.map((x, i) => (
              <ToggleGroupItem key={x.clave} value={String(i)} className={DEL_GRUPO}>
                Pregunta {i + 1}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )
      }
    >
      <p className={e.enunciado}>{p.enunciado}</p>
      <div className={e.respuestas}>
        {quienes.map(
          ({ persona, suya }) =>
            suya && (
              <article key={persona.postulacionId}>
                <h3>{persona.corto}</h3>
                <blockquote>{suya.respuesta}</blockquote>
                {suya.demostro && (
                  <p>
                    <b>Lo que demostró.</b> {suya.demostro}
                  </p>
                )}
              </article>
            ),
        )}
      </div>
      {faltan.length > 0 && (
        <p className={e.pie}>
          {juntos(faltan)} todavía no {faltan.length === 1 ? 'responde' : 'responden'} {p.deQue}.
        </p>
      )}
    </Seccion>
  )
}

function Preguntas({ preguntas }: { preguntas: PreguntaDeEntrevista[] }) {
  return (
    <ol>
      {preguntas.map((p) => (
        <li key={p.pregunta} className={e.pregunta}>
          <h4>{p.pregunta}</h4>
          <dl>
            <dt>Aclara</dt>
            <dd>{p.aclara}</dd>
            <dt>Buena respuesta</dt>
            <dd>{p.buenaRespuesta}</dd>
          </dl>
        </li>
      ))}
    </ol>
  )
}

export function Entrevista({ personas, textos }: { personas: PersonaComparada[]; textos: TextosDelInforme }) {
  const conPreguntas = personas.flatMap((persona, i) => {
    const suyas = textos.porPersona[i] ?? []
    return suyas.length > 0 ? [{ persona, suyas }] : []
  })
  const [quien, setQuien] = useState(0)
  const pastilla = useId()
  if (!hayEntrevista(textos)) return null
  const elegida = conPreguntas[quien]
  return (
    <Seccion id="entrevista" titulo="Guía de entrevista">
      <div className={textos.paraTodos.length > 0 && elegida ? e.entrevista : undefined}>
        {textos.paraTodos.length > 0 && (
          <div className={e.comunes}>
            <h3>Las mismas para todos</h3>
            <Preguntas preguntas={textos.paraTodos} />
          </div>
        )}
        {elegida && (
          <div>
            <div className={e.quienes} role="group" aria-label="Persona">
              {conPreguntas.map(({ persona }, i) => (
                <button
                  key={persona.postulacionId}
                  type="button"
                  aria-pressed={i === quien}
                  onClick={() => setQuien(i)}
                >
                  {i === quien && <motion.span layoutId={pastilla} className={e.quienActivo} transition={MUELLE} />}
                  {persona.corto}
                </button>
              ))}
            </div>
            <Preguntas key={elegida.persona.postulacionId} preguntas={elegida.suyas} />
          </div>
        )}
      </div>
    </Seccion>
  )
}
