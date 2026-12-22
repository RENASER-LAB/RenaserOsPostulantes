/**
 * El detalle de una postulacion.
 *
 * Es la unica pantalla donde el recorrido lleva fechas: `GET /postulaciones`
 * devuelve solo el estado, y el historial completo llega nada mas aqui. De ahi
 * salen dos cosas que en «Mis procesos» no se pueden saber:
 *
 *   - **Cuando se alcanzo cada etapa**, que es lo que convierte el recorrido en
 *     un seguimiento de verdad y no en una lista de pasos.
 *   - **Donde se detuvo una postulacion terminada.** Los tres estados finales no
 *     dicen en que etapa se cayo la persona; el historial si. Sin eso, quien
 *     hizo la evaluacion y la prueba ve, el dia que le dicen que no, un
 *     recorrido en blanco.
 *
 * El historial es real, no una linea de tiempo de adorno: el backend guarda cada
 * cambio con su fecha y con si lo movio una persona o el sistema.
 */

import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ErrorApi } from '@/api/cliente'
import { retirarPostulacion, verPostulacion } from '@/api/portal'
import type { PasoHistorial } from '@/api/tipos'
import {
  comoOcurrio,
  entradillaDelRecorrido,
  esFinal,
  estaCalificando,
  etapaDeCorteDe,
  etapasDelRecorrido,
  fechasDelRecorrido,
} from '@/dominio/estados'
import { formatearFechaCorta, formatearFechaLarga } from '@/dominio/reloj'
import { rutas } from '@/rutas'
import { Remuneracion } from '@/ui/Remuneracion'
import { IconoFlechaDerecha, IconoVisto } from '@/ui/Iconos'
import { Horizonte } from '../vacantes/Horizonte'
import { Insignia } from '../vacantes/Insignia'
import { Oportunidades, Resultado } from './Momentos'
import { Cierre, Seguimiento } from './Seguimiento'
import estilos from './Proceso.module.css'

const CADA_15_SEGUNDOS = 15_000

export function Proceso() {
  const { uuid = '' } = useParams()
  const cache = useQueryClient()
  const vista = useLocation().state?.vista
  const lista = {
    pathname: rutas.procesos(),
    search: vista && vista !== 'todas' ? '?vista=' + encodeURIComponent(vista) : '',
  }
  const volver = (
    <Link className={estilos.volver} to={lista}>
      <IconoFlechaDerecha tamano={18} /> Volver a mis procesos
    </Link>
  )

  const consulta = useQuery({
    queryKey: ['postulacion', uuid],
    queryFn: () => verPostulacion(uuid),
    enabled: uuid !== '',
    refetchInterval: (q) =>
      q.state.data?.resumen && estaCalificando(q.state.data.resumen.estado)
        ? CADA_15_SEGUNDOS
        : false,
  })

  const retiro = useMutation({
    mutationFn: () => retirarPostulacion(uuid),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['postulacion', uuid] })
      await cache.invalidateQueries({ queryKey: ['postulaciones'] })
      // El retiro deja su aviso en la campana (AC-10): que el contador lo sume sin recargar.
      await cache.invalidateQueries({ queryKey: ['avisos'] })
    },
  })

  if (consulta.isPending) {
    return (
      <div className={estilos.pagina}>
        <div className={estilos.marco} aria-busy="true">
          <h1>Cargando tu proceso…</h1>
          <div className={estilos.barra} />
          <div className={`${estilos.barra} ${estilos.barraMedia}`} />
          <div className={`${estilos.barra} ${estilos.barraCorta}`} />
        </div>
      </div>
    )
  }

  if (consulta.isError) {
    /*
     * Un 404 aquí no es una avería, y decirle que lo intente de nuevo sería
     * mandarlo a chocar contra la misma puerta.
     *
     * Pasa cuando la empresa retira la vacante: el proceso deja de verse junto
     * con ella, y el enlace sigue estando en el navegador, en el correo que se
     * le mandó y en los avisos viejos de su campana. Se le dice lo que pasó y
     * se le lleva a su lista, que es lo único que puede hacer.
     */
    const yaNoEsta = consulta.error instanceof ErrorApi && consulta.error.estado === 404
    const causa =
      consulta.error instanceof Error
        ? consulta.error.message
        : 'No pudimos conectar con el servidor.'
    return (
      <div className={estilos.pagina}>
        {volver}
        <div className={estilos.marco}>
          <h1>
            {yaNoEsta
              ? 'Esta vacante ya no está disponible.'
              : 'No pudimos cargar esta postulación.'}
          </h1>
          <p>
            {yaNoEsta ? (
              <>
                La empresa la retiró, así que su proceso dejó de verse aquí. No tienes que
                hacer nada.
              </>
            ) : (
              <>
                {causa} Tu postulación sigue guardada.
              </>
            )}
          </p>
          {yaNoEsta ? (
            <Link
              className={estilos.reintentar}
              to={lista}
            >
              Ver mis procesos
            </Link>
          ) : (
            <button
              type="button"
              className={estilos.reintentar}
              onClick={() => void consulta.refetch()}
            >
              Intentar de nuevo
            </button>
          )}
        </div>
      </div>
    )
  }

  const { resumen, historial } = consulta.data
  const final = esFinal(resumen.estado)

  /**
   * Si el sueldo cambio DESPUES de que esta persona postulo.
   *
   * ⚠️ **No sale de los avisos sin leer, y la diferencia importa.** Se probo asi
   * y se auto-anulaba: pulsar el aviso de la campana lo marca leido y navega
   * aqui, asi que el resaltado se apagaba en el mismo gesto que traia a la
   * persona a verlo. El recorrido entero para el que se construyo terminaba en
   * una pantalla sin ninguna marca.
   *
   * Comparar las dos fechas es estable y ademas mas correcto: una vacante que se
   * movio hace un año y a la que postulo ayer NO tiene novedad para el —el
   * cambio es anterior a su candidatura—, y una que cambio anteayer la sigue
   * teniendo aunque ya leyera el aviso. Lo que se resalta es «esto no es lo que
   * habia cuando dijiste que si», que es verdad mientras dure el proceso.
   */
  const cambioEn = resumen.remuneracion?.actualizadaEn
  const hayNovedad =
    cambioEn != null && new Date(cambioEn) > new Date(resumen.creadoEn)

  const pasos = Array.isArray(historial) ? historial : []
  const fechas = fechasDelRecorrido(pasos)
  // Solo hace falta en las terminadas: en las vivas, el propio estado dice la
  // etapa.
  const etapaDeCorte = final ? etapaDeCorteDe(pasos) : undefined

  return (
    <div className={estilos.pagina}>
      {resumen.estado === 'CONTRATADO' || resumen.estado === 'NO_CONTINUA' ? (
        <Resultado proceso={resumen} volver={volver} />
      ) : (
        <Horizonte escena="proceso">
          {volver}
          <div className={estilos.encabezado}>
            <Insignia empresa={resumen.empresa} />
            <div>
              <h1>{resumen.vacante}</h1>
              <div className={estilos.autor}>
                {resumen.empresa && <span>{resumen.empresa}</span>}
                <span>Postulaste el <time dateTime={resumen.creadoEn}>{formatearFechaCorta(resumen.creadoEn)}</time></span>
              </div>
            </div>
          </div>
        </Horizonte>
      )}
      {resumen.estado === 'NO_CONTINUA' && <Oportunidades actual={resumen} />}

      <div className={estilos.contenido}>
        <section className={estilos.recorrido} aria-labelledby="titulo-recorrido">
          <h2 id="titulo-recorrido">Tu recorrido</h2>
          {resumen.estado === 'CERRADA' && <Cierre estado={resumen.estado} />}
          <p className={estilos.entradilla}>
            {entradillaDelRecorrido(etapasDelRecorrido(resumen.etapas).length)}
          </p>
          <Seguimiento postulacion={resumen} fechas={fechas} etapaDeCorte={etapaDeCorte} />
        </section>

        <section className={estilos.trato} aria-label="Condiciones económicas">
          <Remuneracion remuneracion={resumen.remuneracion} resaltado={hayNovedad} enFicha />
          {resumen.miPretension ? (
            <p className={estilos.pretension}>
              <span>Lo que pediste</span>
              <span className={estilos.montoPretension}>{resumen.miPretension.texto}</span>
            </p>
          ) : (
            <p className={estilos.pretension}>
              {resumen.remuneracion?.tipo && resumen.remuneracion.tipo !== 'OCULTA'
                ? 'No te pedimos tu pretensión porque la empresa aún no publicaba el sueldo cuando postulaste.'
                : 'No te pedimos tu pretensión porque la empresa no publica el sueldo.'}
            </p>
          )}
        </section>

        <section className={estilos.historial} aria-labelledby="titulo-historial">
          <h2 id="titulo-historial">Cómo llegaste hasta aquí</h2>
          {pasos.length === 0 ? (
            <p className={estilos.entradilla}>Todavía no hay movimientos que mostrar.</p>
          ) : (
            <ol className={estilos.registro} role="list">
              {pasos.map((paso, i) => (
                <Cambio key={`${paso.ocurridaEn}-${i}`} paso={paso} ultimo={i === pasos.length - 1} />
              ))}
            </ol>
          )}
        </section>

        {!final && (
          <Retirada
            vacante={resumen.vacante}
            retirando={retiro.isPending}
            error={retiro.isError ? retiro.error : null}
            onRetirar={() => retiro.mutate()}
          />
        )}
      </div>
    </div>
  )
}

function Cambio({ paso, ultimo }: { paso: PasoHistorial; ultimo: boolean }) {
  return (
    <li className={estilos.cambio}>
      <span className={estilos.punto} aria-hidden="true">{!ultimo && <IconoVisto tamano={16} />}</span>
      <div>
        <p>{comoOcurrio(paso.estadoNuevo)}</p>
        <span>{paso.fueElSistema ? 'Registrado por el sistema' : 'Registrado por una persona'}</span>
      </div>
      <time dateTime={paso.ocurridaEn}>{formatearFechaLarga(paso.ocurridaEn)}</time>
    </li>
  )
}

function Retirada({
  vacante,
  retirando,
  error,
  onRetirar,
}: {
  vacante: string
  retirando: boolean
  error: unknown
  onRetirar: () => void
}) {
  const [abierto, setAbierto] = useState(false)
  const dialogo = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = dialogo.current
    if (!el) return
    if (abierto && !el.open) el.showModal()
    if (!abierto && el.open) el.close()
  }, [abierto])

  return (
    <>
      <section className={estilos.retirada}>
        <p>
          Si ya no te interesa este puesto, puedes retirarte. Tus datos se conservan hasta que
          solicites su eliminación desde Privacidad.
        </p>
        <button
          type="button"
          className={estilos.botonRetirar}
          onClick={() => setAbierto(true)}
        >
          Retirar mi postulación
        </button>
      </section>

      <dialog
        ref={dialogo}
        className={estilos.aviso}
        aria-labelledby="titulo-retiro"
        aria-describedby="texto-retiro"
        onClose={() => setAbierto(false)}
      >
        <h2 id="titulo-retiro">
          ¿Retirarte de {vacante}?
        </h2>
        <p className={estilos.avisoTexto} id="texto-retiro">
          Dejarás de recibir avisos de esta vacante y{' '}
          <b>no se puede deshacer</b>. Para volver tendrías que postular de nuevo.
        </p>

        {error !== null && (
          <p className={estilos.fallo} role="alert">
            {error instanceof Error
              ? error.message
              : 'No pudimos retirar tu postulación. Vuelve a intentarlo.'}
          </p>
        )}

        <div className={estilos.avisoBotones}>
          <button
            type="button"
            className={estilos.seguir}
            onClick={() => setAbierto(false)}
          >
            Seguir en el proceso
          </button>
          <button
            type="button"
            className={estilos.confirmarRetiro}
            onClick={onRetirar}
            disabled={retirando}
          >
            {retirando ? 'Retirando…' : 'Sí, retirarme'}
          </button>
        </div>
      </dialog>
    </>
  )
}
