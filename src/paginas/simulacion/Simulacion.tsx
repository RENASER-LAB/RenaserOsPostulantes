/**
 * La simulacion de trabajo: elegir fecha y, ya inscrito, ver la agenda.
 *
 * Son dos momentos en una misma ruta y nunca coinciden: mientras no hay
 * inscripcion se enseñan las fechas, y en cuanto la hay se enseña la sesion.
 * Lo decide el backend, que contesta 404 al pedir «mi sesion» si todavia no se
 * eligio ninguna.
 *
 * Las fechas y sus plazas vienen del servidor, igual que los tramos de la
 * sesion. Nada de esto se escribe a mano.
 */

import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { inscribirse, miSesion, sesionesDisponibles } from '@/api/simulacion'
import { ErrorApi } from '@/api/cliente'
import { formatearFechaLarga, horaDelTramo } from '@/dominio/reloj'
import { usePantallaAbierta } from '@/paginas/procesos/useVacanteRetirada'
import { rutas } from '@/rutas'
import { useAviso } from '@/ui/Avisos'
import { Cargando, Fallo, VacanteRetirada } from '@/ui/Mensajes'
import { IconoAbrirFuera, IconoVisto } from '@/ui/Iconos'
import { Vacio } from '@/ui/Vacio'
import { useInicioDeEtapa } from '../unaPorPantalla/useInicioDeEtapa'
import { Horizonte } from '@/paginas/vacantes/Horizonte'
import estilos from './Simulacion.module.css'
import { useRotuloDeEtapa } from '@/paginas/procesos/useRotuloDeEtapa'

function lugarDeSesion({ lugar, modalidad }: { lugar: string | null; modalidad: string }) {
  const tipo = modalidad === 'REMOTA' ? 'Remota' : modalidad === 'PRESENCIAL' ? 'Presencial' : modalidad
  return [lugar, tipo].filter(Boolean).join(' · ')
}

export function Simulacion() {
  const { uuid = '' } = useParams()
  // «Etapa N / Simulación»: N es su lugar en el recorrido de la vacante (V95).
  const rotulo = useRotuloDeEtapa(uuid, 'SIMULACION', 'Simulación')
  const avisar = useAviso()
  const cache = useQueryClient()
  const [elegida, setElegida] = useState<number | null>(null)
  // Se guarda la causa y no solo el texto: un 404 al confirmar no se enseña mientras se
  // comprueba si es que la empresa retiró la vacante con la lista abierta.
  const [fallo, setFallo] = useState<{ causa: unknown; texto: string } | null>(null)

  // Si ya esta inscrito, esta consulta trae la sesion. Si no, el backend
  // responde 404 y hay que enseñar las fechas disponibles.
  const inscripcion = useQuery({
    queryKey: ['mi-sesion', uuid],
    queryFn: () => miSesion(uuid),
    enabled: uuid !== '',
    retry: (intentos, causa) =>
      causa instanceof ErrorApi && causa.esAjeno ? false : intentos < 2,
  })

  const yaInscrito = inscripcion.isSuccess
  const tituloConfirmacion = useRef<HTMLHeadingElement>(null)
  useInicioDeEtapa(yaInscrito, tituloConfirmacion)

  const disponibles = useQuery({
    queryKey: ['sesiones', uuid],
    queryFn: () => sesionesDisponibles(uuid),
    enabled: uuid !== '' && inscripcion.isError,
  })

  // Sin inscripción, el 404 de «mi sesión» es lo normal; el de las fechas no. Si
  // tampoco hay fechas que pedir, se le pregunta a su proceso: puede que la
  // empresa haya retirado la vacante. Con la lista abierta desde antes, quien se
  // entera es «Confirmar asistencia», que ya vuelve a pedir las fechas al fallar.
  const { retirada, seEnsena } = usePantallaAbierta(uuid, ['sesiones', uuid], disponibles)
  const error = fallo !== null && seEnsena(fallo.causa) ? fallo.texto : null

  const inscripcionNueva = useMutation({
    mutationFn: (sesionId: number) => inscribirse(uuid, sesionId),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['mi-sesion', uuid] })
      await cache.invalidateQueries({ queryKey: ['postulaciones'] })
      avisar('Asistencia confirmada.')
    },
    onError: async (causa) => {
      setFallo({
        causa,
        texto: causa instanceof Error ? causa.message : 'No pudimos confirmar la fecha.',
      })

      // El motivo mas probable de que esto falle es que la sesion se llenara
      // entre que se cargo la lista y se pulso el boton. Enseñar el error sobre
      // una lista que ya no es cierta deja al candidato eligiendo entre fechas
      // que no existen, asi que se vuelve a pedir.
      setElegida(null)
      await cache.invalidateQueries({ queryKey: ['sesiones', uuid] })
    },
  })

  if (inscripcion.isPending) return <Cargando que="Revisando tu simulación…" />

  // ---------- Ya tiene fecha ----------

  if (yaInscrito) {
    const s = inscripcion.data
    const donde = lugarDeSesion(s)

    return (
      <div className={estilos.pagina}>
        <Horizonte variante="paso" escena="conversar">
          <Link className={estilos.volver} to={rutas.proceso(uuid)}>
            ← Volver a mi proceso
          </Link>
          <h1 ref={tituloConfirmacion} tabIndex={-1} className={estilos.titular} data-seccion={rotulo}>Tu fecha está reservada.</h1>
          <p className={estilos.bajada}>
            Revisa la hora y los datos de tu sesión de simulación.
          </p>
        </Horizonte>

        {/*
          Sin acento: aqui ya no hay nada que hacer hasta el dia de la sesion, y
          el indigo significa exactamente lo contrario.
        */}
        <div className={estilos.confirmada}>
          <h2 className={estilos.cuandoGrande}>{formatearFechaLarga(s.fechaHora)}</h2>
          <span className={estilos.asistira}><IconoVisto tamano={17} /> Asistencia confirmada</span>
          <p className={estilos.detalleSesion}>
            {donde ? `${donde} · ` : ''}
            {s.duracionMinutos} minutos
          </p>
        </div>

        <div className={`${estilos.bloque} ${estilos.hundido}`}>
          <h2 className={estilos.tituloBloque}>Qué llevar</h2>
          <p className={estilos.textoBloque}>
            {s.modalidad === 'REMOTA'
              ? 'Ten a mano tu documento de identidad. Comprueba tu conexión y entra diez minutos antes.'
              : 'Tu documento de identidad y tu computadora con cargador. Llega diez minutos antes.'}
          </p>
          {s.enlace && (
            <a className={estilos.enlaceSesion} href={s.enlace} target="_blank" rel="noreferrer">
              Abrir enlace de la sesión <IconoAbrirFuera tamano={16} />
            </a>
          )}
        </div>

        {s.enunciado && (
          <div className={estilos.bloque}>
            <h2 className={estilos.tituloBloque}>Sobre la sesión</h2>
            <p className={estilos.textoBloque}>{s.enunciado}</p>
          </div>
        )}

        {s.tramos.length > 0 && (
          <div className={estilos.bloque}>
            <h2 className={estilos.tituloBloque}>Así se desarrolla</h2>
            <div className={estilos.agenda}>
              {s.tramos.map((t) => (
                <div className={estilos.tramo} key={t.codigo}>
                  <span className={estilos.hora}>{horaDelTramo(s.fechaHora, t.minutoInicio)}</span>
                  <span className={estilos.queHay}>
                    {t.nombre}
                    <span className={estilos.duracion}>
                      {t.minutoFin - t.minutoInicio} minutos
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Es una regla del producto, no un adorno: la matriz de informacion no
            se entrega entera a proposito. */}
        <p className={estilos.preguntar}>
          Hay datos del encargo que no te vamos a dar de entrada. <b>Preguntar es parte
          de lo que se mira</b>.
        </p>
      </div>
    )
  }

  // ---------- Su vacante ya no existe ----------

  if (retirada === 'retirada') return <VacanteRetirada />

  // La lista puede cambiar mientras la persona decide. Se confirma únicamente una
  // fecha que sigue disponible y coincide con la que tiene a la vista.
  const seleccion = disponibles.data?.find((s) => s.id === elegida && s.plazasLibres > 0)

  return (
    <div className={estilos.pagina}>
      <Horizonte variante="paso" escena="conversar">
        <Link className={estilos.volver} to={rutas.proceso(uuid)}>
          ← Volver a mi proceso
        </Link>
        <h1 className={estilos.titular} data-seccion={rotulo}>Elige tu fecha.</h1>
        <p className={estilos.bajada}>
          La simulación de trabajo es una sesión grupal, y trabajarás en tu propia pantalla
          dentro del sistema.
        </p>
      </Horizonte>

      {(disponibles.isPending || (disponibles.isError && retirada === 'comprobando')) && (
        <Cargando que="Buscando fechas disponibles…" />
      )}
      {disponibles.isError && retirada === 'no' && (
        <Fallo error={disponibles.error} reintentar={() => void disponibles.refetch()} />
      )}

      {/* Mientras se comprueba si la vacante sigue, no se deja elegir entre fechas de una
          lista que quizá ya no existe. */}
      {disponibles.data &&
        retirada === 'no' &&
        (disponibles.data.length === 0 ? (
          <Vacio titulo="Todavía no hay fechas con cupo">
            En cuanto se publique una sesión para tu vacante te avisaremos y aparecerá
            aquí.
          </Vacio>
        ) : (
          <>
            <div className={estilos.fechas} role="radiogroup" aria-label="Fechas de simulación">
              {disponibles.data.map((s) => {
                const llena = s.plazasLibres <= 0
                const marcada = seleccion?.id === s.id
                const donde = lugarDeSesion(s)
                return (
                  <label
                    className={[
                      estilos.fecha,
                      marcada ? estilos.elegida : '',
                      llena ? estilos.llena : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    key={s.id}
                  >
                    <input
                      className={estilos.radio}
                      type="radio"
                      name="fecha"
                      checked={marcada}
                      disabled={llena || inscripcionNueva.isPending}
                      onChange={() => {
                        setElegida(s.id)
                        setFallo(null)
                      }}
                    />
                    <span className={estilos.marca} aria-hidden="true" />
                    <span className={estilos.cuando}>
                      <b className={estilos.dia}>{formatearFechaLarga(s.fechaHora)}</b>
                      <span className={estilos.donde}>
                        {s.duracionMinutos} minutos{donde ? ` · ${donde}` : ''}
                      </span>
                    </span>
                    <span
                      className={`${estilos.plazas}${s.plazasLibres === 1 ? ` ${estilos.ultima}` : ''}`}
                    >
                      {llena
                        ? 'Sin plazas'
                        : `${s.plazasLibres} ${s.plazasLibres === 1 ? 'plaza' : 'plazas'}`}
                    </span>
                  </label>
                )
              })}
            </div>

            <p className={estilos.seLlenan}>
              Las plazas se van ocupando. Si se llenan todas antes de que elijas, esta
              pantalla te lo dirá y te avisaremos en cuanto abramos otra fecha.
            </p>

            {error && (
              <p className={estilos.fallo} role="alert">
                {error}
              </p>
            )}

            <div className={estilos.confirmar}>
              <button
                className={estilos.enviar}
                type="button"
                disabled={!seleccion || inscripcionNueva.isPending}
                aria-describedby="fecha-a-confirmar"
                onClick={() => {
                  if (seleccion) inscripcionNueva.mutate(seleccion.id)
                }}
                data-rotulo={inscripcionNueva.isPending ? 'Confirmando…' : 'Confirmar asistencia'}
              >
                {inscripcionNueva.isPending ? 'Confirmando…' : 'Confirmar asistencia'}
              </button>
              <span className={estilos.porCorreo} id="fecha-a-confirmar">
                <b>
                  {seleccion
                    ? formatearFechaLarga(seleccion.fechaHora)
                    : elegida === null ? 'Elige una fecha para confirmar.' : 'Esta fecha ya no tiene cupo. Elige otra.'}
                </b>
                Recibirás la confirmación por correo. Para cambiar de fecha después,
                tendrás que escribirle al equipo.
              </span>
            </div>
          </>
        ))}
    </div>
  )
}
