/**
 * «Mis procesos».
 *
 * La pantalla a la que el candidato vuelve siempre, casi siempre a lo mismo:
 * comprobar si hay novedad. El titular responde esa pregunta antes que nada, y
 * la postulacion que pide algo va primera.
 *
 * Nada de aqui sabe que estados existen: se lo pregunta a `dominio/estados.ts`.
 * Si el backend añade uno, se toca alli y en ningun otro sitio.
 *
 * Mientras alguna este calificando la lista se consulta sola: no hay nada que
 * hacer, pero la pantalla tiene que enterarse cuando acabe.
 */

import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { misPostulaciones } from '@/api/portal'
import type { MiPostulacion } from '@/api/tipos'
import { esFinal, estaCalificando, leTocaAlCandidatoEn, momentoDeLaEtapa } from '@/dominio/estados'
import { formatearFechaCorta } from '@/dominio/reloj'
import { rutas } from '@/rutas'
import { Confirmacion } from './Momentos'
import { repetirLaGuia, usePedirLaGuiaAlEntrar } from '@/ui/notificaciones/guiaPedida'
import { IconoFlechaDerecha, IconoDesplegar } from '@/ui/Iconos'
import { Horizonte } from '../vacantes/Horizonte'
import { Insignia } from '../vacantes/Insignia'
import { Seguimiento, Cierre, Espera } from './Seguimiento'
import estilos from './Procesos.module.css'

const CADA_15_SEGUNDOS = 15_000

const VISTAS = [
  { id: 'todas', nombre: 'Todas' },
  { id: 'pendientes', nombre: 'Pendientes' },
  { id: 'espera', nombre: 'En espera' },
  { id: 'finalizadas', nombre: 'Finalizadas' },
] as const

type Vista = typeof VISTAS[number]['id']

function grupo(p: MiPostulacion): Exclude<Vista, 'todas'> {
  if (esFinal(p.estado)) return 'finalizadas'
  return leTocaAlCandidatoEn(p) ? 'pendientes' : 'espera'
}

export function Procesos() {
  const [parametros, cambiarParametros] = useSearchParams()
  // Confirmar una sola vez, al llegar del formulario. Volver con el historial,
  // recargar la lista o cambiar de filtro no son nuevos envíos.
  const { state } = useLocation()
  const codigo = useNavigationType() === 'PUSH' ? state?.postulacionEnviada : undefined
  const enviada = typeof codigo === 'string' && codigo.length > 0
  const vista = VISTAS.find((v) => v.id === parametros.get('vista'))?.id ?? 'todas'
  function elegir(id: Vista) {
    const siguientes = new URLSearchParams(parametros)
    if (id === 'todas') siguientes.delete('vista')
    else siguientes.set('vista', id)
    cambiarParametros(siguientes, { replace: true })
  }

  const consulta = useQuery({
    queryKey: ['postulaciones'],
    queryFn: misPostulaciones,
    // Solo insiste mientras la IA este trabajando en alguna.
    //
    // `Array.isArray` no sobra: si el backend contesta algo que no es una lista
    // —un error mal formado, una respuesta de otro sitio— llamar a `.some`
    // lanza aqui dentro y se lleva el arbol entero, dejando la pantalla en
    // negro en vez de enseñar el fallo.
    refetchInterval: (q) =>
      Array.isArray(q.state.data) && q.state.data.some((p) => estaCalificando(p.estado))
        ? CADA_15_SEGUNDOS
        : false,
  })

  /*
    La guía de los avisos (25/11/2026): la primera vez que entra aquí con alguna
    postulación, la campana enseña dónde están sus avisos y la tuerca de los ajustes.
    Esta pantalla solo la pide; la pinta la campana, que es la que tiene lo señalado.
  */
  // La primera guía se ofrece en la confirmación, sin tapar el resultado.
  const ofrecerGuia = usePedirLaGuiaAlEntrar(Array.isArray(consulta.data) && consulta.data.length > 0, enviada)

  if (consulta.isPending) {
    return (
      <div className={estilos.pagina}>
        <div className={estilos.estado} aria-busy="true">
          <h1>{enviada ? 'Postulación enviada' : 'Cargando tus procesos…'}</h1>
          <div className={estilos.barra} />
          <div className={`${estilos.barra} ${estilos.barraMedia}`} />
          <div className={`${estilos.barra} ${estilos.barraCorta}`} />
        </div>
      </div>
    )
  }

  if (consulta.isError) {
    const causa =
      consulta.error instanceof Error
        ? consulta.error.message
        : 'No pudimos conectar con el servidor.'
    return (
      <div className={estilos.pagina}>
        <div className={estilos.estado}>
          <h1>{enviada ? 'Postulación enviada' : 'No pudimos cargar tus procesos.'}</h1>
          {enviada && <p>Tu postulación se recibió. No pudimos cargar la lista de procesos.</p>}
          <p>
            {causa} Tus postulaciones siguen guardadas.
          </p>
          <button
            type="button"
            className={estilos.reintentar}
            onClick={() => void consulta.refetch()}
          >
            Intentar de nuevo
          </button>
        </div>
      </div>
    )
  }

  // Misma defensa que arriba: lo que llegue por la red no puede dar por hecho
  // que tiene la forma prometida.
  const procesos = Array.isArray(consulta.data) ? consulta.data : []
  const reciente = enviada ? procesos.find((p) => p.uuid === codigo) : undefined
  // Lo que de verdad depende del candidato va primero. Dentro de cada grupo se
  // respeta el orden del servidor.
  const ordenados = [...procesos].sort(
    (a, b) => Number(leTocaAlCandidatoEn(b)) - Number(leTocaAlCandidatoEn(a)),
  )
  const cantidades = { todas: procesos.length, pendientes: 0, espera: 0, finalizadas: 0 }
  for (const p of procesos) cantidades[grupo(p)]++
  const visibles = vista === 'todas' ? ordenados : ordenados.filter((p) => grupo(p) === vista)

  return (
    <div className={estilos.pagina}>
      {enviada ? (
        <Confirmacion proceso={reciente} verGuia={ofrecerGuia ? repetirLaGuia : undefined} />
      ) : (
        <Horizonte escena="procesos">
          <h1>Mis <span className={estilos.resalte}>procesos</span></h1>
          <p className={estilos.entrada}>
            {resumenDeLaLista(cantidades.pendientes, cantidades.espera, procesos.length)}
          </p>
        </Horizonte>
      )}
      <div className={estilos.contenido}>
        {enviada && <h2 className={estilos.trasEnvio}>Mis procesos</h2>}
        <p aria-live="polite" className="solo-lectores">{resumenParaLectores(ordenados)}</p>
        {procesos.length === 0 ? (
          <div className={estilos.vacio}>
            <Insignia empresa={null} />
            <h2>{enviada ? 'Tu postulación aparecerá aquí' : 'Aquí verás tus postulaciones'}</h2>
            <p>Explora las vacantes y encuentra un equipo que comparta tu propósito.</p>
            <Link className={estilos.vacioAccion} to={rutas.vacantes()}>
              Ver vacantes abiertas <IconoFlechaDerecha />
            </Link>
          </div>
        ) : (
          <>
            <div className={estilos.barraFiltros}>
              <div className={estilos.filtros} role="group" aria-label="Filtrar postulaciones">
                {VISTAS.map(({ id, nombre }) => (
                  <button key={id} type="button" aria-pressed={vista === id}
                    onClick={() => elegir(id)}>
                    {nombre} <span>{cantidades[id]}</span>
                  </button>
                ))}
              </div>
              <Link className={estilos.mas} to={rutas.vacantes()}>
                Ver más vacantes <IconoFlechaDerecha tamano={18} />
              </Link>
            </div>
            <div className={estilos.procesos}>
              {visibles.map((p) => <Proceso key={p.uuid} postulacion={p} vista={vista} />)}
              {visibles.length === 0 && (
                <div className={estilos.vacio}>
                  <p role="status">{vista === 'pendientes' ? 'No tienes nada pendiente.' :
                    vista === 'espera' ? 'No tienes postulaciones en espera.' :
                    'Todavía no tienes postulaciones finalizadas.'}</p>
                  <button className={estilos.mas} type="button" onClick={() => elegir('todas')}>
                    Ver todas las postulaciones <IconoFlechaDerecha tamano={18} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
        <div className={estilos.gestion}>
          <Link to={rutas.privacidad()}>Privacidad y control de mis datos</Link>
        </div>
      </div>
    </div>
  )
}

function Proceso({ postulacion, vista }: { postulacion: MiPostulacion; vista: Vista }) {
  const { uuid, vacante, empresa, avisosSinLeer, creadoEn } = postulacion
  const tipo = grupo(postulacion)
  const idTitulo = `vacante-${uuid}`
  return (
    <article className={estilos.proceso} aria-labelledby={idTitulo}>
      <div className={estilos.cabeceraProceso}>
        <Insignia empresa={empresa} />
        <div>
          <h2 className={estilos.vacante} id={idTitulo}>
            {vacante}
            {avisosSinLeer > 0 && (
              <>
                <span className={estilos.puntoNovedad} aria-hidden="true" />
                <span className="solo-lectores">
                  {' '}({avisosSinLeer} aviso{avisosSinLeer === 1 ? '' : 's'} sin leer)
                </span>
              </>
            )}
          </h2>
          <div className={estilos.autor}>
            {empresa && <span>{empresa}</span>}
            <span>Postulaste el <time dateTime={creadoEn}>{formatearFechaCorta(creadoEn)}</time></span>
          </div>
        </div>
        <Link className={estilos.detalle} to={rutas.proceso(uuid)} state={{ vista }}
          aria-label={`Ver el detalle de ${vacante}${empresa ? ' en ' + empresa : ''}`}>
          <span>Ver detalle</span><IconoFlechaDerecha tamano={18} />
        </Link>
      </div>
      {tipo === 'finalizadas' ? (
        <Cierre estado={postulacion.estado} />
      ) : tipo === 'pendientes' ? (
        <Seguimiento postulacion={postulacion} compacto />
      ) : (
        <>
          <Espera postulacion={postulacion} />
          <details className={estilos.plegable}>
            <summary>Ver el recorrido completo <IconoDesplegar tamano={18} /></summary>
            <Seguimiento postulacion={postulacion} compacto />
          </details>
        </>
      )}
    </article>
  )
}

function resumenParaLectores(procesos: MiPostulacion[]): string {
  const pendientes = procesos.filter((p) => leTocaAlCandidatoEn(p))
  if (pendientes.length === 0) return 'Ninguna de tus postulaciones necesita nada de ti.'
  return pendientes
    .map((p) => {
      const donde = p.empresa ? ` en ${p.empresa}` : ''
      return `${p.vacante}${donde}: ${momentoDeLaEtapa(p.estado, p.instrumentoEtapaTecnica, p.pruebaSinCompletar).titulo}.`
    })
    .join(' ')
}

function resumenDeLaLista(pendientes: number, espera: number, total: number): string {
  if (total === 0) return 'Consulta el avance de cada postulación y las tareas que te quedan por hacer.'
  if (pendientes === 1) return 'Tienes una tarea pendiente.'
  if (pendientes > 1) return `Tienes ${pendientes} tareas pendientes.`
  if (espera > 0) return 'No tienes nada pendiente.'
  return total === 1 ? 'Tu postulación terminó. Puedes revisar su historial.' :
    'Tus postulaciones terminaron. Puedes revisar el historial de cada una.'
}
