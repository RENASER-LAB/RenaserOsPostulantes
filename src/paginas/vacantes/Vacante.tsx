/**
 * La ficha de una vacante.
 *
 * Se ve sin cuenta: `GET /vacantes/{id}` es publico. Postular si la pide, y por
 * eso el boton lleva a crear cuenta cuando no la hay, recordando a que vacante
 * se estaba postulando.
 *
 * Casi todos los campos del backend son texto libre y pueden venir vacios: la
 * pantalla se arma con lo que haya.
 *
 * ⚠️ **Un 404 aqui es normal, no una averia.** El tablon mezcla empresas, y la
 * vacante de una empresa suspendida deja de existir para todo el mundo. Un
 * enlace guardado o compartido puede quedarse muerto en cualquier momento, asi
 * que ese caso tiene su propia salida y **sin boton de reintentar**: repetir la
 * misma peticion nunca va a devolver otra cosa.
 */

import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ErrorApi } from '@/api/cliente'
import { verVacante } from '@/api/portal'
import { useSesion } from '@/app/Sesion'
import { rutas } from '@/rutas'
import { Remuneracion } from '@/ui/Remuneracion'
import { TituloQueViaja } from '@/ui/movimiento'
import { RecuadroDeVideo } from '@/ui/presentacion/RecuadroDeVideo'
import presentacionEstilos from '@/ui/presentacion/Presentacion.module.css'
import { useCorte } from '@/ui/useCorte'
import { ahora } from '@/dominio/reloj'
import { IconoEdificio, IconoFlechaDerecha, IconoReloj, IconoUbicacion } from '@/ui/Iconos'
import { ContenidoDelPuesto } from './ContenidoDelPuesto'
import { Horizonte } from './Horizonte'
import { Insignia } from './Insignia'
import { presentacionDeLaVacante } from './presentacionDeLaVacante'
import { modalidadCanonica, normalizar, publicadaHace } from './busqueda'
import estilos from './Vacante.module.css'

/**
 * «← Volver a las vacantes».
 *
 * Si se llegó desde `/vacantes`, vuelve atrás en el historial: la lista se monta
 * con la misma búsqueda, los mismos filtros y el mismo orden, y se desplaza hasta
 * la tarjeta que se abrió. Si se llegó directo por un enlace, no hay lista a la
 * que volver y lleva a `/vacantes` limpia.
 */
function Volver() {
  const { state } = useLocation()
  const navegar = useNavigate()
  const desdeLaLista = Boolean((state as { desdeLaLista?: boolean } | null)?.desdeLaLista)
  if (desdeLaLista) {
    return (
      <button className={estilos.volver} type="button" onClick={() => navegar(-1)}>
        ← Volver a las vacantes
      </button>
    )
  }
  return (
    <Link className={estilos.volver} to={rutas.vacantes()}>
      ← Volver a las vacantes
    </Link>
  )
}

export function Vacante() {
  const { vacanteId = '' } = useParams()
  const { hayCuenta } = useSesion()
  // El video va en la tarjeta lateral desde 900 px y en la ficha por debajo: se
  // decide aquí y no con CSS para que el reproductor nunca exista dos veces.
  const enPc = useCorte('(min-width: 900px)')

  const consulta = useQuery({
    queryKey: ['vacante', vacanteId],
    queryFn: () => verVacante(vacanteId),
    enabled: vacanteId !== '',
  })

  if (consulta.isPending) {
    return (
      <div className={estilos.pagina}>
        <div className={estilos.marco} aria-busy="true">
          <h1>Cargando el puesto…</h1>
          <div className={estilos.barra} />
          <div className={`${estilos.barra} ${estilos.barraMedia}`} />
          <div className={`${estilos.barra} ${estilos.barraCorta}`} />
        </div>
      </div>
    )
  }

  if (consulta.isError) {
    // Que no exista y que no se pueda pedir son dos cosas distintas, y la
    // diferencia esta en si tiene sentido volver a intentarlo.
    const noExiste = consulta.error instanceof ErrorApi && consulta.error.estado === 404

    return (
      <div className={estilos.pagina}>
        <Volver />
        <div className={estilos.marco}>
          {/*
            «Esta vacante ya no está disponible» cubre los tres casos que aquí
            dan 404 —cerrada, empresa suspendida y retirada por la empresa— y no
            los distingue a propósito: para quien mira, los tres significan lo
            mismo y explicar cuál es cuál sería contar por dentro de otra
            empresa. La frase es la que dice la decisión del 21/09/2026 para la
            vacante eliminada, y vale igual para las otras dos.
          */}
          <h1>
            {noExiste
              ? 'Esta vacante ya no está disponible.'
              : 'No pudimos cargar este puesto.'}
          </h1>
          <p className={estilos.marcoTexto}>
            {noExiste
              ? 'Puede que la convocatoria se haya cerrado o que la empresa la haya retirado. Hay otros puestos abiertos.'
              : consulta.error instanceof Error
                ? consulta.error.message
                : 'No pudimos conectar con el servidor.'}
          </p>
          {noExiste ? (
            <Link
              className={estilos.reintentar}
              to={rutas.vacantes()}
              data-rotulo="Ver los puestos abiertos"
            >
              Ver los puestos abiertos
            </Link>
          ) : (
            <button
              type="button"
              className={estilos.reintentar}
              onClick={() => void consulta.refetch()}
              data-rotulo="Intentar de nuevo"
            >
              Intentar de nuevo
            </button>
          )}
        </div>
      </div>
    )
  }

  const v = consulta.data
  const modalidad = modalidadCanonica(v.modalidad)
  const ciudad = v.ciudad?.nombre ?? null
  const zona = (v.ubicacion ?? '').trim() || null
  const lugar = [ciudad, zona && (!ciudad || normalizar(zona) !== normalizar(ciudad)) ? zona : null]
    .filter(Boolean)
    .join(' · ')
  const horario = (v.horario ?? '').trim() || null
  const fecha = Date.parse(v.publicadaEn ?? '')
  const publicada = publicadaHace(Number.isNaN(fecha) ? null : fecha, ahora())
  const presentacion = presentacionDeLaVacante(v, enPc)

  return (
    <div className={estilos.pagina}>
      <Horizonte escena="puesto">
        <Volver />
        <div className={estilos.encabezado}>
          <Insignia empresa={presentacion.empresa} logo={presentacion.logo} />
          <div className={estilos.identidad}>
            <TituloQueViaja id={v.id} como="h1" className={estilos.titular}>
              {v.titulo}
            </TituloQueViaja>
            <div className={estilos.autor}>
              {presentacion.empresa && (presentacion.perfil ? (
                <Link className={estilos.enlaceEmpresa} to={presentacion.perfil}>
                  {presentacion.empresa}
                </Link>
              ) : <span>{presentacion.empresa}</span>)}
              {publicada && <span className={estilos.fecha}>{publicada}</span>}
            </div>
          </div>
        </div>
      </Horizonte>

      {/*
        Dos columnas: a la izquierda se lee, a la derecha queda fijo lo que se
        compara entre vacantes —sueldo, modalidad, ciudad, horario— y el boton.
        La tarjeta va primero en el arbol para que en movil quede arriba; en
        escritorio la rejilla la manda a la derecha.
      */}
      <div className={estilos.reparto}>
        <aside className={estilos.lateral} aria-label="Lo esencial del puesto">
          <div className={estilos.tarjeta}>
            {presentacion.enLaTarjeta && (
              <div className={estilos.videoDeLaTarjeta}>
                <RecuadroDeVideo
                  video={presentacion.enLaTarjeta.video}
                  empresa={presentacion.empresa}
                  titulo={presentacion.enLaTarjeta.titulo}
                />
                {presentacion.perfil && (
                  <Link className={presentacionEstilos.verPerfil} to={presentacion.perfil}>
                    Ver perfil de {presentacion.empresa} →
                  </Link>
                )}
              </div>
            )}
            <Remuneracion remuneracion={v.remuneracion} enFicha />
            {(modalidad || lugar || horario) && (
              <dl className={estilos.ficha}>
                {modalidad && (
                  <div className={estilos.fila}>
                    <dt><IconoEdificio tamano={18} />Modalidad</dt>
                    <dd>{modalidad}</dd>
                  </div>
                )}
                {lugar && (
                  <div className={estilos.fila}>
                    <dt><IconoUbicacion tamano={18} />Ciudad</dt>
                    <dd>{lugar}</dd>
                  </div>
                )}
                {horario && (
                  <div className={estilos.fila}>
                    <dt><IconoReloj tamano={18} />Horario</dt>
                    <dd>
                      {horario.split(/\s+·\s+/).map((parte, i) => (
                        <span className={estilos.linea} key={`${i}-${parte}`}>
                          {parte}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            )}
            {/* Un solo boton: en movil este mismo bloque se pega abajo. */}
            <div className={estilos.accion}>
              <Link
                className={estilos.boton}
                to={hayCuenta ? rutas.postular(v.id) : rutas.registro(v.id)}
                data-rotulo="Postular a este puesto"
              >
                Postular a este puesto <IconoFlechaDerecha tamano={19} />
              </Link>
            </div>
          </div>
        </aside>

        <ContenidoDelPuesto vacante={v} presentacion={presentacion} />
      </div>
    </div>
  )
}
