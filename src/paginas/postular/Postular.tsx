/**
 * Postular.
 *
 * **Aquí vive el único descarte automático de todo el sistema.** El backend
 * comprueba los requisitos indispensables que el candidato confirma, y cualquiera
 * activo sin confirmar cierra la postulación en el acto, con la regla exacta
 * escrita en su historial. No hay vuelta atrás ni segunda oportunidad en esa
 * vacante.
 *
 * De ahí salen las tres decisiones de esta pantalla:
 *
 *   - **Los requisitos son preguntas de sí o no, no casillas.** Una casilla se
 *     marca sin leer; una pregunta hay que contestarla. Y no se puede enviar
 *     dejando alguna sin responder.
 *   - **Responder «no» no bloquea el envío: lo explica.** Impedirlo sería
 *     decidir por él. Lo que hace la pantalla es decir en voz alta lo que va a
 *     pasar y dejar que elija con esa información.
 *   - **El currículum se valida antes de salir** —formato y tamaño— porque un
 *     rebote del servidor después de subir 10 MB es la peor forma de enterarse.
 *
 * El permiso de este proceso se registra al enviar. La empresa del encabezado
 * enlaza sus condiciones y el botón indica a quién se dirige la postulación.
 */

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { verPerfil } from '@/api/perfil'
import { postular, verVacante } from '@/api/portal'
import type { Pretension, RequisitoPublico } from '@/api/tipos'
import { COMO_SE_ESCRIBE, aCifra } from '@/dominio/dinero'
import { rutas } from '@/rutas'
import { AreaTexto, Campo } from '@/ui/campos/Campo'
import { enfocarPrimerCampoConError, enfocarSinTapar } from '@/ui/campos/enfocarSinTapar'
import {
  IconoAviso, IconoBillete, IconoCandado, IconoDesplegar, IconoDocumento,
  IconoEnlace, IconoFlechaDerecha, IconoObjetivo, IconoSubir, IconoVisto,
} from '@/ui/Iconos'
import { Remuneracion } from '@/ui/Remuneracion'
import { Horizonte } from '@/paginas/vacantes/Horizonte'
import { Avance } from './Avance'
import estilos from './Postular.module.css'

/**
 * El centro de la banda del perfil, que es lo que se le propone.
 *
 * Mismo criterio que el backend (`Remuneracion.sugerirDesdeElPerfil`): con la
 * banda entera, el punto medio redondeado; con media banda, lo que haya; sin
 * nada, nada — y entonces el campo sale vacio, que es el caso de casi todo el
 * mundo.
 */
function sugerirDelPerfil(p: Pretension | null | undefined): number | undefined {
  if (!p) return undefined
  const min = typeof p.min === 'number' ? p.min : undefined
  const max = typeof p.max === 'number' ? p.max : undefined
  if (min === undefined && max === undefined) return undefined
  if (min === undefined) return max
  if (max === undefined) return min
  return Math.round((min + max) / 2)
}

/** El mismo tope que aplica el backend: pasarlo devuelve 413. */
const MAXIMO_CV = 10 * 1024 * 1024
const FORMATOS = ['.pdf', '.doc', '.docx']

type Respuesta = 'si' | 'no'

/**
 * La puerta, y el unico motivo por el que existe: la `key`.
 *
 * ⚠️ **React Router NO remonta el elemento cuando solo cambia el parametro de
 * la ruta.** `/vacantes/7/postular` y `/vacantes/8/postular` son el mismo
 * `element`, asi que sin esta linea el estado del formulario sobrevivia al
 * cambio de vacante: quien tecleaba 4200 para un puesto en soles, volvia atras y
 * abria otro en dolares se encontraba su 4200 intacto bajo una etiqueta que
 * decia «(USD)» — y `tocoLaPretension` seguia en true, asi que el prellenado del
 * perfil tampoco corregia nada.
 *
 * La `key` con el id de la vacante lo resuelve entero: cada convocatoria estrena
 * formulario, que es lo que cualquiera espera al abrir otra.
 */
export function Postular() {
  const { vacanteId = '' } = useParams()
  return <FormularioDePostular key={vacanteId} vacanteId={vacanteId} />
}

function FormularioDePostular({ vacanteId }: { vacanteId: string }) {
  const navegar = useNavigate()
  const cache = useQueryClient()
  const campoArchivo = useRef<HTMLInputElement>(null)
  const accionCv = useRef<HTMLButtonElement>(null)
  const dialogo = useRef<HTMLDialogElement>(null)

  const [cv, setCv] = useState<File | null>(null)
  /**
   * Si sube uno distinto **solo para esta vacante**.
   *
   * ⚠️ Y de verdad es solo para esta: el currículum del perfil no cambia. Es lo
   * que permite mandar una versión a medida sin reescribir lo que la persona
   * decidió dejar guardado.
   */
  const [otroCv, setOtroCv] = useState(false)
  const [encima, setEncima] = useState(false)
  const [resultado, setResultado] = useState('')
  const [portafolio, setPortafolio] = useState('')
  const [linkedin, setLinkedin] = useState('')
  const [github, setGithub] = useState('')
  /**
   * Cuanto quiere ganar aqui.
   *
   * Nace vacio y lo rellena un efecto cuando llega su perfil: ver `sugerido`.
   * Un `useState(calculo)` no serviria — el perfil todavia no ha llegado cuando
   * este componente se monta, y el valor inicial se calcula una sola vez.
   */
  const [pretension, setPretension] = useState('')
  const [tocoLaPretension, setTocoLaPretension] = useState(false)
  const [respuestas, setRespuestas] = useState<Record<number, Respuesta>>({})
  const [errores, setErrores] = useState<{
    cv?: string
    resultado?: string
    requisitos?: string
    pretension?: string
  }>({})
  const [fallo, setFallo] = useState<string | null>(null)

  const vacante = useQuery({
    queryKey: ['vacante', vacanteId],
    queryFn: () => verVacante(vacanteId),
    enabled: vacanteId !== '',
  })

  /**
   * El currículum que ya tiene guardado, si lo tiene.
   *
   * Un fallo aquí NO impide postular: se cae al camino de siempre, que es subir
   * el archivo en el momento. Perder una postulación porque no se pudo leer el
   * perfil sería exactamente al revés de para qué está el perfil.
   */
  const perfil = useQuery({ queryKey: ['perfil'], queryFn: verPerfil })
  const elDelPerfil = perfil.data?.cv ?? null

  /**
   * Lo que se le propone, sacado de la banda de su perfil.
   *
   * **El centro de la banda, no el borde bajo.** Quien puso «3000 a 4000» no
   * esta diciendo que quiera 3000: esta diciendo que su expectativa vive ahi
   * dentro. Prellenar con el minimo le regalaria a la empresa el borde bajo de
   * su propia expectativa cada vez que alguien pulsa enviar sin mirar.
   *
   * `undefined` si no tiene nada guardado, que es el caso de casi todo el
   * mundo: entonces el campo sale vacio y lo escribe el.
   */
  const sugerido = sugerirDelPerfil(perfil.data?.pretension)

  /*
    Se rellena UNA vez, cuando llega el perfil, y nunca vuelve a pisarlo.

    `tocoLaPretension` es lo que lo garantiza: sin esa bandera, una revalidacion
    de react-query —cambiar de pestaña y volver— reescribiria encima del numero
    que la persona acaba de teclear. Es el mismo fallo que el CV tuvo y que
    arreglo esperar al perfil antes de pintar.
  */
  useEffect(() => {
    if (!tocoLaPretension && pretension === '' && sugerido !== undefined) {
      setPretension(String(sugerido))
    }
  }, [sugerido, tocoLaPretension, pretension])

  const envio = useMutation({
    mutationFn: postular,
    onSuccess: async ({ codigo }) => {
      await cache.invalidateQueries({ queryKey: ['postulaciones'] })
      // La campana de la cabecera: postular puede dejar ya un aviso —«no continúa»— y el
      // contador lo suma sin recargar (AC-10).
      void cache.invalidateQueries({ queryKey: ['avisos'] })
      // V72: tampoco sin banco se abre la prueba al postular. El pase espera la nota del
      // currículum y exige la mínima de la vacante. A sus procesos, como siempre.
      navegar(rutas.procesos(), { state: { postulacionEnviada: codigo } })
    },
    onError: (causa) =>
      setFallo(
        causa instanceof Error
          ? causa.message
          : 'No pudimos enviar tu postulación. Vuelve a intentarlo.',
      ),
  })

  /*
    ⚠️ **También se espera al perfil, no solo a la vacante.** Mientras su
    consulta estaba pendiente, `elDelPerfil` era null y la pantalla pintaba la
    zona de arrastrar; al llegar la respuesta saltaba a «Es el que tienes
    guardado en tu perfil». Con conexión lenta daba tiempo a empezar a arrastrar
    un archivo y que la interfaz cambiara debajo.
  */
  if (vacante.isPending || perfil.isPending) {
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

  if (vacante.isError) {
    return (
      <div className={estilos.pagina}>
        <Link className={estilos.volver} to={rutas.vacantes()}>
          ← Volver a las vacantes
        </Link>
        <div className={estilos.marco}>
          <h1>No pudimos cargar este puesto.</h1>
          <p className={estilos.marcoTexto}>
            {vacante.error instanceof Error
              ? vacante.error.message
              : 'No pudimos conectar con el servidor.'}
          </p>
          <button
            type="button"
            className={estilos.reintentar}
            onClick={() => void vacante.refetch()}
            data-rotulo="Intentar de nuevo"
          >
            Intentar de nuevo
          </button>
        </div>
      </div>
    )
  }

  const v = vacante.data
  const requisitos: RequisitoPublico[] = Array.isArray(v.requisitosObjetivos)
    ? v.requisitosObjetivos
    : []
  /**
   * El trato: si la empresa publica lo que paga, el tiene que decir lo suyo.
   *
   * Y si no lo publica, no se le pide **ni como opcional**: aceptarle un numero
   * mientras la empresa esconde el suyo es justo el desequilibrio que esto vino
   * a romper. El campo no sale en absoluto.
   */
  const exigePretension = v.remuneracion?.tipo !== undefined
    && v.remuneracion.tipo !== 'OCULTA'

  const sinResponder = requisitos.filter((r) => respuestas[r.id] === undefined)
  const noCumple = requisitos.filter((r) => respuestas[r.id] === 'no')

  const rotuloEnvio = v.nombreEmpresa ? `Enviar mi postulación a ${v.nombreEmpresa}` : 'Enviar mi postulación'
  const guardado = !otroCv && elDelPerfil
  const archivo = guardado
    ? { nombre: guardado.nombre, peso: guardado.tamano }
    : cv && { nombre: cv.name, peso: cv.size }
  const enlaces = [portafolio, linkedin, github].filter((valor) => valor.trim()).length

  // Los botones de cada estado se sustituyen al cambiar de archivo. El foco
  // sigue en la acción disponible, incluso al volver al currículum del perfil.
  function cambiarCv(otro: boolean) {
    setOtroCv(otro)
    setCv(null)
    setErrores((e) => ({ ...e, cv: undefined }))
    requestAnimationFrame(() => enfocarSinTapar(accionCv.current))
  }

  function elegirArchivo(archivo: File | undefined) {
    if (!archivo) return
    setErrores((e) => ({ ...e, cv: undefined }))

    const extension = archivo.name.slice(archivo.name.lastIndexOf('.')).toLowerCase()
    if (!FORMATOS.includes(extension)) {
      setErrores((e) => ({
        ...e,
        cv: `«${archivo.name}» no es un PDF ni un Word. Convierte tu currículum a PDF y vuelve a intentarlo.`,
      }))
      return
    }
    if (archivo.size > MAXIMO_CV) {
      setErrores((e) => ({
        ...e,
        cv: `Tu archivo pesa ${pesoLegible(archivo.size)} y el máximo son 10 MB. Guárdalo como PDF comprimido o quita las imágenes más pesadas.`,
      }))
      return
    }
    setCv(archivo)
    requestAnimationFrame(() => enfocarSinTapar(accionCv.current))
  }

  function soltar(evento: DragEvent) {
    evento.preventDefault()
    setEncima(false)
    elegirArchivo(evento.dataTransfer.files[0])
  }

  /** Lo que falta por rellenar. Vacío significa que se puede enviar. */
  function revisar() {
    const nuevos: typeof errores = {}
    // Sin currículum guardado y sin adjuntar uno no hay postulación. Con uno
    // guardado, no adjuntar nada es lo normal: se usa el suyo.
    if (!archivo) {
      nuevos.cv = 'Adjunta tu currículum para continuar.'
    }
    if (!resultado.trim()) {
      nuevos.resultado = 'Cuéntanos un resultado del que te sientas orgulloso.'
    }
    if (exigePretension) {
      // `aCifra` y no `Number`: `Number('3,500')` vale 3.5, y pasaria las tres
      // comprobaciones de abajo dejando registrado que pide S/ 3.50. Ver
      // `dominio/dinero`.
      const numero = aCifra(pretension)
      if (pretension.trim() === '') {
        nuevos.pretension = 'Dinos cuánto quieres ganar al mes.'
      } else if (numero === null || numero <= 0) {
        nuevos.pretension = v.remuneracion.moneda && v.remuneracion.moneda !== 'PEN'
          ? 'Escribe la cifra mensual en números enteros, sin decimales.'
          : COMO_SE_ESCRIBE
      } else if (numero > 1_000_000) {
        // El mismo techo que aplica el backend. Que salte aqui evita que descubra
        // el dedo de mas despues de haber subido 10 MB de curriculum.
        nuevos.pretension = 'Esa cifra parece un error de tecleo: revísala.'
      }
    }
    if (sinResponder.length > 0) {
      nuevos.requisitos =
        sinResponder.length === 1
          ? 'Falta responder un requisito.'
          : `Faltan ${sinResponder.length} requisitos por responder.`
    }
    return nuevos
  }

  // El índice y el envío comparten una única definición de lo obligatorio.
  // Solo se muestran errores al intentar enviar o al elegir un archivo inválido.
  const pendientes = revisar()
  const completo = Object.keys(pendientes).length === 0

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (envio.isPending) return
    setFallo(null)

    setErrores(pendientes)
    if (!completo) {
      requestAnimationFrame(() => enfocarPrimerCampoConError())
      return
    }

    // Si dijo que no cumple alguno, la postulación se va a cerrar sola. No se
    // le impide enviarla —eso sería decidir por él— pero no puede pasar sin
    // saberlo.
    if (noCumple.length > 0) {
      dialogo.current?.showModal()
      return
    }

    mandar()
  }

  function mandar() {
    dialogo.current?.close()
    envio.mutate({
      vacanteId: v.id,
      // null significa «usa el de mi perfil». Ver `postular` en `api/portal.ts`.
      cv: otroCv || !elDelPerfil ? cv : null,
      resultadoOrgulloso: resultado.trim(),
      portafolio: portafolio.trim() || undefined,
      linkedin: linkedin.trim() || undefined,
      github: github.trim() || undefined,
      requisitosConfirmados: requisitos
        .filter((r) => respuestas[r.id] === 'si')
        .map((r) => r.id),
      // El servidor registra el permiso de la empresa por cada envío, aparte del registro.
      aceptaTratamiento: true,
      // Solo si la vacante lo pide. El backend lo ignoraria igualmente, pero
      // mandarlo escribiria en su registro un numero que nadie le pidio.
      ...(exigePretension
        ? {
            // El `??` no puede saltar: `revisar()` ya cortó el envío si no es
            // una cifra. Está para que el tipo sea `number` y no `number | null`.
            pretensionMonto: aCifra(pretension) ?? 0,
            pretensionMoneda: v.remuneracion.moneda ?? 'PEN',
          }
        : {}),
    })
  }

  return (
    <div className={estilos.pagina} data-listo={completo && noCumple.length === 0}>
      <Horizonte variante="paso" escena="postular">
        <Link className={estilos.volver} to={rutas.vacante(v.id)}>
          ← Volver al puesto
        </Link>
        <h1>Tu <span className={estilos.acento}>postulación</span></h1>
        <span>
          {v.titulo} ·{' '}
          <Link
            className={estilos.empresa}
            to={rutas.politica(rutas.anclaDeLosTextos, vacanteId)}
            target="_blank"
            rel="noreferrer"
            aria-label={v.nombreEmpresa ? `${v.nombreEmpresa} · Política de privacidad de esta postulación` : undefined}
            title="Política de privacidad de esta postulación"
          >
            {v.nombreEmpresa || 'Privacidad de la vacante'} <IconoCandado tamano={14} />
          </Link>
        </span>
      </Horizonte>

      <div className={estilos.contenido}>
        <Avance
          pendientes={pendientes}
          conSueldo={exigePretension}
          conRequisitos={requisitos.length > 0}
        />
        <form className={estilos.formulario} onSubmit={enviar} noValidate>
          <section className={estilos.bloque} data-bloque-del-campo="" id="postular-cv">
            <h2 className={estilos.tituloBloque}><IconoDocumento />Tu currículum</h2>
            {archivo ? (
              <div className={estilos.elegido}>
                <span className={estilos.marcaElegido}><IconoVisto tamano={19} /></span>
                <span className={estilos.nombreArchivo}>
                  {archivo.nombre}
                  <span className={estilos.detalle}>
                    {guardado ? 'Guardado en tu perfil' : 'Adjunto'} · {pesoLegible(archivo.peso)}
                  </span>
                </span>
                <button
                  ref={accionCv}
                  type="button"
                  className={estilos.cambiar}
                  onClick={() => cambiarCv(Boolean(elDelPerfil))}
                >
                  {guardado ? 'Usar otro solo para esta vacante' : 'Cambiar'}
                </button>
              </div>
            ) : (
              <div
                className={`${estilos.zona}${encima ? ` ${estilos.encima}` : ''}${
                  errores.cv ? ` ${estilos.conError}` : ''
                }`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setEncima(true)
                }}
                onDragLeave={(e) => {
                  if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) {
                    setEncima(false)
                  }
                }}
                onDrop={soltar}
              >
                <IconoSubir tamano={26} />
                <span className={estilos.zonaTexto}>
                  {encima ? 'Suelta tu currículum aquí' : 'Arrastra tu currículum aquí'}
                  <span className={estilos.detalle} id="formatos-cv">PDF o Word · hasta 10 MB</span>
                </span>
                <button
                  ref={accionCv}
                  type="button"
                  className={estilos.elegir}
                  data-rotulo="Buscar en mi equipo"
                  onClick={() => campoArchivo.current?.click()}
                  aria-invalid={errores.cv ? true : undefined}
                  aria-describedby={errores.cv ? 'formatos-cv error-cv' : 'formatos-cv'}
                >
                  Buscar en mi equipo
                </button>
              </div>
            )}

            <input
              ref={campoArchivo}
              className={estilos.oculto}
              type="file"
              aria-label="Tu currículum para esta vacante"
              accept={FORMATOS.join(',')}
              tabIndex={-1}
              onChange={(e) => {
                elegirArchivo(e.target.files?.[0])
                // Si pulsa «Cambiar» puede volver a elegir el mismo archivo.
                e.target.value = ''
              }}
            />

            {errores.cv && (
              <p className={estilos.resumenErrores} id="error-cv" role="alert">
                {errores.cv}
              </p>
            )}

            {otroCv && elDelPerfil && (
              <p className={estilos.avisoOtroCv}>
                El archivo se usará <b>solo para esta vacante</b>. El de tu perfil se conserva.{' '}
                <button type="button" className={estilos.cambiar} onClick={() => cambiarCv(false)}>
                  Usar el de mi perfil
                </button>
              </p>
            )}

            <p className={estilos.anonimo}>
              <IconoCandado tamano={17} />
              <span>Ocultamos tu edad, sexo y estado civil antes de analizar tu currículum.</span>
            </p>
          </section>

          <section className={estilos.bloque} data-bloque-del-campo="" id="postular-resultado">
            <h2 className={estilos.tituloBloque}><IconoObjetivo />Un logro que te represente</h2>
            <AreaTexto
              etiqueta="Cuéntalo con tus palabras"
              ayuda="¿Qué reto enfrentaste, qué hiciste y qué cambió gracias a tu trabajo?"
              placeholder="Por ejemplo, organicé los turnos del equipo y redujimos la espera de 30 a 10 minutos."
              rows={4}
              required
              value={resultado}
              onChange={(e) => {
                setResultado(e.target.value)
                if (errores.resultado && e.target.value.trim()) setErrores((x) => ({ ...x, resultado: undefined }))
              }}
              error={errores.resultado}
            />
          </section>

          {exigePretension && (
            <section className={estilos.bloque} data-bloque-del-campo="" id="postular-pretension">
              <h2 className={estilos.tituloBloque}><IconoBillete />Expectativa salarial</h2>
              <div className={estilos.sueldo}>
                <div className={estilos.loQueOfrecen}>
                  <Remuneracion remuneracion={v.remuneracion} enFicha />
                </div>
                <Campo
                  etiqueta={`Tu pretensión mensual (${v.remuneracion.moneda ?? 'PEN'})`}
                  ayuda="Monto bruto antes de descuentos."
                  required
                  type="text"
                  inputMode="decimal"
                  value={pretension}
                  onChange={(e) => {
                    setTocoLaPretension(true)
                    setPretension(e.target.value)
                    setErrores((x) => ({ ...x, pretension: undefined }))
                  }}
                  error={errores.pretension}
                />
              </div>
            </section>
          )}

          <details className={estilos.opcionales}>
            <summary>
              <IconoEnlace />
              <span>
                Enlaces opcionales
                <span className={estilos.detalle}>
                  {enlaces === 0
                    ? 'Portafolio, LinkedIn o GitHub'
                    : enlaces === 1 ? '1 enlace incluido' : `${enlaces} enlaces incluidos`}
                </span>
              </span>
              <IconoDesplegar tamano={21} />
            </summary>
            <div className={estilos.enlaces}>
              <Campo
                etiqueta="Portafolio"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={portafolio}
                onChange={(e) => setPortafolio(e.target.value)}
              />
              <Campo
                etiqueta="LinkedIn"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
              />
              <Campo
                etiqueta="GitHub u otro"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
              />
            </div>
          </details>

          {requisitos.length > 0 && (
            <section className={estilos.requisitos} data-bloque-del-campo="" id="postular-requisitos">
              <h2 className={estilos.tituloBloque}><IconoAviso />Requisitos indispensables</h2>
              <p className={estilos.explicacion}>Indica si cumples cada requisito.</p>
              <div className={estilos.listaRequisitos}>
                {requisitos.map((r) => (
                  <Requisito
                    key={r.id}
                    requisito={r}
                    respuesta={respuestas[r.id]}
                    invalido={errores.requisitos !== undefined && respuestas[r.id] === undefined}
                    onResponder={(valor) => {
                      setRespuestas((v) => ({ ...v, [r.id]: valor }))
                    }}
                  />
                ))}
              </div>

              {errores.requisitos && pendientes.requisitos && (
                <p className={estilos.faltaResponder} role="alert" id="error-requisitos">
                  {pendientes.requisitos}
                </p>
              )}

              {noCumple.length > 0 && (
                <p className={estilos.consecuencia} role="status">
                  <span>
                    Marcaste «No» en {noCumple.length === 1 ? 'un requisito' : `${noCumple.length} requisitos`}.
                    Si envías la postulación, <b>no podrás volver a postular a este puesto</b>.
                    Puedes revisar tus respuestas antes de enviarla.
                  </span>
                </p>
              )}
            </section>
          )}

          <div className={estilos.envio}>
            {fallo && (
              <p className={estilos.resumenErrores} role="alert">
                {fallo}
              </p>
            )}
            <button
              type="submit"
              className={estilos.enviar}
              disabled={envio.isPending}
              aria-busy={envio.isPending}
              data-rotulo={envio.isPending ? 'Enviando…' : rotuloEnvio}
            >
              {envio.isPending ? 'Enviando…' : rotuloEnvio}
              <IconoFlechaDerecha tamano={19} />
            </button>
          </div>
        </form>
      </div>

      <dialog ref={dialogo} className={estilos.aviso} aria-labelledby="titulo-aviso">
        <h2 className={estilos.avisoTitulo} id="titulo-aviso">
          Esta postulación se va a cerrar
        </h2>
        <p className={estilos.avisoTexto}>
          Respondiste que no cumples {noCumple.length === 1 ? 'este requisito' : 'estos requisitos'}.
        </p>
        <ul className={estilos.avisoLista} role="list">
          {noCumple.map((r) => (
            <li key={r.id}>{r.descripcion}</li>
          ))}
        </ul>
        <p className={estilos.avisoTexto}>
          Si envías tu postulación, se cerrará de inmediato y{' '}
          <b>no podrás volver a postular a esta vacante</b>. Tu currículum y tus datos se
          guardarán de todas formas.
        </p>
        <div className={estilos.avisoBotones}>
          <button
            type="button"
            className={estilos.volverAtras}
            onClick={() => {
              dialogo.current?.close()
              enfocarSinTapar(document.querySelector<HTMLInputElement>('#postular-requisitos input[value="no"]:checked'))
            }}
          >
            Volver y revisar
          </button>
          <button
            type="button"
            className={estilos.enviarIgual}
            onClick={mandar}
            disabled={envio.isPending}
            data-rotulo="Enviarla de todos modos"
          >
            Enviarla de todos modos
          </button>
        </div>
      </dialog>
    </div>
  )
}

function Requisito({
  requisito,
  respuesta,
  invalido,
  onResponder,
}: {
  requisito: RequisitoPublico
  respuesta: Respuesta | undefined
  invalido: boolean
  onResponder: (valor: Respuesta) => void
}) {
  const nombre = `requisito-${requisito.id}`

  return (
    <fieldset
      aria-describedby={invalido ? 'error-requisitos' : undefined}
      className={`${estilos.requisito}${respuesta === 'no' ? ` ${estilos.respondidoNo}` : ''}`}
    >
      <legend className={estilos.textoRequisito}>{requisito.descripcion}</legend>
      <div className={estilos.siNo}>
        {(['si', 'no'] as const).map((valor) => (
          <label
            key={valor}
            className={`${estilos.opcion}${respuesta === valor ? ` ${estilos.elegida}` : ''}`}
          >
            <input
              className={estilos.radio}
              type="radio"
              name={nombre}
              value={valor}
              required
              checked={respuesta === valor}
              onChange={() => onResponder(valor)}
              aria-invalid={invalido ? true : undefined}
            />
            {valor === 'si' ? 'Sí' : 'No'}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function pesoLegible(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1).replace('.', ',')} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
