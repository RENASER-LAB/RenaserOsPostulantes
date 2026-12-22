/**
 * El caso ambar: se pide una evidencia mas antes de decidir.
 *
 * ⚠️ **El formulario esta completo y esta apagado, a proposito.**
 *
 * `DECISION_TURNO_CANDIDATO` existe en el backend, pero en `/api/v1/portal` no
 * hay ninguna ruta para esto: ni para leer que se esta pidiendo, ni para mandar
 * la respuesta, ni para saber por que ronda va. Se maqueto entero para poder
 * juzgarlo y para dejar escrito que hay que pedir:
 *
 *   GET  /decision/{uuid}          → { duda, ronda, maxRondas, escritoPor }
 *   POST /decision/{uuid}/respuesta → multipart: texto + adjunto opcional
 *
 * Mientras no existan, la pantalla NO finge. Los campos van deshabilitados, se
 * dice por que antes de que nadie escriba, y la accion que si funciona —el
 * correo del equipo— es la que se lleva el acento. Dejarlos escribibles para
 * fallar al pulsar seria la version peor: se pierde lo escrito, y lo que se
 * aprende es que la pantalla miente.
 */

import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { verPostulacion } from '@/api/portal'
import { numeroDeEtapa, rotuloDeEtapa } from '@/dominio/estados'
import { IconoDesplegar, IconoSobre } from '@/ui/Iconos'
import { rutas } from '@/rutas'
import { esPuertaCerrada } from '@/paginas/procesos/useVacanteRetirada'
import { Cargando, Fallo, VacanteRetirada } from '@/ui/Mensajes'
import { Horizonte } from '@/paginas/vacantes/Horizonte'
import estilos from './Decision.module.css'

const CORREO = 'talento@renaser.pe'

const QUE_PASA_DESPUES = [
  'El equipo revisa tu respuesta.',
  'Si resuelve la duda, toma una decisión.',
  'Si hace falta, puede pedirte una última aclaración.',
]

export function Decision() {
  const { uuid = '' } = useParams()

  const consulta = useQuery({
    queryKey: ['postulacion', uuid],
    queryFn: () => verPostulacion(uuid),
    enabled: uuid !== '',
  })

  if (consulta.isPending) return <Cargando que="Cargando tu proceso…" />
  // Es la consulta de su proceso: un 404 aquí es lo mismo que en su detalle, la
  // vacante ya no está.
  if (consulta.isError && esPuertaCerrada(consulta.error)) return <VacanteRetirada />
  if (consulta.isError) {
    return <Fallo error={consulta.error} reintentar={() => void consulta.refetch()} />
  }

  const { vacante, etapas } = consulta.data.resumen
  const rotulo = rotuloDeEtapa(numeroDeEtapa('DECISION', etapas), 'Decisión')
  const asunto = encodeURIComponent(`Evidencia adicional · ${vacante}`)

  return (
    <div className={estilos.pagina}>
      <Horizonte variante="paso" escena="faro">
        <Link className={estilos.volver} to={rutas.proceso(uuid)}>
          ← Volver a mi proceso
        </Link>
        <h1 className={estilos.titulo} data-seccion={rotulo}>Una pregunta más sobre tu postulación</h1>
        <p>{vacante}</p>
      </Horizonte>
      <section className={estilos.cabeza}>
        <p className={estilos.explicacion}>
          <b>Revisa tu correo.</b> El equipo quiere aclarar un punto antes de decidir.
          Responde al mensaje que recibiste o escríbenos si no lo encuentras.
        </p>
        <a
          className={estilos.escribir}
          href={`mailto:${CORREO}?subject=${asunto}`}
        >
          <IconoSobre tamano={19} /> Escribirle al equipo
        </a>
      </section>

      <div className={estilos.reparto}>
        <div className={estilos.columna}>
          <section className={estilos.bloque}>
            <h2 className={estilos.tituloBloque}>Cómo responder</h2>
            <p className={estilos.texto}>
              En el mensaje encontrarás la pregunta y por qué es importante para el puesto.
              Cuenta qué hiciste y cuál fue el resultado. Si ayuda, adjunta un documento,
              una captura o un enlace.
            </p>
            <p className={estilos.texto}>
              Por ahora recibimos tu respuesta por correo. Si no encuentras el mensaje,
              indica el nombre del puesto al escribir a
            </p>
            <a className={estilos.correo} href={`mailto:${CORREO}?subject=${asunto}`}>
              {CORREO}
            </a>
          </section>

          <details className={estilos.vistaPrevia}>
            <summary>
              <span>Formulario del portal <small>Aún no disponible</small></span>
              <IconoDesplegar />
            </summary>

            <p className={estilos.todaviaNo} id="por-que-no-envia" role="status">
              Este formulario es una vista previa. Envía tu respuesta por correo.
            </p>

            {/*
              `fieldset` deshabilitado: apaga todo lo de dentro con un atributo,
              y el lector de pantalla lo anuncia como grupo inactivo en lugar de
              leer campos que no se pueden usar.
            */}
            <fieldset className={estilos.formulario} disabled>
              <div className={estilos.grupo}>
                <label className={estilos.etiqueta} htmlFor="respuesta">
                  Cuéntalo con tus palabras
                </label>
                <textarea
                  className={estilos.escrito}
                  id="respuesta"
                  placeholder="Qué hiciste, a quién acudiste y cómo terminó."
                />
                <span className={estilos.pista}>Sin límite de palabras.</span>
              </div>

              <div className={estilos.grupo}>
                <span className={estilos.etiqueta}>Adjunta algo, si ayuda (opcional)</span>
                <div className={estilos.adjuntar}>
                  <span className={estilos.adjuntarTexto}>
                    Un documento, una captura, un enlace.
                  </span>
                  <span className={estilos.botones}>
                    <button className={estilos.boton} type="button" data-rotulo="Subir archivo">
                      Subir archivo
                    </button>
                    <button className={estilos.boton} type="button" data-rotulo="Pegar enlace">
                      Pegar enlace
                    </button>
                  </span>
                </div>
              </div>
            </fieldset>

            <div className={estilos.envio}>
              <span className={estilos.ronda}>
                Como mucho te pediremos una respuesta más después de esta.
              </span>
              {/*
                ⚠️ **Era un `<span aria-disabled>` y no se enfocaba.** Quien
                navega con teclado pasaba del correo al pie sin que nada le
                dijera por que 630 px de formulario no hacen nada. Un `<button
                disabled>` si aparece en el arbol, y `aria-describedby` lo ata al
                aviso ambar que lo explica.
              */}
              <button
                type="button"
                className={estilos.enviar}
                disabled
                aria-describedby="por-que-no-envia"
                data-rotulo="Enviar respuesta"
              >
                Enviar respuesta
              </button>
            </div>
          </details>
        </div>

        <aside className={estilos.columna}>
          <section className={`${estilos.bloque} ${estilos.hundido}`}>
            <h2 className={estilos.tituloBloque}>Qué pasa después</h2>
            <ol className={estilos.pasos} role="list">
              {QUE_PASA_DESPUES.map((paso, i) => (
                <li className={estilos.paso} key={paso}>
                  <b className={estilos.numeroPaso} aria-hidden="true">{i + 1}</b>
                  {paso}
                </li>
              ))}
            </ol>
          </section>

          <section className={estilos.bloque}>
            <h2 className={estilos.tituloBloque}>Sin prisa</h2>
            <p className={estilos.texto}>
              Esto no caduca en horas. Tómate el tiempo de prepararlo bien.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
