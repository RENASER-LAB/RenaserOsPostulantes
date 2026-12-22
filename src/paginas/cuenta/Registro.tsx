/**
 * Crear cuenta.
 *
 * Cuatro cosas que no son negociables aquí:
 *
 *   - **La ciudad es obligatoria y se dice antes de pulsar.** Es el único sitio
 *     del producto donde entra el dato —a quien ya tiene cuenta no se le vuelve a
 *     preguntar—, y el equipo de Talento criba la tanda por dónde vive la gente:
 *     una cuenta sin ciudad nace ya incompleta. El texto de ayuda del desplegable
 *     («Elige tu ciudad…», con valor `''`) no cuenta como elección, y sin ella el
 *     formulario no se envía: se marca el campo con «Selecciona tu ciudad» y se
 *     conserva todo lo demás escrito.
 *
 *   - **Son dos consentimientos distintos.** Aceptar el tratamiento de datos por
 *     Renaser es obligatorio; querer avisos de futuras vacantes es aparte y
 *     opcional, y se retira por otra ruta. Juntarlos en una sola casilla sería
 *     pedir un permiso que nadie dio.
 *   - **Aquí no se acepta ninguna vacante.** Lo que se firma es el permiso con
 *     Renaser —la cuenta, el perfil, la inteligencia artificial, los proveedores
 *     de fuera del país, el plazo—. El permiso de cada empresa se firma al
 *     postular a la suya, en `Postular`. Hasta la V54 esta pantalla pedía el
 *     texto de la vacante y quien postulaba luego a una de Renaser firmaba dos
 *     veces lo mismo.
 *   - **El texto legal no se resume aquí**, se enlaza. El que vale es el que está
 *     publicado en `/politica-de-privacidad`, no el que copió una pantalla.
 *
 * ⚠️ **Las explicaciones son deliberadamente cortas, por decisión del producto**
 * (15/09/2026). La version anterior nombraba aquí la inteligencia artificial y
 * los proveedores de fuera del Perú, que es la primera capa del aviso por capas:
 * lo que hace defendible que el resto viva detrás de un enlace. Al quitarla, TODO
 * el peso informativo recae en la política — si ese enlace se rompe o el documento
 * se recorta, el consentimiento deja de estar informado. Es lo que hay que mirar
 * antes de tocar cualquiera de los dos.
 *
 * El registro recuerda a qué vacante se estaba postulando: quien llega desde una
 * ficha sigue con su postulación al terminar, no vuelve a la portada a buscarla.
 */

import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { ErrorApi } from '@/api/cliente'
import { catalogoUbigeo } from '@/api/portal'
import { useSesion } from '@/app/Sesion'
// Las provincias por departamento, con `EXT` suelto al final: la misma regla que
// el desplegable de ciudad del panel, escrita una vez en `dominio/ubigeo`.
import { agrupadasPorDepartamento } from '@/dominio/ubigeo'
import { comoE164, MENSAJE_CELULAR, MENSAJE_TELEFONO_EN_USO } from '@/dominio/celular'
import { rutas } from '@/rutas'
import { Campo, Consentimiento, Seleccion } from '@/ui/campos/Campo'
import { CampoCelular } from '@/ui/campos/CampoCelular'
import { enfocarPrimerCampoConError } from '@/ui/campos/enfocarSinTapar'
import { IconoCandado, IconoFlechaDerecha, IconoPersonas, IconoVisto, IconoDocumento } from '@/ui/Iconos'
import { Horizonte } from '@/paginas/vacantes/Horizonte'
import estilos from './Cuenta.module.css'

const Datos = z
  .object({
    nombre: z.string().trim().min(1, 'Escribe tu nombre.'),
    apellidos: z.string().trim().min(1, 'Escribe tus apellidos.'),
    correo: z
      .string()
      .trim()
      .min(1, 'Escribe tu correo.')
      .email('Esto no parece un correo. Revisa que tenga arroba y dominio.'),
    // El celular (WhatsApp), obligatorio desde la V73. La misma regla que el backend
    // —ver `dominio/celular.ts`—: aquí se avisa antes de enviar, allí se guarda en E.164.
    telefono: z
      .string()
      .trim()
      .min(1, 'Escribe tu celular.')
      .refine((valor) => comoE164(valor) !== null, MENSAJE_CELULAR),
    // El mismo mínimo que exige el backend: si aquí fuera menor, el envío
    // rebotaría con un error que la pantalla no supo prevenir.
    contrasena: z.string().min(8, 'La contraseña necesita al menos 8 caracteres.'),
    repetir: z.string().min(1, 'Repite la contraseña.'),
    /*
      ⚠️ **`min(1)` y no `z.string()` a secas.** La primera opción del
      desplegable vale `''` —hace falta para que se vea que no hay nada elegido—
      y una cadena vacía es una cadena válida: sin este mínimo el formulario se
      enviaba con la ciudad sin poner y el backend lo rebotaba con un 400 que la
      pantalla no supo prevenir. Es la misma trampa que ya documentan las listas
      del perfil.

      ⚠️ **El mensaje es esta frase exacta, y sin punto final.** Es la que pidió
      el cliente y la que comprueba la prueba de la pantalla; el resto de los
      mensajes de este formulario acaban en punto, así que la tentación de
      «arreglarlo» es real. No es un descuido.
    */
    ciudadUbigeo: z.string().trim().min(1, 'Selecciona tu ciudad'),
    aceptaPlataforma: z.literal(true, {
      message: 'Sin este permiso no podemos crear tu cuenta.',
    }),
    aceptaFuturosContactos: z.boolean(),
  })
  .refine((d) => d.contrasena === d.repetir, {
    message: 'Las dos contraseñas no coinciden.',
    path: ['repetir'],
  })

type Campos = z.infer<typeof Datos>
type Errores = Partial<Record<keyof Campos, string>>

const VACIO = {
  nombre: '',
  apellidos: '',
  correo: '',
  telefono: '',
  contrasena: '',
  repetir: '',
  ciudadUbigeo: '',
  aceptaPlataforma: false,
  aceptaFuturosContactos: false,
}

/**
 * Qué campos llevan asterisco: los que el esquema NO deja pasar vacíos.
 *
 * ⚠️ **Se deduce del esquema, no se escribe a mano.** Una lista escrita aparte
 * envejece sola: el día que una validación se afloje —o que llegue un campo
 * nuevo— la pantalla seguiría marcando lo de antes, y un asterisco que miente es
 * peor que ninguno. Aquí la única fuente es `Datos`.
 *
 * La pregunta que se le hace a cada campo es «¿vale su valor vacío?»: `''` para
 * el texto y `false` para las casillas. Por eso el permiso obligatorio
 * —`z.literal(true)`, que rechaza `false`— sale marcado, y el de futuras
 * vacantes —`z.boolean()`, al que `false` le vale— no. Preguntar por `undefined`
 * no serviría: a `z.boolean()` tampoco le vale, y saldría marcado todo.
 */
const OBLIGATORIOS: ReadonlySet<keyof Campos> = new Set(
  (Object.keys(VACIO) as (keyof Campos)[]).filter(
    (campo) => !Datos.shape[campo].safeParse(VACIO[campo]).success,
  ),
)

/** Si el esquema exige ese campo; es lo que pinta el asterisco de su etiqueta. */
const exigido = (campo: keyof Campos) => OBLIGATORIOS.has(campo)

export function Registro() {
  const { registrar } = useSesion()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const vacante = params.get('vacante')

  const [valores, setValores] = useState(VACIO)
  const [errores, setErrores] = useState<Errores>({})
  const [fallo, setFallo] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const cuantosFaltan = Object.keys(errores).length
  const coinciden = valores.repetir !== '' && valores.repetir === valores.contrasena
    && Datos.shape.contrasena.safeParse(valores.contrasena).success

  /*
    El catálogo de provincias, público como los textos legales: quien está
    creando su cuenta todavía no tiene token con el que pedirlo.
  */
  const ubigeo = useQuery({ queryKey: ['catalogo-ubigeo'], queryFn: catalogoUbigeo })
  const { departamentos, sueltas } = useMemo(
    () => agrupadasPorDepartamento(Array.isArray(ubigeo.data) ? ubigeo.data : []),
    [ubigeo.data],
  )

  /*
    Aqui se pedian los textos legales al backend para pintarlos plegados bajo cada
    casilla. Ya no: esta pantalla no necesita el documento, solo el enlace a
    `/politica-de-privacidad`, que los enseña publicados palabra por palabra. Una
    peticion menos en el formulario de alta, que es el peor sitio para esperar.
  */

  /*
    Al corregir un campo se le retira su error. Sin esto, quien eligió su ciudad
    después del rebote seguía leyendo «Selecciona tu ciudad» debajo de la ciudad
    que acababa de elegir, y el resumen de arriba seguía contándola como pendiente:
    el aviso decía lo contrario de lo que la pantalla mostraba.
  */
  function cambiar<C extends keyof typeof VACIO>(campo: C, valor: (typeof VACIO)[C]) {
    setValores((v) => ({ ...v, [campo]: valor }))
    setErrores((e) => {
      const repetidaCorregida = campo === 'contrasena' && valor === valores.repetir && valor !== '' && e.repetir
      if (e[campo] === undefined && !repetidaCorregida) return e
      const quedan = { ...e }
      // Se borra la clave, no se pone en `undefined`: el resumen de arriba cuenta
      // las claves del objeto, y una clave vacia seguiria sumando un dato que ya
      // no falta.
      delete quedan[campo]
      if (repetidaCorregida) delete quedan.repetir
      return quedan
    })
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (enviando) return
    setFallo(null)

    const revision = Datos.safeParse(valores)
    if (!revision.success) {
      const nuevos: Errores = {}
      for (const problema of revision.error.issues) {
        const campo = problema.path[0] as keyof Campos
        nuevos[campo] ??= problema.message
      }
      setErrores(nuevos)
      // El primer campo con problema recibe el foco: si no, en un formulario
      // largo el error queda fuera de la pantalla y parece que no pasó nada. Y
      // entero, con su etiqueta, debajo de la cabecera fija.
      requestAnimationFrame(() => enfocarPrimerCampoConError())
      return
    }

    setErrores({})
    setEnviando(true)
    try {
      await registrar({
        nombre: revision.data.nombre,
        apellidos: revision.data.apellidos,
        correo: revision.data.correo,
        telefono: revision.data.telefono,
        contrasena: revision.data.contrasena,
        ciudadUbigeo: revision.data.ciudadUbigeo,
        // Del formulario y no un `true` a pelo: hoy el esquema solo deja pasar `true`
        // —`z.literal(true)`—, pero el backend firma este dato con la fecha y la IP, y
        // firmar una constante en vez de lo que la persona marcó es la clase de atajo que
        // sobrevive al día en que la casilla deje de ser obligatoria.
        aceptaPlataforma: revision.data.aceptaPlataforma,
        aceptaFuturosContactos: revision.data.aceptaFuturosContactos,
      })
      navegar(vacante ? rutas.postular(vacante) : rutas.procesos())
    } catch (causa) {
      // Un celular que ya es de otra cuenta (V92) va junto a su campo, no arriba: es lo que
      // hay que corregir, y el resumen de arriba lo cuenta como un dato pendiente.
      if (
        causa instanceof ErrorApi &&
        typeof causa.cuerpo === 'object' &&
        causa.cuerpo !== null &&
        (causa.cuerpo as { codigo?: string }).codigo === 'TELEFONO_EN_USO'
      ) {
        setErrores({ telefono: causa.message || MENSAJE_TELEFONO_EN_USO })
        requestAnimationFrame(() => enfocarPrimerCampoConError())
        return
      }
      setFallo(
        causa instanceof Error
          ? causa.message
          : 'No pudimos crear tu cuenta. Vuelve a intentarlo en un momento.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className={estilos.paginaAncha}>
      <Horizonte escena="registro" variante="paso">
        {vacante && (
          <Link className={estilos.volver} to={rutas.vacante(vacante)}>
            ← Volver al puesto
          </Link>
        )}
        <h1>Crea <span className={estilos.acento}>tu cuenta</span></h1>
        {vacante && <p>Al terminar, vuelves a tu postulación.</p>}
      </Horizonte>
      <form className={estilos.formulario} onSubmit={enviar} noValidate aria-busy={enviando}>
        <p aria-live="polite" className={cuantosFaltan > 0 ? estilos.resumenErrores : estilos.oculto}>
          {cuantosFaltan > 0 &&
            (cuantosFaltan === 1
              ? 'Falta un dato por revisar. Te lo marcamos abajo.'
              : `Faltan ${cuantosFaltan} datos por revisar. Te los marcamos abajo.`)}
        </p>

        <section className={estilos.bloque} aria-labelledby="datos-personales">
          <div className={estilos.cabecera}>
            <h2 id="datos-personales"><IconoPersonas />Tus datos</h2>
            <p>Los campos con <b>*</b> son obligatorios.</p>
          </div>
          <div className={estilos.pareja}>
            <Campo
              etiqueta="Nombre"
              obligatorio={exigido('nombre')}
              autoComplete="given-name"
              value={valores.nombre}
              onChange={(e) => cambiar('nombre', e.target.value)}
              error={errores.nombre}
            />
            <Campo
              etiqueta="Apellidos"
              obligatorio={exigido('apellidos')}
              autoComplete="family-name"
              value={valores.apellidos}
              onChange={(e) => cambiar('apellidos', e.target.value)}
              error={errores.apellidos}
            />
          </div>

          <Campo
            etiqueta="Correo"
            obligatorio={exigido('correo')}
            type="email"
            placeholder="tu@correo.com"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={valores.correo}
            onChange={(e) => cambiar('correo', e.target.value)}
            error={errores.correo}
          />
          <div className={estilos.pareja}>
            <CampoCelular
              etiqueta="Celular (WhatsApp)"
              obligatorio={exigido('telefono')}
              autoComplete="tel-national"
              valor={valores.telefono}
              alCambiar={(telefono) => cambiar('telefono', telefono)}
              error={errores.telefono}
            />
            <Seleccion
              etiqueta="Ciudad"
              obligatorio={exigido('ciudadUbigeo')}
              value={valores.ciudadUbigeo}
              onChange={(e) => cambiar('ciudadUbigeo', e.target.value)}
              disabled={ubigeo.isPending || ubigeo.isError}
              /*
                ⚠️ **Un fallo del catálogo se dice, no se disimula.** Sin la lista no
                se puede crear la cuenta —el campo es obligatorio— y un desplegable
                apagado y mudo deja a la persona pulsando «Crear cuenta» contra un
                error que no explica nada.

                Y el fallo del catálogo tapa el de «no has elegido»: sin lista, que
                no haya ciudad elegida no es culpa de nadie, y pedirle que elija de
                un desplegable vacío sería echarle la culpa del fallo.
              */
              error={
                ubigeo.isError
                  ? 'No pudimos cargar la lista de ciudades. Vuelve a intentarlo.'
                  : errores.ciudadUbigeo
              }
            >
              <option value="">
                {ubigeo.isPending ? 'Cargando las ciudades…' : 'Elige tu ciudad…'}
              </option>
              {departamentos.map(([departamento, provincias]) => (
                <optgroup key={departamento} label={departamento}>
                  {provincias.map((provincia) => (
                    <option key={provincia.codigo} value={provincia.codigo}>
                      {provincia.nombre}
                    </option>
                  ))}
                </optgroup>
              ))}
              {/* `EXT` y cualquier otro sin departamento: sueltas al final, porque
                  no cuelgan de ningún sitio del Perú. */}
              {sueltas.map((opcion) => (
                <option key={opcion.codigo} value={opcion.codigo}>
                  {opcion.nombre}
                </option>
              ))}
            </Seleccion>
          </div>
          {ubigeo.isError && (
            <button
              type="button"
              className={estilos.reintentarCatalogo}
              onClick={() => void ubigeo.refetch()}
              disabled={ubigeo.isFetching}
            >
              {ubigeo.isFetching ? 'Cargando las ciudades…' : 'Volver a cargar las ciudades'}
            </button>
          )}
        </section>

        <section className={estilos.bloque} aria-labelledby="clave-cuenta">
          <div className={estilos.cabecera}>
            <h2 id="clave-cuenta"><IconoCandado />Tu contraseña</h2>
            <p id="regla-clave" aria-live="polite">
              {coinciden ? <span className={estilos.coinciden}><IconoVisto tamano={16} />Las contraseñas coinciden</span>
                : 'Al menos 8 caracteres.'}
            </p>
          </div>
          <div className={estilos.pareja}>
            <Campo
              etiqueta="Contraseña"
              obligatorio={exigido('contrasena')}
              type="password"
              autoComplete="new-password"
              aria-describedby="regla-clave"
              value={valores.contrasena}
              onChange={(e) => cambiar('contrasena', e.target.value)}
              error={errores.contrasena}
            />
            <Campo
              etiqueta="Repite la contraseña"
              obligatorio={exigido('repetir')}
              type="password"
              autoComplete="new-password"
              value={valores.repetir}
              onChange={(e) => cambiar('repetir', e.target.value)}
              error={errores.repetir}
            />
          </div>
        </section>

        <section className={estilos.bloque} aria-labelledby="permisos">
          <h2 id="permisos"><IconoDocumento />Tus permisos</h2>
          <Consentimiento
            titulo="Acepto la"
            enlace={
              <Link to={rutas.politica(rutas.anclaDeLosTextos)} target="_blank" rel="noreferrer">
                política de privacidad
              </Link>
            }
            obligatorio={exigido('aceptaPlataforma')}
            marcado={valores.aceptaPlataforma}
            checked={valores.aceptaPlataforma}
            onChange={(e) => cambiar('aceptaPlataforma', e.target.checked)}
            error={errores.aceptaPlataforma}
          />

          <Consentimiento
            titulo="Quiero que me avisen de futuras vacantes"
            obligatorio={exigido('aceptaFuturosContactos')}
            explicacion="Podemos conservar tu perfil para contactarte. Puedes retirar este permiso cuando quieras."
            marcado={valores.aceptaFuturosContactos}
            checked={valores.aceptaFuturosContactos}
            onChange={(e) => cambiar('aceptaFuturosContactos', e.target.checked)}
          />
        </section>

        {fallo && <p className={estilos.resumenErrores} role="alert">{fallo}</p>}
        <div className={estilos.acciones}>
          <button type="submit" className={estilos.enviar} disabled={enviando}>
            {enviando ? 'Creando tu cuenta…' : 'Crear cuenta y seguir'}
            <IconoFlechaDerecha tamano={19} />
          </button>
          <p>¿Ya tienes cuenta?{' '}
            <Link to={vacante ? rutas.ingresar(vacante) : rutas.ingresar()}>Inicia sesión</Link>
          </p>
        </div>
      </form>
    </div>
  )
}
