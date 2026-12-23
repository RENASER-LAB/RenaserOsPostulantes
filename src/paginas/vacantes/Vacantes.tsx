import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { listarVacantes } from '@/api/portal'
import { ahora as ahoraDelServidor } from '@/dominio/reloj'
import { rutas } from '@/rutas'
import { AlAsomarse } from '@/ui/movimiento'
import { IconoFlechaDerecha, IconoMaletin, IconoUbicacion } from '@/ui/Iconos'
import { Buscador } from './Buscador'
import { Despegue } from './Despegue'
import { Recorrido } from './Recorrido'
import { Papel } from './Ilustraciones'
import { ciudadesDistintas, indexar, porFecha, publicadaHace } from './busqueda'
import { Tarjeta } from './Tarjeta'
import e from './Vacantes.module.css'

const RECIENTES = 3
const LO_NUESTRO = [
  {
    figura: 'proposito',
    titulo: 'Tú también eliges',
    texto: 'Conoce qué quiere lograr la empresa y cómo podrías aportar desde el puesto. Puedes explorar sin crear una cuenta.',
  },
  {
    figura: 'perfil',
    titulo: 'Tu CV es solo una parte',
    texto: 'Una persona revisa tu currículum. Solo incumplir un requisito indispensable puede dejarte fuera de inmediato.',
  },
  {
    figura: 'equipo',
    titulo: 'Decide una persona',
    texto: 'La inteligencia artificial ayuda a resumir la información. Una persona del equipo revisa tu recorrido y toma la decisión.',
  },
] as const

const PREGUNTAS = [
  {
    q: '¿Necesito cuenta para mirar?',
    a: 'Puedes explorar todas las vacantes y leer los documentos legales sin registrarte. Crea tu cuenta cuando elijas un puesto y quieras postular.',
  },
  {
    q: '¿Cuánto dura todo el proceso?',
    a: 'Depende de las etapas y los plazos que defina cada empresa. Te avisamos cuando sea tu turno y puedes consultar los avances en Mis procesos.',
  },
  {
    q: '¿Mi currículum me puede descartar?',
    a: 'No. Una persona lo revisa como parte de tu postulación. Antes de postular, revisa los requisitos indispensables del puesto. Si incumples uno, tu postulación se cierra de inmediato.',
  },
  {
    q: '¿Veo mi puntaje?',
    a: 'No se muestra un puntaje. En Mis procesos puedes ver en qué etapa estás y si tienes alguna tarea pendiente.',
  },
]

function EnlaceVacantes() {
  return (
    <Link className={e.primario} to={rutas.vacantes()}>
      Ver las vacantes abiertas <IconoFlechaDerecha />
    </Link>
  )
}

export function Vacantes() {
  const consulta = useQuery({ queryKey: ['vacantes'], queryFn: listarVacantes })
  const vacantes = useMemo(() => Array.isArray(consulta.data) ? consulta.data : [], [consulta.data])
  const ciudades = ciudadesDistintas(vacantes)
  const indice = useMemo(() => indexar(vacantes), [vacantes])
  const recientes = useMemo(() => [...indice].sort(porFecha).slice(0, RECIENTES), [indice])
  const ahora = useMemo(() => ahoraDelServidor(), [consulta.dataUpdatedAt])
  const total = vacantes.length

  return (
    <div className={e.pagina}>
      <section aria-labelledby="titulo-portada">
        <Despegue>
          <h1 id="titulo-portada" className={e.entrada}>
            <span>Encuentra trabajo</span>{' '}
            <span className={e.resalte}>con propósito.</span>
          </h1>
          <p className={e.subtituloPortada}>
            Busca vacantes y conecta con empresas que comparten lo que quieres lograr.
          </p>
          <Buscador indice={indice} ahora={ahora} disponible={consulta.isSuccess} />
        </Despegue>
      </section>

      <section className={`${e.ancho} ${e.ofertas}`} aria-labelledby="vacantes-abiertas">
        <div className={e.cabecera}>
          <div>
            <h2 id="vacantes-abiertas">Vacantes <span>abiertas</span></h2>
            {total > 0 && (
              <div className={e.cifras}>
                <span><IconoMaletin tamano={18} /><b data-cifra="">{total}</b> {total === 1 ? 'puesto abierto' : 'puestos abiertos'}</span>
                {ciudades > 0 && (
                  <span><IconoUbicacion tamano={18} />{ciudades} {ciudades === 1 ? 'ciudad' : 'ciudades'}</span>
                )}
              </div>
            )}
          </div>
          {total > 0 && (
            <Link className={e.secundario} to={rutas.vacantes()}>
              {total === 1 ? 'Ver la vacante' : `Ver las ${total} vacantes`} <IconoFlechaDerecha />
            </Link>
          )}
        </div>

        {consulta.isPending && <div className={e.marco} role="status">Buscando vacantes…</div>}
        {consulta.isError && (
          <div className={e.marco} role="alert">
            <h3>No pudimos cargar las vacantes.</h3>
            <p>{consulta.error instanceof Error ? consulta.error.message : 'No pudimos conectar con el servidor.'}</p>
            <button type="button" className={e.primario} onClick={() => void consulta.refetch()}>
              Intentar de nuevo
            </button>
          </div>
        )}
        {consulta.isSuccess && total === 0 && (
          <div className={e.marco}>
            <h3>Ahora mismo no hay vacantes abiertas.</h3>
            <p>Vuelve por aquí en unos días para conocer las nuevas convocatorias.</p>
          </div>
        )}
        {total > 0 && (
          <ul className={e.lista} role="list" aria-label="Vacantes más recientes">
            {recientes.map((v, i) => (
              <li key={v.vacante.id}>
                <Tarjeta vacante={v.vacante} publicada={publicadaHace(v.publicadaEn, ahora)} vista={i} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Recorrido />

      <section className={`${e.ancho} ${e.confianza}`} aria-labelledby="por-que-aqui">
        <h2 id="por-que-aqui">Por qué este proceso <span>es distinto</span></h2>
        <p className={`${e.entradilla} ${e.proposito}`}>
          Queremos conectarte con personas y empresas que compartan tu visión y se apasionen por lo mismo que tú.
        </p>
        <ul className={e.ventajas} role="list">
          {LO_NUESTRO.map((cosa, i) => (
            <li key={cosa.figura}>
              <AlAsomarse variante="subir" retraso={i * .025}>
                <Papel figura={cosa.figura} />
                <h3>{cosa.titulo}</h3>
                <p>{cosa.texto}</p>
              </AlAsomarse>
            </li>
          ))}
        </ul>
        <EnlaceVacantes />
      </section>

      <section className={`${e.ancho} ${e.preguntas}`} aria-labelledby="preguntas-frecuentes">
        <h2 id="preguntas-frecuentes">Preguntas <span>frecuentes</span></h2>
        <div>
          {PREGUNTAS.map((p) => (
            <details className={e.pregunta} key={p.q}>
              <summary>{p.q}<span aria-hidden="true" /></summary>
              <p>{p.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="empezamos" className={e.cierre} aria-labelledby="titulo-cierre">
        <svg className={e.paisaje} aria-hidden="true" viewBox="0 0 1440 310" preserveAspectRatio="none">
          <use href="#br-nevado" transform="translate(452 236) scale(-.78 .82)" />
          <use href="#br-nevado" transform="translate(1010 226) scale(.81 .87)" />
          <use href="#br-nevado" transform="translate(124 48) scale(1.22 1.33)" />
          <use href="#br-nevado" transform="translate(1305 9) scale(-1.4 1.54)" />
          <use href="#br-laderas" transform="translate(0 -121)" />
          <use href="#br-primer-plano" transform="translate(0 -164)" />
          <use href="#br-mar" transform="translate(-89 162)" />
          <use href="#br-mar" transform="translate(960 169)" />
        </svg>
        <div className={e.acciones}>
          <h2 id="titulo-cierre">¿<span>Empezamos</span>?</h2>
          <p>Elige una vacante y descubre qué quiere lograr el equipo.</p>
          <div>
            <EnlaceVacantes />
            <Link className={e.secundario} to={rutas.procesos()}>Entrar a mis procesos</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
