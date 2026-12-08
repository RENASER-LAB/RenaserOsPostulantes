/**
 * Los contratos del panel, copiados uno a uno de los `record` de Java.
 *
 * La regla es la misma que en `src/api/tipos.ts`: si cambia alla, cambia aqui.
 * Los records viven en `DtosVacante`, `DtosPostulacion`, `DtosPerfilIntegral`,
 * `DtosSimulacion` y `DtosAdministracion` del backend.
 */

export type FechaIso = string

// ---------- Sesion del equipo ----------

export interface SesionEquipo {
  token: string
  usuarioId: number
}

export interface LoginPanel {
  correo: string
  contrasena: string
}

/**
 * Lo que se manda al canjear la invitacion del correo.
 *
 * ⚠️ **La contrasena del panel exige minimo 12, no 8 como la del portal.** Una
 * cuenta de equipo ve los datos de muchas personas, no solo los suyos. El mismo
 * minimo tiene que estar en la validacion de la pantalla: si aqui fuera menor,
 * el envio rebotaria con un error que la pantalla pudo haber evitado.
 */
export interface AceptarInvitacionPanel {
  token: string
  nombre: string
  apellidos: string
  contrasena: string
}

/** Pedir el enlace de contraseña nueva del panel. `DtosSeguridad.PedirRecuperacion`. */
export interface PedirRecuperacionPanel {
  correo: string
}

/**
 * Elegir la contraseña nueva del panel. `DtosSeguridad.RestablecerClave`: doce
 * caracteres como mínimo, como la invitación.
 */
export interface RestablecerClavePanel {
  token: string
  contrasena: string
}

// ---------- Vacantes ----------

/** Una ciudad del catálogo como la ve el panel: el código que se guarda y el nombre que se lee. */
export interface CiudadDeLaVacante {
  codigo: string
  nombre: string
}

export interface VacantePanel {
  id: number
  titulo: string
  estado: string
  tipoCierre: string
  puestoId: number
  solicitudTalentoId: number
  responsableUsuarioId: number
  publicadaEn: FechaIso | null
  cerradaEn: FechaIso | null
  aplicaEvaluacion: boolean
  plantillaEvaluacionId: number | null
  versionPlantillaPruebaId: number | null
  versionPesosId: number | null
  /**
   * Qué se rinde en la etapa técnica de esta vacante. Uno de los dos, nunca los dos.
   *
   * `PLANTILLA` = la prueba del puesto de siempre · `CUESTIONARIO_TECNICO` = el
   * cuestionario CAZATALENTOS que la IA escribe para esta vacante.
   */
  instrumentoEtapaTecnica: InstrumentoTecnico
  /** Minutos del candidato en esa etapa. `null` = los que traiga el instrumento elegido. */
  minutosEtapaTecnica: number | null
  /**
   * Encendido, la postulacion se califica sola y pasa sola a la prueba si su nota del
   * Perfil Integral llega a `notaMinima` (V53, V72).
   */
  calificacionAutomatica: boolean
  /**
   * La nota del Perfil Integral que hace falta para pasar sola a la prueba con el
   * interruptor encendido (V72). Entera, de 0 a 100; 60 por defecto. Quien no llega
   * espera a que alguien del equipo decida: nunca se descarta por nota.
   */
  notaMinima: number
  /** Lo que esta vacante dice que paga (V54). */
  remuneracion: RemuneracionDeLaVacante
  /** Cuando se toco el sueldo por ultima vez. `null` = nunca desde que se creo. */
  remuneracionActualizadaEn: FechaIso | null
  /*
   * El texto de la convocatoria, entero. Viaja en la LISTA y no solo en el
   * detalle: el lapiz abre el formulario con los datos actuales sin pedir nada
   * mas, y el cuerpo del PUT es el formulario completo — lo que no viaja, se
   * borra.
   */
  descripcion: string | null
  proposito: string | null
  responsabilidades: string | null
  requisitos: string | null
  modalidad: string | null
  horario: string | null
  /** La zona o referencia: barrio, distrito o dirección. Hasta la V62, «Ubicación». */
  ubicacion: string | null
  /**
   * La ciudad guardada, con su nombre, o `null` (V62). El código marca el
   * desplegable al editar y viaja de vuelta tal cual si nadie lo toca.
   */
  ciudad: CiudadDeLaVacante | null
  plazas: number | null
  abreEn: FechaIso | null
  cierraEn: FechaIso | null
  /**
   * Cuanta gente sigue en carrera en esta vacante.
   *
   * Es el numero que el panel dice antes de guardar —«avisaremos a N
   * postulantes»—. No cuenta a quien ya termino: contratado, no continua o
   * cerrada.
   */
  postulantesEnCarrera: number
  /**
   * Cuando se archivo, o `null` si sigue en la lista habitual.
   *
   * **No es un estado.** Una archivada sigue `CERRADA` y conserva sus
   * postulaciones: lo unico que cambia es que deja de salir en `/admin` y pasa a
   * consultarse en «Vacantes archivadas».
   */
  archivadaEn: FechaIso | null
  /**
   * Si quien mira puede editar ESTA vacante.
   *
   * Viene en la fila y no de un endpoint de permisos: el alcance se decide
   * vacante a vacante —con `SUS_VACANTES` solo alcanzas las que diriges— y una
   * respuesta general no podria contestarlo.
   */
  puedeEditar: boolean
  /**
   * Si quien mira puede configurar el pase automatico de ESTA vacante: el
   * interruptor «Calificar y avanzar sola» y su nota minima (V72).
   *
   * ⚠️ **No es `puedeEditar`.** Sale del permiso de esos dos endpoints
   * (`elegir_plantilla_evaluacion`), no de `editar_vacante`: RESPONSABLE_AREA no
   * edita la vacante y si fija su minima. Falso tambien con la vacante cerrada o
   * archivada, que la API rechaza. Con falso, la tuerca enseña la minima
   * desactivada.
   */
  puedeConfigurarElPase: boolean
  /**
   * Si quien mira puede archivar ESTA vacante.
   *
   * ⚠️ **No mira a cuanta gente le queda proceso.** El icono tiene que aparecer
   * aunque queden postulantes en carrera, porque es su modal el que dice cuantos
   * son y donde se decide cada uno. Escondiendolo, quien mira la fila no tendria
   * forma de saber por que esa vacante no se puede guardar.
   */
  puedeArchivar: boolean
  /** Si quien mira puede devolverla a la lista habitual. */
  puedeDesarchivar: boolean
  /**
   * Si quien mira puede eliminar ESTA vacante.
   *
   * ⚠️ **No mira el estado, y ahi esta la diferencia con archivar.** El archivo
   * solo tiene sentido sobre una cerrada; una vacante mal creada se retira este
   * donde este —y la mas comun es justo el borrador que nadie llego a ver—. Lo
   * unico que decide si sale la papelera es el permiso `eliminar_vacante` y su
   * alcance. Cuanta gente sigue dentro lo cuenta el modal.
   */
  puedeEliminar: boolean
  /**
   * Cuando cierra la prueba de esta vacante, **para todos**.
   *
   * `null` = no hay fecha comun: a cada persona le cierra N dias despues de que
   * empieza. Viaja tambien en la lista, porque es una columna de la propia
   * vacante y no cuesta ninguna consulta. Opcional como los de abajo: un
   * backend anterior no lo manda, y eso no es «no hay fecha».
   */
  pruebaCierraEn?: FechaIso | null
  /**
   * La modalidad que de verdad rige hoy en la etapa tecnica.
   *
   * Es la **efectiva**, no la de la fila de la plantilla: unos minutos propios
   * de la vacante convierten en cronometrada hasta una de plazo abierto. `null`
   * con cuestionario tecnico, sin prueba elegida — o en la LISTA, que no
   * resuelve nada de esto para no gastar dos consultas por fila.
   *
   * ⚠️ **Opcional a proposito**: un backend anterior no manda ninguno de los
   * cinco campos de abajo, y la pantalla tiene que decir «sin dato» en vez de
   * pintar «undefined minutos».
   */
  modalidadPrueba?: 'CRONOMETRADA' | 'PLAZO_ABIERTO' | null
  /** Los minutos que rigen hoy, o `null` si esta prueba se mide en dias. */
  minutosPruebaVigentes?: number | null
  /** Los dias que rigen desde que cada persona empieza, o `null`. */
  diasPruebaVigentes?: number | null
  /** Cuantos examenes abiertos se moverian al cambiar la fecha. */
  intentosAbiertosSinPlazoPropio?: number | null
  /** Y cuantos se quedarian como estan por tener fecha propia. */
  intentosAbiertosConPlazoPropio?: number | null
  /**
   * De donde salen sus preguntas (V66): el banco del nivel o las propias de la
   * vacante. Con la evaluacion apagada sigue diciendo el ultimo origen; lo que
   * se marca entonces es «Sin evaluacion».
   */
  origenPreguntas?: 'NIVEL' | 'VACANTE'
  /**
   * Si la empresa tiene un banco PROPIO publicado para el nivel del puesto:
   * solo entonces se ofrece «El banco de la empresa para su nivel». En el
   * detalle y en la lista.
   */
  bancoDelNivelPropio?: boolean | null
  /**
   * Si rinde el banco de RENASER prestado (vacante de antes de la V66): se
   * enseña con su nombre real y, si se cambia de opcion, ya no vuelve. En el
   * detalle y en la lista.
   */
  bancoPrestado?: boolean | null
  /**
   * En que punto estan sus preguntas propias, con la regla del resumen del
   * editor; `null` si no rinde preguntas propias. **Solo en la lista**: el
   * detalle lo lee del editor, que trae ademas los puntos.
   */
  estadoPreguntasPropias?: 'SIN_PREGUNTAS' | 'BORRADOR' | 'PUBLICADAS' | null
  /**
   * La version del banco de RENASER fijada en esta vacante vieja (V74). El banco de
   * RENASER ya no sale en la lista de versiones de una empresa cliente, asi que
   * «Que evaluacion respondera» la lee de aqui. **Solo en el detalle**; `null` si
   * no tiene version fija, y ausente en un backend anterior.
   */
  bancoFijo?: BancoFijo | null
  /**
   * La prueba de RENASER que esta vacante vieja ya tenia asignada (V74): la
   * conserva, pero las pruebas de RENASER ya no se listan, y sin esto el
   * desplegable no sabria nombrarla. **Solo en el detalle**.
   */
  pruebaPrestada?: PruebaPrestada | null
  /**
   * Las lineas vigentes de «Que buscar en el CV» (V80), en su orden. Privadas: no
   * las ve el candidato. Viajan en la lista y en el detalle; ausentes en un
   * backend anterior.
   */
  queBuscarEnElCv?: string[]
  /**
   * El «Video del puesto» guardado (V85), tal como se pegó, o vacío: entonces el
   * portal usa el de la empresa. Ausente en un backend anterior.
   */
  videoPresentacion?: string | null
  /**
   * Su recorrido (V95): las etapas en orden, con su nombre, la explicación de la ⓘ y si
   * es la fija. Ausente en un backend anterior: entonces recorre las cinco de siempre.
   */
  etapas?: EtapaDeLaVacante[]
  /**
   * Si el recorrido todavía se puede cambiar: ninguna postulación, de ningún estado
   * (V95). Falso es «Fijo desde el primer postulante». No mira el permiso ni si está
   * cerrada: eso lo dice `puedeConfigurarElPase`, que es la puerta del PUT de etapas.
   */
  etapasEditables?: boolean
  /** «Cómo pesa en esta vacante» (V95). **Solo en el detalle.** */
  pesosEnEstaVacante?: PesoEnEstaVacante[] | null
}

/** Una etapa del recorrido de una vacante, en su orden (V95). */
export interface EtapaDeLaVacante {
  codigo: string
  nombre: string
  /** La explicación corta de la ⓘ. */
  descripcion: string
  /** Va siempre primera y no se quita ni se mueve: el Perfil Integral. */
  fija: boolean
  /**
   * Si el recorrido la tiene, va siempre la última: se quita, pero no se mueve. La Decisión
   * (V98). Ausente en un backend anterior.
   */
  fijaUltima?: boolean
}

/**
 * Una fila de «Cómo pesa en esta vacante» (V95): el peso en la versión y el repartido
 * entre las etapas del recorrido. `enEstaVacante` nulo: la vacante no tiene la etapa.
 */
export interface PesoEnEstaVacante {
  codigo: string
  nombre: string
  enLaVersion: number
  enEstaVacante: number | null
}

/**
 * Lo que mira el formulario de edicion antes de guardar las lineas de «Que
 * buscar en el CV» (V80): las vigentes y a cuantas personas habria que volver a
 * buscar si cambian, sin contar las de «CV sin texto».
 */
export interface QueBuscarEnElCvActual {
  lineas: string[]
  cvsParaVolverABuscar: number
}

/** La version fija del banco de una vacante vieja (V74). */
export interface BancoFijo {
  id: number
  etiqueta: string
  minutosObjetivo: number | null
}

/** La prueba de RENASER que una vacante vieja ya tenia asignada (V74). */
export interface PruebaPrestada {
  versionId: number
  plantillaPruebaId: number
  nombre: string
  version: number
}

/** Un peso, antes y despues de cambiar de version. `null` donde esa version no lo trae. */
export interface PesoAntesYDespues {
  codigo: string
  nombre: string
  antes: number | null
  despues: number | null
}

/**
 * Lo que pasaria al cambiar la version de pesos de una vacante (V74): a cuantas
 * personas se les recalcula la nota y que pesos cambian. No escribe nada.
 */
export interface CambioDePesosPrevisto {
  versionAnteriorId: number | null
  etiquetaAnterior: string | null
  versionNuevaId: number
  etiquetaNueva: string
  /** Cuantas tienen alguna nota. Con cero, se guarda sin preguntar. */
  personasConNota: number
  /** Falso si la version pedida es la que ya tiene. */
  cambia: boolean
  /**
   * Cuanto pesa cada etapa del recorrido en la nota final de la vacante, en su orden: los
   * pesos de cada version repartidos entre sus etapas, como «Cómo pesa en esta vacante» (V95).
   */
  etapas: PesoAntesYDespues[]
  /** Como se reparte el Perfil Integral: curriculum y preguntas, en la misma escala. */
  perfilIntegral: PesoAntesYDespues[]
  /**
   * El peso de «Que buscar en el CV» dentro de la nota del CV, en %, antes y
   * despues (V80). Solo si la vacante tiene lineas; si no, `null` o ausente.
   */
  queBuscarEnElCv?: PesoAntesYDespues | null
}

/** Lo que contesta el cambio: la version que ya rige y a cuantas personas se recalculo. */
export interface CambioDePesosHecho {
  versionPesosId: number
  personasRecalculadas: number
}

/**
 * Como acabo una eliminacion, en los dos numeros que el panel no puede deducir.
 *
 * **Se cuentan por separado a proposito.** Casi siempre son el mismo y entonces
 * el panel dice «se cerraron N postulaciones y se les aviso». El dia que un
 * aviso falle no lo son, y afirmar que a todos se les aviso seria mentir sobre
 * lo unico que el candidato puede comprobar.
 */
export interface VacanteEliminadaResponse {
  postulacionesCerradas: number
  postulantesAvisados: number
}

/** Cuantas vacantes archivadas hay: el numero del boton de la cabecera. */
export interface ConteoDeArchivadas {
  archivadas: number
}

/**
 * Como acabo un guardado de la vacante.
 *
 * Las dos cosas que el panel no puede deducir: si de verdad cambio algo —guardar
 * sin tocar nada es el camino mas normal del mundo— y a cuanta gente le llego el
 * aviso en su portal.
 */
export interface VacanteActualizadaResponse {
  huboCambios: boolean
  postulantesAvisados: number
  /** A cuantas personas se mando volver a buscar por cambiar «Que buscar en el CV» (V80). */
  cvsABuscar?: number
}

/**
 * Lo que la vacante dice sobre el dinero.
 *
 * ⚠️ **Esconderlo no es un detalle de presentacion.** Decide si quien postula
 * esta obligado a declarar cuanto quiere ganar: si la empresa enseña lo suyo,
 * el candidato tiene que enseñar el suyo; si lo calla, no se le pide nada. Las
 * dos mitades del trato viven en este campo.
 *
 * Con `FIJA` el monto va en `min` y `max` se queda vacio. Con `OCULTA` los tres
 * van vacios.
 */
export interface RemuneracionDeLaVacante {
  tipo: 'OCULTA' | 'FIJA' | 'RANGO'
  min: number | null
  max: number | null
  moneda: string | null
}

/**
 * Cambiar el sueldo de una vacante, con el motivo de por que.
 *
 * El motivo no es burocracia: este cambio le deja un aviso en el portal a cada
 * persona con una postulacion viva, y la auditoria tiene que poder contestar
 * «¿por que le dijimos a cuarenta candidatos que el sueldo bajo?» con algo mas
 * que una marca de tiempo.
 */
export interface ActualizarRemuneracion {
  remuneracion: RemuneracionDeLaVacante
  motivo: string
}

/** A cuanta gente le llego el cambio, para decirlo en voz alta. */
export interface RemuneracionActualizadaResponse {
  antes: string
  ahora: string
  candidatosAvisados: number
}

/** `PRUEBA_PROPIA`: la prueba escrita en el editor de la vacante (V67), la de toda vacante nueva. */
export type InstrumentoTecnico = 'PLANTILLA' | 'CUESTIONARIO_TECNICO' | 'PRUEBA_PROPIA'

/** El cuerpo de elegir instrumento. Los minutos vacíos dejan los del instrumento. */
export interface ElegirInstrumentoTecnico {
  instrumento: InstrumentoTecnico
  minutos: number | null
}

/** El cuerpo de crear y de editar. Los campos de texto admiten venir vacios. */
export interface GuardarVacante {
  solicitudTalentoId: number
  puestoId?: number
  titulo: string
  descripcion: string
  proposito?: string
  responsabilidades?: string
  requisitos?: string
  modalidad?: string
  horario?: string
  ubicacion?: string
  /**
   * La ciudad, por su código del catálogo —el mismo nombre que usa el registro del
   * candidato—. El backend rechaza uno que el catálogo no ofrezca con «Esa ciudad
   * no está en el catálogo»; sin ciudad acepta.
   */
  ciudadUbigeo?: string
  /**
   * Lo que paga, si se dice ya. Vacio = `OCULTA`, que es como nacen todas las
   * vacantes que no digan lo contrario.
   *
   * ⚠️ **Al editar hay que mandarlo siempre.** El cuerpo es el formulario
   * completo: omitirlo significa «no publicar el sueldo», y en una vacante
   * publicada que lo enseña eso se rechaza. Si cambia, sale en el MISMO aviso
   * que el resto del guardado — por eso ya no hace falta una llamada aparte.
   */
  remuneracion?: RemuneracionDeLaVacante
  tipoCierre: string
  plazas?: number
  abreEn?: FechaIso
  cierraEn?: FechaIso
  responsableUsuarioId: number
  /**
   * Por que cambia el sueldo, cuando este guardado lo cambia.
   *
   * Obligatorio si la vacante esta publicada: a cada persona en carrera le va a
   * llegar la noticia. Queda en la auditoria, nunca en el aviso del candidato.
   */
  motivoRemuneracion?: string
  /**
   * «Que buscar en el CV» (V80): hasta seis lineas. Ausente = no se tocan; una
   * lista vacia las quita. Una linea prohibida o de mas de 200 caracteres es un 400.
   */
  queBuscarEnElCv?: string[]
  /**
   * El «Video del puesto» (V85). Ausente = no se toca; vacío lo quita. Un enlace que
   * no es de un video de YouTube o de Vimeo es un 400 con la frase del de la empresa.
   */
  videoPresentacion?: string
  /**
   * Si ya se confirmo volver a buscar en los CV calificados. Cambiar las lineas
   * con CV calificados sin esto es un 409.
   */
  confirmarNuevaBusqueda?: boolean
}

export interface RequisitoPanel {
  id: number
  descripcion: string
  regla: string
  esActivo: boolean
}

export interface PuestoPanel {
  id: number
  codigo: string
  nombre: string
  /** El nivel manda: la plantilla de evaluacion tiene que ser del mismo. */
  nivelPuestoCodigo: string
  familiaCodigo: string | null
  /** Desactivado desde Configuración (V64): se conserva, no se elige. */
  esActivo?: boolean
}

export interface GuardarPuesto {
  nombre: string
  nivelPuestoCodigo: string
  familiaCodigo: string
  /** Los clientes antiguos pueden conservarlo; el panel deja que lo genere el servidor. */
  codigo?: string
}

export interface PlantillaPruebaPanel {
  id: number
  nombre: string
  /** Nulo = sirve para cualquier puesto. */
  puestoId: number | null
  esActiva: boolean
}

/**
 * Una version de plantilla de prueba: el `VersionResponse` de Java, uno a uno.
 *
 * ⚠️ **Solo dos estados, y no tres.** Una version de prueba nace en BORRADOR y
 * al publicarse queda congelada; **no hay archivar ni despublicar**, a
 * diferencia del banco de preguntas (`EstadoDeVersion`). El backend lo explica
 * en `ServicioPlantillaPrueba`: una vacante con postulantes no puede quedarse
 * apuntando a una version que ya no se puede usar. La salida a un error en una
 * publicada es otra version, no volver atras.
 */
export type EstadoVersionPrueba = 'BORRADOR' | 'PUBLICADA'

export interface VersionPrueba {
  id: number
  plantillaPruebaId: number
  version: number
  enunciado: string
  /*
    ⚠️ **Estos tres se leen porque se escriben.** `actualizarVersion` es un PUT
    que reemplaza la version entera: si la API no los devolviera, cargar el
    formulario con lo que da y guardarlo los pondria en nulo sin que nadie los
    tocara. Faltaban en `VersionResponse` justo por eso, y se añadieron.
  */
  materiales: string | null
  herramientasPermitidas: string | null
  minutosExtra: number | null
  modalidad: ModalidadDePrueba
  duracionMinutos: number | null
  plazoDias: number | null
  minutoCambioMin: number | null
  minutoCambioMax: number | null
  estado: EstadoVersionPrueba
  publicadaEn: FechaIso | null
  /** Lo que esta prueba le dice a la IA que la califica. **Orienta, no sustituye a la rubrica.** */
  guiaCalificacion: string | null
  /** El enunciado subido como archivo. ⚠️ El enlace **caduca** (180 dias). */
  urlConsigna: string | null
}

/**
 * CRONOMETRADA es lo normal: el candidato tiene un reloj. PLAZO_ABIERTO es de
 * las pruebas viejas que se cargaron tal cual, con dias en vez de minutos.
 */
export type ModalidadDePrueba = 'CRONOMETRADA' | 'PLAZO_ABIERTO'

/** Una forma posible del cambio inesperado. Se sortea una al empezar el intento. */
export interface VarianteDeCambio {
  id: number
  texto: string
  orden: number
}

/**
 * Una pregunta del catalogo de pruebas.
 *
 * ⚠️ **El catalogo es global**, no de la version: quitar una pregunta de una
 * version no la borra, porque otras pueden estar usandola.
 */
export type TipoDePreguntaDePrueba = 'PREVIA' | 'UNIVERSAL' | 'ESPECIFICA'

export interface PreguntaDePrueba {
  id: number
  codigo: string
  enunciado: string
  tipo: TipoDePreguntaDePrueba
  /** Nulo = sirve para cualquier puesto. */
  puestoId: number | null
}

export type FormatoDeEntregable = 'ARCHIVO' | 'ENLACE' | 'CUALQUIERA'

export interface EntregableDePrueba {
  id: number
  nombre: string
  detalle: string
  formato: FormatoDeEntregable
  esObligatorio: boolean
}

export interface GuardarEntregable {
  nombre: string
  detalle: string
  formato: FormatoDeEntregable
  esObligatorio: boolean
}

/** SISTEMA lo comprueba el codigo, AGENTE la IA, PERSONA quien evalua a mano. */
export type MetodoDeVerificacion = 'SISTEMA' | 'AGENTE' | 'PERSONA'

export interface CriterioDeRubrica {
  id: number
  codigo: string
  nombre: string
  /*
    ⚠️ **Se lee porque se escribe.** Corregir un criterio lo reemplaza entero, así que sin
    esto el formulario se abría en blanco y guardar la borraba sin que nadie la tocara. Es
    la misma razón por la que `VersionPrueba` devuelve `materiales`.
  */
  descripcion: string | null
  puntos: number | null
  metodoVerificacion: MetodoDeVerificacion
}

/** La version entera: lo que hace falta para componerla y para publicarla. */
export interface VersionCompletaPrueba {
  version: VersionPrueba
  variantes: VarianteDeCambio[]
  preguntas: PreguntaDePrueba[]
  entregables: EntregableDePrueba[]
  rubrica: CriterioDeRubrica[]
}

// ---------- La prueba del puesto, por dentro ----------

/**
 * Una pregunta de la prueba con lo que contesto el candidato.
 *
 * ⚠️ **`respuesta` en nulo no es lo mismo que en blanco.** Nulo es que dejo la
 * pregunta sin tocar; una cadena vacia es que la abrio y no escribio nada. El
 * backend los distingue a proposito y la pantalla tambien tiene que hacerlo:
 * quien califica no juzga igual las dos cosas.
 *
 * No trae `revela` —que mide cada pregunta— porque saber que se buscaba
 * condiciona a quien lee la respuesta. Es una omision del backend, no un hueco.
 */
export interface RespuestaDePrueba {
  preguntaId: number
  codigo: string
  orden: number
  tipo: string
  enunciado: string
  respuesta: string | null
  respondidaEn: FechaIso | null
}

/**
 * Lo que contesta el backend al pedirle a la IA que califique.
 *
 * ⚠️ **Encolada no es calificada.** La llamada al modelo tarda decenas de
 * segundos y esto vuelve al momento. Lo que se puede decir es que se pidio.
 */
export interface CalificacionEncolada {
  estado: string
  mensaje: string
}

/** Igual, pero sobre la tanda entera: dice a cuantos alcanza. */
export interface PasadaEncolada {
  estado: string
  candidatos: number
  mensaje: string
}

/** Lo que devuelve fijarle a la vacante entera la fecha de cierre de la prueba. */
export interface CierrePruebaAplicado {
  cierraEn: FechaIso | null
  /** Intentos ya abiertos que se movieron a la fecha nueva. */
  intentosMovidos: number
  /**
   * Los que NO se movieron porque tienen fecha propia. Se dice: es lo que
   * sorprende, y callarlo deja creer que la fecha aplico a toda la tanda.
   *
   * ⚠️ **Se llama asi y no `conPlazoPropio`.** El `record` de Java es
   * `CierrePruebaResponse(cierraEn, intentosMovidos, intentosConPlazoPropio)`;
   * el nombre corto es una variable local de su implementacion. Con el corto
   * el campo llegaba `undefined` y el unico numero que este bloque existe para
   * no callar se perdia en silencio, con todo compilando.
   */
  intentosConPlazoPropio: number
}

/** El plazo de UNA persona, que manda sobre el de la vacante. */
export interface PlazoDePrueba {
  postulacionId: number
  venceEn: FechaIso
  yaEmpezo: boolean
}

/**
 * El plazo que rige HOY para una persona, para poder enseñarlo antes de tocarlo.
 *
 * Las dos ausencias son caminos normales y **no un error**:
 *
 * - `existeIntento: false` con `instrumento: 'PLANTILLA'` = todavia no llego a
 *   la etapa tecnica; su plazo se fijara cuando llegue.
 * - `existeIntento: false` con `instrumento: 'CUESTIONARIO_TECNICO'` = esa
 *   vacante no usa `intento_prueba`: su tiempo son los minutos de la vacante y
 *   no hay fecha por persona que fijar.
 *
 * `venceEn` vacio tampoco es un error: se le calculara al abrir la prueba, y los
 * datos antiguos son asi.
 */
export interface PlazoVigenteDePrueba {
  existeIntento: boolean
  venceEn: FechaIso | null
  /**
   * De donde sale esa fecha: `VACANTE` (la comun de la convocatoria), `RELOJ`
   * (la calculo el servidor al empezar) o `PROPIO` (la puso alguien a mano, y
   * mover la de la vacante ya no la toca). `null` si no hay fecha.
   */
  origen: 'VACANTE' | 'RELOJ' | 'PROPIO' | null
  iniciadoEn: FechaIso | null
  entregadoEn: FechaIso | null
  instrumento: InstrumentoTecnico | null
  /**
   * Si no la completó (V89): se le acabó el tiempo con huecos o se le pasó la
   * fecha sin abrirla. Nulo —o ausente, con un backend anterior— en cualquier
   * otro caso. Con esto la ficha cambia «El plazo de esta persona» por «Darle
   * más tiempo».
   */
  sinCompletar?: SinCompletarLaPrueba | null
  /** La última vez que se le dio más tiempo, mientras la prueba siga abierta (V89). */
  masTiempo?: MasTiempoDado | null
}

/** Quien no completó la prueba, como lo cuenta su ficha (V89). */
export interface SinCompletarLaPrueba {
  /** Su fecha límite: cuándo se le acabó el tiempo. */
  seAcaboEn: FechaIso | null
  /** Si nunca la abrió («No la abrió»). */
  sinAbrir: boolean
  /** «le faltaron 4 preguntas y «Tablero.xlsx»»; nulo si no la abrió. */
  queFalto: string | null
  /** `mover_postulacion`: sin él, «Darle más tiempo» no sale. */
  puedeMover: boolean
  /** Por qué el botón sale apagado —«Vacante archivada», «Proceso cerrado»—, o nulo. */
  bloqueo: string | null
}

/** Quién, cuándo y por qué se le dio más tiempo (V89). */
export interface MasTiempoDado {
  dadoEn: FechaIso
  dadoPor: string
  motivo: string
}

/** Lo que devuelve «Darle más tiempo» (V89). */
export interface MasTiempoAplicado {
  postulacionId: number
  venceEn: FechaIso
  /** `EN_CURSO` si ya la había abierto; `SIN_EMPEZAR` si no. */
  estadoPrueba: 'EN_CURSO' | 'SIN_EMPEZAR'
  /** «correo», «campana» y, con vínculo activo, «WhatsApp». Vacío si no se le avisó. */
  avisadoPor: string[]
}

// ---------- Postulaciones ----------

export interface ConteoEmbudo {
  porEstado: Record<string, number>
}

export interface NotaCriterio {
  criterio: string
  /**
   * El nombre CORTO —`CV_RESULTADOS`, `CAJA`, `DIVISAS`—. Rotula una columna
   * donde el largo no cabe; el largo se queda para explicarla.
   *
   * ⚠️ **Puede venir vacio mientras el backend viaja en paralelo**, y quien lo
   * pinte tiene que caer al nombre largo en vez de dejar la cabecera muda.
   */
  codigo: string | null
  puntaje: number | null
  maximo: number | null
  peso: number
  explicacion: string | null
  origen: string | null
  /**
   * Cuanta evidencia sostiene esa nota, **de 0 a 100** —no de 0 a 1—.
   * Confirmado en `DtosPerfilIntegral.java:50`: tratarla como fraccion pintaria
   * un 87 % como un 8.700 %.
   */
  confianza: number | null
  /** No-nulo significa que una PERSONA corrigio la nota, y por que. */
  motivoAjuste: string | null
  /**
   * La clave de la columna (V67): `prueba:<id>` o `banco:<id>`. Dos criterios
   * con el mismo nombre de vacantes distintas no se juntan. Sin ella —filas de
   * antes, la rúbrica de las plantillas y el currículum— la clave es el nombre.
   */
  clave?: string | null
  /**
   * `PENDIENTE`: le falta su parte calificada o una abierta, y la celda dice
   * «pendiente». `EN_BLANCO`: no le toca (la celda va vacía). Sin dato, lo de
   * siempre.
   */
  estado?: 'CALIFICADO' | 'PENDIENTE' | 'EN_BLANCO' | null
}

export interface FilaRanking {
  puesto: number
  postulacionId: number
  uuid: string
  candidato: string
  correo: string
  estado: string
  estadoNombre: string
  estadoCalificacion: string
  /** FINA, RAPIDA o nulo. Una nota de la rapida es provisional. */
  pasada: string | null
  archivoNombre: string | null
  grupoPrioridad: string | null
  /**
   * Donde vive, ya compuesta: «Arequipa — Camaná». Nula mientras nadie la haya
   * declarado.
   *
   * ⚠️ **Hoy es nula en casi toda la base**: la ciudad se pide al crear cuenta y
   * a quien ya tenia cuenta no se le pregunta nunca. Por eso el filtro de ciudad
   * del panel se arma de las filas y no del catalogo: un desplegable con las 196
   * provincias sobre una tanda sin una sola ciudad promete lo que no hay.
   */
  ciudad: string | null
  /**
   * El ubigeo de nivel 2, o `EXT` para el extranjero.
   *
   * ⚠️ **Que este puesto NO implica que `ciudad` lo este.** Son dos consultas y
   * el nombre puede faltar; pintar `ciudad` dando por hecho que hay codigo, o al
   * reves, deja una celda en blanco sin motivo.
   */
  ciudadCodigo: string | null
  /**
   * Lo que pide ganar, del perfil. Cualquiera de los dos extremos puede faltar.
   *
   * ⚠️ **Va con candado: solo viaja con el permiso `ver_pretension`.** Sin el
   * llega en nulo y el backend ni lanza la consulta. Lo decidio la V36 a
   * proposito —«si la pretension apareciera junto a la nota pesaria en la
   * decision, que es justo lo que este sistema busca evitar»— y solo el rol
   * DIRECCION lo tiene; TALENTO no.
   *
   * ⚠️ **Por eso un nulo aqui NO significa «no pidio sueldo».** Los dos motivos
   * —sin permiso y sin declarar— son indistinguibles desde el navegador, y la
   * pantalla no puede afirmar ninguno de los dos. Ver `POR_QUE_NO_HAY_PRETENSION`
   * en `ranking.ts`.
   */
  pretensionMin: number | null
  pretensionMax: number | null
  /** `PEN`, `USD` o nulo. */
  pretensionMoneda: string | null
  /**
   * Lo que pidio AL POSTULAR A ESTA VACANTE (V54), bajo el mismo permiso.
   *
   * ⚠️ **No es lo mismo que la del perfil, y por eso son dos campos.** La del
   * perfil es su expectativa general —escrita una vez, quiza hace meses—; esta
   * la confirmo mirando lo que ESTA vacante ofrece. Cuando difieren, la
   * diferencia es informacion: quien pide menos de su banda habitual en una
   * vacante concreta esta diciendo algo.
   *
   * ⚠️ **Vacio no significa que no quisiera decirlo.** Con
   * `vacanteMuestraSueldo` en false, la vacante tenia el sueldo oculto y no se
   * le exigio — el trato cumpliendose, no un candidato esquivo.
   */
  pretensionDeclarada: number | null
  pretensionDeclaradaMoneda: string | null
  notaEtapa: number | null
  notaCurriculum: number | null
  adecuacion: number | null
  potencial: number | null
  altoRendimiento: number | null
  confianzaEvidencia: number | null
  resumen: string | null
  riesgosCriticos: number
  fortalezas: number
  alertas: number
  actualizadoEn: FechaIso | null
  notasCriterio: NotaCriterio[]
  /**
   * Lo que lleva rendido, sobre 100.
   *
   * Opcional a proposito: un backend anterior al cambio no manda el campo, y
   * entonces llega `undefined`, no `null`. Quien lo pinte comprueba con `!=
   * null` —que cubre los dos— y nunca con `!== null`.
   */
  ponderado?: Ponderado | null
  /**
   * En que punto esta su prueba del puesto, dicho por el backend.
   *
   * ⚠️ **Viaja SOLO en el ranking de la prueba del puesto**; en las otras
   * pestañas llega nulo, porque ahi la columna Nota no habla de la prueba.
   *
   * ⚠️ **Existe para no deducirlo de `notaEtapa == null`.** Ese hueco tiene tres
   * causas que desde el navegador se ven igual —no la termino, el sistema la
   * cerro al vencer el plazo, o la entrego y falta calificarla— y solo la
   * ultima es trabajo del equipo.
   *
   * Opcional a proposito: un backend anterior al cambio no manda el campo y
   * entonces llega `undefined`, no `null`. Quien lo lea comprueba los dos.
   */
  estadoPrueba?: EstadoPrueba | null
  /**
   * Las fechas de su prueba del puesto y lo que le faltó (V89), para lo que la celda de la
   * Nota dice al pasar el ratón: «Se le acabó el tiempo el 18 nov: le faltaron 4 preguntas y
   * «Tablero.xlsx»», «Sin empezar: tiene hasta el vie 20 nov, 23:59».
   *
   * Viaja solo en la pestaña de la prueba y con intento; opcional por un backend anterior.
   */
  detallePrueba?: DetalleDeLaPrueba | null
  /**
   * Cuando se postulo: `postulacion.creado_en`, tal cual. Es lo que filtra la
   * tabla por fecha de postulacion.
   *
   * ⚠️ **Puede faltar.** Un registro antiguo la trae nula y un backend anterior
   * al cambio ni manda el campo (`undefined`). En los dos casos esa fila queda
   * fuera de un filtro de fecha puesto —no se le inventa un dia— y el control lo
   * dice. Quien lo lea comprueba con `!= null`.
   */
  postuladoEn?: FechaIso | null
  /**
   * El promedio de sus reseñas de empresas y cuántas son (V63): «★ 4,5 (3)».
   *
   * Nulo sin `puedeVerResenas` —sin permiso el dato no viaja— y nulo también sin
   * reseñas visibles, que la tabla pinta «—». Opcional por un backend anterior.
   *
   * ⚠️ **No ordena nada por defecto ni pesa en ninguna nota**, ni en el Excel.
   */
  resenas?: PromedioResenas | null
  /**
   * Una recalificación con la guía nueva en curso para esta fila (V67): sus
   * criterios de IA pueden cambiar en un momento. Opcional por un backend anterior.
   */
  recalificando?: boolean
  /**
   * «Que buscar en el CV» de esta persona (V80): los puntos, el orden «Por lo
   * buscado», el bloque de la ficha. `null` o ausente si la vacante no busca nada.
   * Con la busqueda terminada, `notaCurriculum` ya la lleva dentro.
   */
  busqueda?: BusquedaEnElCv | null
}

/** En que punto esta la busqueda de «Que buscar en el CV» de una persona. */
export type EstadoDeLaBusqueda = 'PENDIENTE' | 'BUSCANDO' | 'TERMINADA' | 'SIN_TEXTO' | 'FALLIDA'

/** Lo que se encontro de una linea en el CV. */
export type EstadoDeLaLinea = 'TIENE' | 'MENCIONA' | 'NO_APARECE'

/** «Que buscar en el CV» de una persona (V80). */
export interface BusquedaEnElCv {
  estado: EstadoDeLaBusqueda
  /** Cuantas «lo tiene»; 0 si no termino. */
  tiene: number
  menciona: number
  /** Cuantas lineas tiene la vacante. */
  total: number
  /** El promedio de las lineas, sobre 100; `null` si no termino. */
  notaLoBuscado: number | null
  /** La nota de los ocho criterios, la de antes de la V80. */
  notaCriteriosGenerales: number | null
  lineas: LineaBuscadaEnElCv[]
}

/**
 * Una linea y lo que se encontro. `estado` es `null` si la busqueda no termino. La
 * frase, la nota y la pregunta solo viajan con `abrir_ficha_candidato`.
 */
export interface LineaBuscadaEnElCv {
  orden: number
  texto: string
  estado: EstadoDeLaLinea | null
  frase: string | null
  nota: string | null
  pregunta: string | null
}

/** Lo justo para la columna «Reseñas» y para ordenarla. */
export interface PromedioResenas {
  /** Con un decimal. */
  promedio: number
  cantidad: number
}

/**
 * Los puntos en los que puede estar una prueba del puesto (V89).
 *
 * - `NO_COMPLETADA` es «No la completó»: se le acabó el tiempo con algo sin
 *   responder o sin subir, o se le pasó la fecha sin abrirla. Hasta la V89 se
 *   llamaba `INCOMPLETA` y juntaba también a quien no había empezado y a quien
 *   la estaba haciendo; ya no existe.
 * - `EN_CURSO`: la empezó y su tiempo sigue corriendo.
 * - `SIN_EMPEZAR`: la tiene y no la ha abierto, con plazo vigente o sin fecha.
 * - `NO_APLICA` es que no hay intento del que hablar: la postulacion todavia no
 *   llego a la etapa tecnica, o la vacante rinde el cuestionario tecnico. **No es
 *   lo mismo que una entrega esperando calificacion**, y confundirlos llena la
 *   bandeja del equipo de gente a la que no hay que mirar.
 */
export type EstadoPrueba =
  | 'CALIFICADA'
  | 'PENDIENTE_CALIFICACION'
  | 'NO_COMPLETADA'
  | 'EN_CURSO'
  | 'SIN_EMPEZAR'
  | 'NO_APLICA'

/** Las fechas de la prueba de una fila y lo que le faltó (V89). Todas pueden venir vacías. */
export interface DetalleDeLaPrueba {
  /** Cuándo la empezó. */
  abiertaEn: FechaIso | null
  /** Cuándo se entregó, o cuándo se cerró sin completar. */
  entregadaEn: FechaIso | null
  /** La fecha que rige: la que tiene para hacerla, o la que se le pasó. */
  venceEn: FechaIso | null
  /** «le faltaron 4 preguntas y «Tablero.xlsx»»; solo si no la completó con algo respondido. */
  queFalto: string | null
}

/**
 * Lo ya rendido: las dos etapas que existen, reescaladas sobre 100.
 *
 * `sobre100` viene vacio mientras falte cualquiera de las dos notas. Las tres
 * cifras del desglose se pueden quedar vacias por su cuenta sin que eso anule
 * el total. Enseñan de donde sale la cifra, no permiten recalcularla: los pesos
 * con que se mezclan no viajan aqui y cambian por vacante.
 *
 * ⚠️ **No hay nota del banco de preguntas, y no es un olvido**: esa no se
 * guarda suelta en ninguna parte. `perfil` ya la contiene, mezclada con la del
 * curriculum.
 */
export interface Ponderado {
  sobre100: number | null
  cv: number | null
  perfil: number | null
  prueba: number | null
}

/**
 * Lo que se le manda al backend para que arme el Excel del ranking.
 *
 * ⚠️ **`postulacionIds` viaja YA ORDENADO y el backend escribe esas filas en ese
 * orden.** El servidor no sabe que es un filtro ni un orden: filtrar y ordenar
 * ocurre en el cliente, y lo que se exporta es exactamente lo que se esta
 * viendo. De ahi que `filtroDescrito` sea obligatorio — una hoja sin decir de
 * que recorte salio se lee como si fuera la tanda entera.
 */
export interface PedirExcelDelRanking {
  /** Solo `PERFIL_INTEGRAL` y `PRUEBA_PUESTO`; el backend rechaza las otras. */
  etapa: string
  postulacionIds: number[]
  filtroDescrito: string
}

/**
 * Una nota por criterio de una etapa que califica con rubrica: la prueba, la
 * simulacion y las metricas de la validacion comparten esta forma exacta
 * (`CalificacionPorCriterio.Vista` en el backend).
 */
export interface NotaCriterioEtapa {
  criterioId: number
  nombre: string
  puntosMaximos: number | null
  puntaje: number | null
  explicacion: string | null
  /** IA o el usuario que ajusto a mano. */
  origen: string | null
}

/**
 * Una de las cosas que la prueba pedia entregar, y como llego.
 *
 * ⚠️ **`enlace` y `archivoId` viajan solo con `descargar_entregables`.** Quien
 * abre la ficha ve QUE entrego y cuando; llegar al contenido pide el mismo
 * permiso da igual que sea archivo o enlace. Cuando falta —o cuando no hay nada
 * que ensenar— el porque viene escrito en `porQueNoSeVe`.
 */
export interface EntregaDeLaPrueba {
  entregableRequeridoId: number
  nombre: string
  detalle: string
  /** ARCHIVO, ENLACE o CUALQUIERA: lo que la prueba admitia. */
  formato: string
  esObligatorio: boolean
  loEntrego: boolean
  enlace: string | null
  archivoId: number | null
  archivoNombre: string | null
  /** Pudo entregarlo varias veces antes del plazo; esta es la ultima. */
  version: number | null
  subidoEn: string | null
  porQueNoSeVe: string | null
}

/** El enlace firmado del bucket, con cuando caduca. */
export interface EnlaceArchivo {
  url: string
  /** ⚠️ Se llama `expiraEn` en el record de Java. `expira` es del almacen, y no sale por HTTP. */
  expiraEn: string
  nombre: string
}

/** La cabecera del periodo de validacion, si el equipo ya lo habilito. */
export interface ValidacionPanel {
  id: number
  modalidad: string | null
  tipoVinculacion: string | null
  dias: number | null
  inicioEn: FechaIso | null
  finEn: FechaIso | null
  estado: string
  responsableUsuarioId: number | null
}

// ---------- El desglose de la evaluacion del banco ----------

/** Lo cerrado no se desglosa por pregunta: sale como un promedio sobre 100. */
export interface ResumenCerradas {
  nota: number
  preguntas: number
}

/** Una respuesta abierta con la nota de la IA. El puntaje va de 0 a 4. */
export interface RespuestaAbiertaVista {
  pregunta: string
  formato: string
  respuesta: string
  puntaje: number | null
  explicacion: string | null
  evidenciaCitada: string | null
  confianza: number | null
  /** Solo si un humano corrigio la nota; el porque es obligatorio alla. */
  motivoAjuste: string | null
  /** Que pilar alimenta esta respuesta, dicho para leer. Nulo si no cuelga de ninguno. */
  pilar: string | null
  pilarCodigo: string | null
  /**
   * Las cuatro señales que el agente marco.
   *
   * ⚠️ **Nula NO significa «ninguna se cumplio»: significa que ese banco no las
   * media.** Solo el banco CAZATALENTOS puntua asi. Pintar cuatro noes sobre una
   * evaluacion anterior la convertiria en un cero de cuatro.
   */
  senales: Senales | null
}

/**
 * Las cuatro señales de una respuesta, presentes o ausentes.
 *
 * ⚠️ **El puntaje NO es el conteo de estas cuatro.** `episodio` es una PUERTA:
 * sin el, el puntaje es 0 aunque las otras tres esten marcadas. `cumpleSenalCero`
 * tambien fuerza el 0, y cuando falta `dato` la pregunta puede declarar un tope
 * que recorta el resultado. Con la puerta abierta, el puntaje es 1 mas las otras
 * tres que esten.
 *
 * Quien las pinte tiene que contar con ver un 0 con casillas marcadas: es
 * correcto, no un error de calculo.
 */
export interface Senales {
  episodio: boolean
  autoria: boolean
  dato: boolean
  incomodidad: boolean
  cumpleSenalCero: boolean | null
}

/**
 * Un patron del cuestionario completo: lo que solo se ve mirando las 50-85
 * respuestas juntas. No descarta a nadie — es una pregunta para la conversacion.
 */
export interface PatronDelCuestionario {
  codigo: string
  titulo: string
  descripcion: string
  deCuantas: number
  total: number
}

export interface AlineacionVista {
  bloque: string
  semaforo: string
  explicacion: string | null
}

/**
 * La evaluacion del banco, abierta por dentro. Sin evaluacion asignada todo
 * viene vacio; entregada pero sin calificar trae las respuestas sin nota.
 * Nunca es 404: una evaluacion sin calificar es un estado normal.
 */
export interface DesgloseEvaluacion {
  postulacionId: number
  estado: string | null
  entregadaEn: FechaIso | null
  notaEvaluacion: number | null
  cerradas: ResumenCerradas
  abiertas: RespuestaAbiertaVista[]
  alineacion: AlineacionVista[]
  patrones: PatronDelCuestionario[]
  /**
   * El desglose por criterios de las preguntas propias de la vacante (V66).
   * Vacio en los demas bancos, que se siguen leyendo con `abiertas` y `cerradas`.
   */
  porPuntos?: DesglosePorPuntos | null
}

/** Las preguntas propias, criterio por criterio, con de donde sale cada punto. */
export interface DesglosePorPuntos {
  /** La suma de lo que ya tiene nota. */
  total: number
  /** Si todas las preguntas con puntos tienen nota: solo entonces hay nota del banco. */
  completo: boolean
  /** Si quien mira tiene `ajustar_nota`: el panel no sabe sus permisos. */
  puedeAjustar: boolean
  recalificacion: 'EN_CURSO' | 'PENDIENTE' | null
  motivoRecalificacion: string | null
  criterios: CriterioDelDesglose[]
  sinCriterio: PreguntaDelDesglose[]
}

export interface CriterioDelDesglose {
  id: number
  nombre: string
  queEvalua: string | null
  maximo: number
  /** Vacia mientras falte alguna abierta: un criterio a medias no enseña nota parcial. */
  nota: number | null
  sistema: number
  sistemaMaximo: number
  ia: number
  iaMaximo: number
  pendiente: boolean
  preguntas: PreguntaDelDesglose[]
}

export interface PreguntaDelDesglose {
  preguntaId: number
  respuestaId: number | null
  tipo: string
  enunciado: string
  maximo: number
  obtenido: number | null
  pendiente: boolean
  respuesta: string | null
  opcionesElegidas: string[]
  explicacion: string | null
  evidenciaCitada: string | null
  /** La nota que puso la IA, cuando una persona la ajusto despues. */
  puntajeIa: number | null
  ajustada: boolean
  ajustadaPor: string | null
  ajustadaEn: FechaIso | null
  motivoAjuste: string | null
  /** Una pregunta de 0 puntos: se guarda y se ve, pero no suma. */
  sinPuntos: boolean
}

export interface RankingVacante {
  vacanteId: number
  vacante: string
  puesto: string
  nivelPuesto: string
  total: number
  conPasadaFina: number
  calificados: number
  enCurso: number
  fallidos: number
  /**
   * Si esta petición pudo siquiera consultar la pretensión salarial.
   *
   * Sin el permiso `ver_pretension` —solo lo tiene Dirección— el backend ni lanza
   * la consulta, así que una columna vacía tiene dos lecturas opuestas. Este
   * booleano es lo único que las separa desde el navegador.
   */
  puedeVerPretension: boolean
  /**
   * Si ESTA vacante publica lo que paga (V54).
   *
   * Es lo que le da sentido a la columna de la pretension: con el sueldo oculto
   * nadie estaba obligado a decir el suyo, y una columna entera vacia significa
   * que el trato funciono — no que la tanda sea de gente reservada.
   */
  vacanteMuestraSueldo: boolean
  /**
   * Si quien pide la tanda puede mover postulaciones.
   *
   * Está aquí por lo mismo que en la ficha: **el login solo devuelve token e
   * id**, así que el panel no tiene otra forma de saber qué permisos trae la
   * sesión. Lo usa la mesa de la tabla para decidir si ofrece descartar a la
   * tanda marcada; sin él, ese botón saldría para todo el mundo y la mitad del
   * equipo descubriría su rol chocando contra un 403 con seis marcadas.
   *
   * ⚠️ Dice si el permiso **está**, no hasta dónde llega su alcance. Es para
   * decidir qué se pinta, nunca la defensa.
   */
  puedeMoverPostulacion: boolean
  /**
   * Si quien mira puede ver las reseñas de empresas de esta tanda (V63): el
   * permiso `ver_resenas_candidato` con alcance sobre ESTA vacante. Es lo que
   * ofrece la columna «Reseñas» en el menú «Columnas».
   */
  puedeVerResenas?: boolean
  filas: FilaRanking[]
  /**
   * Las lineas vigentes de «Que buscar en el CV» (V80). Vacia o ausente: la vacante
   * no busca nada y no se pinta nada nuevo.
   */
  queBuscarEnElCv?: string[]
  /** Cuanto pesa «Que buscar en el CV» en la nota del CV, en % («pesa 25 %»). */
  pesoQueBuscarEnElCv?: number | null
  /** Si quien mira puede pedir «Volver a buscar» (`ajustar_nota`). Una pista, no la defensa. */
  puedeVolverABuscar?: boolean
}

export interface FichaPostulacion {
  id: number
  uuid: string
  candidato: string
  correo: string
  vacante: string
  estado: string
  estadoNombre: string
  grupoPrioridad: string | null
  motivoCierre: string | null
  resultadoOrgulloso: string | null
  enlaces: string[]
  archivoCvId: number | null
  creadoEn: FechaIso
  movidoEn: FechaIso | null
  /**
   * Si quien abrio la ficha tiene `mover_postulacion`.
   *
   * No es un dato del candidato: es una facultad de quien mira, y viaja en la
   * ficha por la misma razon que `puedeVerPretension` viaja en el ranking —el
   * login solo devuelve token e id, asi que el panel no tiene ninguna otra
   * forma de saber que permisos trae la sesion—. Sin el, la unica manera de
   * averiguar si se puede descartar a alguien seria intentarlo y leer el 403.
   *
   * Es para decidir que se pinta, NUNCA la defensa: quien decide de verdad es
   * el `@PreAuthorize` del backend.
   */
  puedeMoverPostulacion: boolean
  /**
   * Lo que pidio al postular a ESTA vacante, ya escrito («S/ 3 800»).
   *
   * ⚠️ **Solo con el permiso `ver_pretension`; sin el llega `null`.** El mismo
   * trato que en el ranking y en el perfil: si apareciera junto a la nota para
   * todo el mundo, pesaria en la decision.
   *
   * `null` **no** significa que no la declarara: `porQueSinPretension` dice cual
   * de los tres motivos es.
   */
  pretensionDeclarada: string | null
  /**
   * Por que no hay pretension que enseñar, cuando no la hay.
   *
   * Tres motivos y solo uno es verdad cada vez: sin permiso, la vacante no
   * publicaba su sueldo —y entonces a nadie se le exigio—, o de verdad no la
   * declaro. Un hueco a secas se lee siempre como el tercero, que es el unico
   * que acusa al candidato.
   */
  porQueSinPretension: string | null
  /**
   * Si quien mira puede contratar desde aquí (V64): la decisión en verde, con
   * `decidir_contratacion` —o `cambiar_decision` si ya hubo una— y la
   * postulación sin terminar. Opcional porque una ficha de antes no lo traía.
   */
  puedeContratar?: boolean
  /** La ficha de colaborador que salió de esta contratación, para quien puede verla. */
  colaboradorId?: number | null
  /** Contratado, sin ficha todavía, y quien mira puede darla de alta. */
  puedeDarDeAlta?: boolean
  /** Ya tiene ficha y quien mira puede abrirla. */
  puedeVerColaborador?: boolean
  /**
   * Por qué espera en «por confirmar» en vez de haber pasado sola a la prueba, cuando
   * la razón es su nota (V72): «Nota 58,20: no llega a la mínima de la vacante (60)» o
   * «Sin nota completa: revisa el Perfil Integral». Lo escribe el servidor con la misma
   * regla que usa el pase; `null` en cualquier otro caso. Opcional porque una ficha de
   * antes no lo traía.
   */
  porQueEsperaElPase?: string | null
  /**
   * Si quien mira puede reabrirla (diciembre de 2026): no continúa por un
   * requisito indispensable que el candidato no marcó al postular, su vacante
   * sigue publicada y quien mira puede mover postulaciones de esa vacante. Es la
   * misma regla del endpoint, escrita en el servidor: el panel no sabe sus
   * permisos. Opcional porque una ficha de antes no lo traía.
   */
  puedeReabrir?: boolean
}

/** La postulación ya reabierta: el estado al que entró y su nombre. */
export interface PostulacionReabierta {
  id: number
  estado: string
  estadoNombre: string
}

export interface PasoHistorialPanel {
  estadoAnterior: string | null
  estadoNuevo: string
  usuarioId: number | null
  fueElSistema: boolean
  fuePorLote: boolean
  motivo: string | null
  ocurridaEn: FechaIso
}

/**
 * Lo que el agente POTENCIAL_RIESGO marcó al cerrar el perfil integral.
 *
 * ⚠️ **`descripcion`, no `texto`.** Esta interfaz declaraba `texto`, un campo
 * que el backend no manda en ninguna versión: `HallazgoResponse` es
 * `(tipo, descripcion, evidencia, esCanalizable, sugerencia)`. La ficha pintaba
 * la etiqueta —FORTALEZA, RIESGO CRITICO— seguida de un `undefined` que React
 * no dibuja, así que durante meses la lista fue una columna de rótulos sin una
 * sola frase. Los cinco nombres de aquí son ahora los del backend, letra por
 * letra: si uno cambia allá, TypeScript no lo va a notar y esto vuelve a pasar.
 *
 * Los cinco tipos —FORTALEZA · RIESGO_CRITICO · RIESGO_DESARROLLABLE ·
 * PREFERENCIA · FALTA_EVIDENCIA— no se mezclan entre sí: un riesgo que se puede
 * corregir y algo que sencillamente no sabemos no son lo mismo.
 */
export interface Hallazgo {
  tipo: string
  /** Qué es, en una frase. */
  descripcion: string
  /** En qué se basó. Puede faltar. */
  evidencia: string | null
  /** Si es de las cosas que se pueden trabajar dentro. */
  esCanalizable: boolean
  /** Qué hacer con eso, cuando el agente propuso algo. */
  sugerencia: string | null
}

/**
 * Una alerta del perfil: `CONTRADICCION` o `DEMASIADO_IDEAL`.
 *
 * ⚠️ **Nunca descarta a nadie (RF-64)**: es una pregunta para la conversación
 * final, no un veredicto. La `CONTRADICCION` no la escribe la IA — la levanta el
 * sistema comparando dos respuestas de la misma persona entre sí.
 *
 * ⚠️ **Se declara pero HOY no se pinta en ninguna pantalla.** Está aquí porque
 * el backend la manda y un tipo que calla lo que llega es el que produjo el
 * fallo de `Hallazgo`: la ficha enseña solo fortalezas, riesgos y faltas de
 * evidencia, por decisión, y las alertas se quedaron fuera. El ranking sigue
 * contándolas, así que ese número no se puede abrir en ninguna parte; el día que
 * se quiera, la lista está a una línea de distancia.
 */
export interface AlertaDelPerfil {
  tipo: string
  descripcion: string
  creadoEn: FechaIso
}

export interface PerfilIntegral {
  postulacionId: number
  estadoCalificacion: string
  resumen: string | null
  adecuacion: number | null
  potencial: number | null
  altoRendimiento: number | null
  confianzaEvidencia: number | null
  notaEtapa: number | null
  actualizadoEn: FechaIso | null
  hallazgos: Hallazgo[]
  notasCriterio: NotaCriterio[]
  /**
   * Puede llegar sin definir contra un backend anterior al campo. Quien la pinte
   * la trata como lista vacía, que es lo que era hasta ahora en la práctica.
   */
  alertas?: AlertaDelPerfil[]
}

// ---------- Simulacion ----------

export interface TramoSesionPanel {
  codigo: string
  nombre: string
  minutoInicio: number
  minutoFin: number
}

export interface SesionPanel {
  id: number
  fechaHora: FechaIso
  duracionMinutos: number
  modalidad: string
  lugar: string | null
  enlace: string | null
  cupo: number
  /**
   * El aforo ocupado, **no la longitud de la lista de inscritos**.
   *
   * ⚠️ Las dos cifras pueden no coincidir y eso es correcto: quien no tiene
   * `ver_inscritos_simulacion` recibe el conteo entero —es aforo, no
   * identidades— y una lista vacia. Derivar el numero de `inscritos.length`
   * enseñaria «0 de 5» en una sesion llena.
   */
  inscritos: number
  estado: string
  enunciado: string | null
  vacanteIds: number[]
  responsableIds: number[]
  tramos: TramoSesionPanel[]
}

/**
 * Quien eligio esta fecha. Una fila por inscripcion vigente.
 *
 * `inscripcionId` es lo que abre el trabajo de la sesion: es lo que piden
 * `/inscripciones/{id}/asistencia` y `/inscripciones/{id}/marcas`, y hasta el
 * commit que trajo esta ruta no habia forma de averiguarlo desde el panel.
 *
 * ⚠️ **`asistio` tiene tres valores, no dos.** `null` es «nadie lo ha marcado
 * todavia», que no es «no vino». Pintarlos igual convierte una sesion sin
 * pasar lista en una sesion a la que no fue nadie.
 */
export interface InscritoEnSesion {
  inscripcionId: number
  postulacionId: number
  candidato: string
  vacante: string
  inscritaEn: FechaIso
  asistio: boolean | null
}

/** Uno de los diez eventos observables, con la hora en que ocurrio. */
export interface MarcaSimulacion {
  evento: string
  ocurridaEn: FechaIso
}

export interface CrearSesion {
  fechaHora: FechaIso
  duracionMinutos: number
  modalidad: 'GRUPAL' | 'INDIVIDUAL'
  lugar?: string
  enlace?: string
  cupo: number
  enunciado?: string
  vacanteIds: number[]
}

// ---------- Configuracion ----------

export interface Parametro {
  codigo: string
  valor: string
  tipo: string
  descripcion: string
}

export interface UsuarioEquipo {
  id: number
  correo: string | null
  usuarioRenaserOsId: string | null
  areaId: number | null
  esActivo: boolean
  roles: string[]
}

export interface RolPanel {
  id: number
  codigo: string
  nombre?: string
}

/**
 * Los tres alcances de un permiso, de mas a menos.
 *
 * ⚠️ **No son niveles de un mismo eje**: `SUS_VACANTES` se lee de la vacante y
 * `PROPIO` de la persona que llama. En el panel `PROPIO` casi nunca sirve
 * —nadie mira ahi su propia postulacion— y el backend lo trata como «no
 * alcanza a nadie» en toda la simulacion.
 */
export type AlcancePermiso = 'TODO' | 'SUS_VACANTES' | 'PROPIO'

/**
 * Una casilla de la matriz: un permiso del catalogo y que alcance tiene este
 * rol sobre el.
 *
 * Llega el catalogo **entero**, no solo lo concedido: sin lo que falta no se
 * puede conceder nada. `alcance: null` es exactamente eso — este rol no tiene
 * este permiso.
 *
 * ⚠️ **Llega ordenado por grupo y orden desde el backend. No reordenar aqui**:
 * el orden dentro de un grupo es el del proceso, no el alfabetico.
 */
export interface PermisoDelRol {
  codigo: string
  etiqueta: string
  grupo: string
  orden: number
  alcance: AlcancePermiso | null
}

/**
 * Un area de la organizacion: la estructura de la empresa.
 *
 * ⚠️ `esActiva` **solo dice algo en la lista de todas**. `GET /areas` filtra por
 * activas, asi que ahi llega siempre `true` y no distingue nada. Dejo de ser
 * opcional cuando aparecio la segunda lista: un `esActiva` que puede faltar se
 * lee como `false` con un `??` mal puesto y pinta viva un area retirada.
 */
export interface AreaPanel {
  id: number
  nombre: string
  esActiva: boolean
}

/**
 * Lo que se lleva por delante borrar un area, contado ANTES de borrarla.
 *
 * Se pide al abrir la confirmacion, no al confirmar: quien borra tiene que ver
 * cuantas solicitudes y cuantas personas se mueven mientras todavia puede
 * arrepentirse.
 */
export interface ImpactoDeBorrarArea {
  areaId: number
  nombre: string
  solicitudes: number
  usuarios: number
}

// ---------- El banco de preguntas ----------

/** BORRADOR se edita entero, PUBLICADA circula, ARCHIVADA es historia. */
export type EstadoDeVersion = 'BORRADOR' | 'PUBLICADA' | 'ARCHIVADA'

/**
 * NIVEL es el banco que se le pone delante al candidato segun el nivel del
 * puesto; ALINEACION es el otro banco y **no lleva nivel**, asi que su
 * `nivelPuestoCodigo` viaja en null.
 */
export type TipoDeBanco = 'NIVEL' | 'ALINEACION'

/**
 * Copia de `VersionBancoResponse`.
 *
 * ⚠️ **No hay campo `nombre`.** El nombre que se lee en pantalla es `etiqueta`;
 * este tipo lo declaraba y nadie lo mandaba nunca.
 */
export interface VersionBanco {
  id: number
  tipoBanco: TipoDeBanco
  nivelPuestoCodigo: string | null
  etiqueta: string
  estado: EstadoDeVersion
  /**
   * Cuanto se espera que dure responder este banco.
   *
   * ⚠️ **Null en todo banco anterior a la V44**, que es cuando el tiempo se mudo
   * aqui desde la plantilla de evaluacion. Los archivados se quedaron sin el a
   * proposito: sus evaluaciones ya rendidas siguen leyendo el de su plantilla, y
   * reescribirlo hacia atras cambiaria lo que se le dijo a esa gente.
   */
  /* Opcional a proposito: un backend anterior a la V44 NO manda el campo, asi
     que quien lo pinta comprueba `typeof === 'number'`, no `!== null`. */
  minutosObjetivo?: number | null
  publicadaEn: FechaIso | null
}

/** Copia de `CrearVersionBanco`. Nace siempre en BORRADOR y vacia. */
export interface NuevaVersionBanco {
  tipoBanco: TipoDeBanco
  /** Null en ALINEACION, obligatorio de hecho en NIVEL: sin el no rige a nadie. */
  nivelPuestoCodigo: string | null
  etiqueta: string
}

/**
 * Copia de `ResultadoImportacion`.
 *
 * ⚠️ **El Excel NO devuelve una `VersionBanco`**, que es lo que este archivo
 * declaraba. Devuelve el recuento de lo que entro, y ese recuento es lo unico
 * que permite comprobar que el archivo se leyo entero.
 */
export interface ResultadoDeImportacion {
  versionBancoId: number
  etiqueta: string
  preguntas: number
  opciones: number
  camposCaso: number
  rangos: number
  pares: number
  dimensionesAsignadas: number
}

/**
 * Copia de `PreguntaResponse`.
 *
 * ⚠️ **`logicaInterna` entra pero jamas sale** (RF-53 del backend): no esta en
 * el `record` y no hay que inventarle un hueco aqui.
 */
export interface PreguntaDelBanco {
  id: number
  versionBancoId: number
  codigo: string
  bloque: string | null
  tipo: string
  enunciado: string
  situacion: string | null
  esPuntuable: boolean
  orden: number | null
  /** 0 no suma, 1 vale hasta 3 puntos, 2 hasta 6. */
  peso: number | null
  /** El item clave (★): hay que preguntar por el en la entrevista. */
  esClave: boolean
  /** Descarta al candidato por si solo, con independencia del puntaje. */
  esEliminatorio: boolean
  casosPedidos: number | null
  rangosDePreguntaCodigo: string | null
  formulaPuntaje: string | null
}

export interface PlantillaEvaluacionPanel {
  id: number
  nombre: string
  nivelPuestoCodigo: string
  familiaCodigo: string | null
  version: number
  estado: string
  minutosObjetivo: number | null
  vigenciaMeses: number | null
  publicadaEn: FechaIso | null
}

export interface VersionPesos {
  id: number
  etiqueta: string
  estado: string
  publicadaEn: FechaIso | null
}

// ---------- Solicitudes y catalogos ----------

/** Un resultado esperado y como se sabra si se cumplio. */
export interface ResultadoEsperado {
  descripcion: string
  indicador: string | null
}

/**
 * Lo que pide `POST /solicitudes`.
 *
 * ⚠️ **`resultadosEsperados` van entre 3 y 5**, ni uno menos ni uno mas: el
 * backend lo valida con `@Size(min = 3, max = 5)`.
 */
export interface CrearSolicitud {
  areaId: number
  puestoId: number
  urgencia: string
  resultadoPrincipal: string
  motivo: string
  consecuenciaNoContratar: string
  analisisCapacidad: string
  resultadosEsperados: ResultadoEsperado[]
  nivelPuestoCodigo?: string
  familiaCodigo?: string
  modalidad?: string
  horario?: string
}

export interface SolicitudResumen {
  id: number
  estado: string
  urgencia: string
  areaId: number | null
  puestoId: number | null
  puestoNombre: string | null
  nivelPuestoCodigo: string | null
  familiaCodigo: string | null
  resultadoPrincipal: string | null
  creadoEn: FechaIso
}

export interface EntradaCatalogo {
  codigo: string
  nombre: string
}

export interface EstadoCatalogo extends EntradaCatalogo {
  etapaCodigo: string | null
  esperaA: string
  orden: number
  esFinal: boolean
}

/**
 * Una etapa del catálogo (V95): su explicación y sus marcas. Con esto se pintan
 * apagadas, en «Etapas de esta vacante», las que la vacante no tiene. Los campos
 * nuevos pueden faltar en un backend anterior.
 */
export interface EtapaCatalogo extends EntradaCatalogo {
  descripcion?: string
  fijaPrimera?: boolean
  /** Si el recorrido la tiene, va siempre la última (V98): la Decisión. */
  fijaUltima?: boolean
  enPredeterminado?: boolean
  orden?: number
}

export interface Catalogos {
  nivelesPuesto: EntradaCatalogo[]
  familias: EntradaCatalogo[]
  etapas: EtapaCatalogo[]
  urgencias: EntradaCatalogo[]
  tiposCierre: EntradaCatalogo[]
  motivosCierre: EntradaCatalogo[]
  estados: EstadoCatalogo[]
}

// ---------- La prueba tecnica del puesto (metodo CAZATALENTOS) ----------
// Copiados de `DtosFichaVacante` y `DtosCuestionarioTecnico` del backend.

export type EstadoFichaDelPuesto = 'BORRADOR' | 'COMPLETA'
export type TamanoDeEmpresa = 'MICRO' | 'MEDIA' | 'GRANDE'

/**
 * El cuerpo del PUT de la ficha.
 *
 * ⚠️ **Es un reemplazo completo, no un parche.** Lo que no viaje se borra en el
 * servidor: el formulario manda los 22 campos siempre, aunque solo cambie uno.
 * Todos admiten `null` porque BORRADOR se guarda a medias.
 */
export interface GuardarFichaDelPuesto {
  q1Resultado: string | null
  q2Riesgo: string | null
  q3DiaReal: string | null
  q4EpocaDorada: string | null
  q5Estructura: string | null
  q6Autonomia: string | null
  q7JefeDirecto: string | null
  q8LoIncomodo: string | null
  q9Requerimientos: string | null
  q10Espejo: string | null
  genteEnEmpresa: number | null
  genteACargo: number | null
  /** El orden ES la velocidad de daño: el 1 es el que se nota primero. Sin huecos. */
  riesgo1: string | null
  riesgo2: string | null
  riesgo3: string | null
  riesgo4: string | null
  eliminatoria1: string | null
  eliminatoria2: string | null
  requerimiento1: string | null
  requerimiento2: string | null
  requerimiento3: string | null
  /** F1..F7 separadas por coma, p. ej. `F4` o `F4,F1`. */
  familias: string | null
}

/** La version de pesos que corresponde al tamaño derivado, para asignarla con un clic. */
export interface PesosSugeridos {
  id: number
  etiqueta: string
  yaAsignada: boolean
}

export interface FichaDelPuesto extends GuardarFichaDelPuesto {
  id: number
  vacanteId: number
  /** Derivado de `genteEnEmpresa`: ≤30 MICRO · 31–200 MEDIA · 200+ GRANDE. */
  tamano: TamanoDeEmpresa | null
  /** COMPLETA es lo que enciende «generar cuestionario». La calcula el servidor. */
  estado: EstadoFichaDelPuesto
  actualizadoEn: FechaIso | null
  pesosSugeridos: PesosSugeridos | null
}

export interface PreguntaDelCuestionario {
  id: number
  codigo: string
  /** EXPERIENCIA · RIESGO_1 · RIESGO_2 · RIESGO_3 · REQUERIMIENTO · DILEMA · PRESENCIAL */
  bloque: string
  enunciado: string
  c3Esperado: string | null
  c4Esperado: string | null
  senalDeCero: string | null
  /** La muestra de trabajo: nunca se envia al candidato. */
  presencial: boolean
  orden: number | null
}

/**
 * El cuestionario de la vacante: el borrador si hay, si no la publicada.
 *
 * `generacion` es el ultimo trabajo del REDACTOR: SIN_PEDIR · EN_CURSO ·
 * FALLIDA · LISTA. `desactualizado`: la ficha cambio despues de generar esto.
 * Sin version todavia, `versionBancoId` y `estado` vienen nulos y `preguntas` vacia.
 */
export interface CuestionarioTecnico {
  versionBancoId: number | null
  estado: string | null
  desactualizado: boolean
  generacion: string
  preguntas: PreguntaDelCuestionario[]
}

/** Lo que contesta pedir la generacion: 202 y si se encolo o no. */
export interface GeneracionPedida {
  encolada: boolean
}

/** ⚠️ Reemplazo completo de la pregunta: van los cuatro campos aunque cambie uno. */
export interface CorregirPreguntaTecnica {
  enunciado: string
  c3Esperado: string | null
  c4Esperado: string | null
  senalDeCero: string | null
}

// ---------- Las reseñas de empresas (V63) ----------

/** El promedio y el reparto de las reseñas VISIBLES. */
export interface ResumenResenasPanel {
  promedio: number | null
  cantidad: number
  reparto: { estrellas: number; cantidad: number }[]
}

/** Una reseña visible, tal como la lee cualquier empresa. */
export interface ResenaVisible {
  id: number
  estrellas: number
  /** El nombre ACTUAL de la empresa autora. */
  empresa: string
  puesto: string | null
  texto: string
  publicadaEn: FechaIso
  editada: boolean
  /** La respuesta de la persona, si se ve. La ocultada no viaja. */
  respuesta: { texto: string; publicadaEn: FechaIso; editada: boolean } | null
}

/**
 * Las reseñas de la persona de una postulación y, si toca, el bloque de la
 * empresa autora.
 *
 * ⚠️ El panel no tiene endpoint de «mis permisos»: `puedeVerResenas` y
 * `puedeResenar` dicen qué pintar. Sin permiso, los datos ni viajan.
 */
export interface ResenasDeLaPostulacion {
  /** Cómo se llama la persona: «Respuesta de …». */
  persona: string
  puedeVerResenas: boolean
  resumen?: ResumenResenasPanel
  resenas?: ResenaVisible[]
  /** Con `resenar_contratado` sobre esta contratación y la postulación en CONTRATADO. */
  puedeResenar: boolean
  miResena?: LaResenaDeMiEmpresa
}

export type EstadoDeMiResena =
  | 'AUN_NO_TOCA'
  | 'SE_PUEDE_ESCRIBIR'
  | 'EDITABLE'
  | 'FIJA'
  | 'OCULTADA'

export interface LaResenaDeMiEmpresa {
  estado: EstadoDeMiResena
  empresa: string
  puesto: string | null
  contratadoEn: FechaIso
  /** La contratación más 30 días. */
  abreEn: FechaIso
  resena: ResenaDeMiEmpresa | null
}

export interface ResenaDeMiEmpresa {
  id: number
  estrellas: number
  texto: string
  publicadaEn: FechaIso
  editada: boolean
  /** La primera publicación más 30 días; editarla no lo alarga. */
  editableHasta: FechaIso
  notaOcultacion: string | null
  respuesta: RespuestaParaLaAutora | null
}

export interface RespuestaParaLaAutora {
  texto: string
  publicadaEn: FechaIso
  editada: boolean
  ocultada: boolean
  /** `EN_REVISION`, `MANTENIDA`, `OCULTADA` o nulo. */
  reporte: 'EN_REVISION' | 'MANTENIDA' | 'OCULTADA' | null
  notaReporte: string | null
  puedeReportar: boolean
}

export interface EscribirResena {
  estrellas: number
  texto: string
}

export interface ReportarRespuesta {
  motivo: 'OFENSIVA' | 'DATOS_PERSONALES' | 'DISCRIMINATORIA' | 'FALSA' | 'OTRO'
  comentario: string | null
}

/** Una tarjeta de «Reseñas reportadas». */
export interface ReporteParaModerar {
  id: number
  /** Qué se juzga: la reseña, o la respuesta a ella. */
  objeto: 'RESENA' | 'RESPUESTA'
  empresa: string
  persona: string
  estrellas: number
  textoResena: string
  textoRespuesta: string | null
  motivo: ReportarRespuesta['motivo']
  comentario: string | null
  reportadoEn: FechaIso
  estado: 'PENDIENTE' | 'MANTENIDA' | 'OCULTADA' | 'RETIRADA'
  resueltoEn: FechaIso | null
  notaRevision: string | null
}

export interface ResolverReporte {
  decision: 'MANTENER' | 'OCULTAR'
  nota: string
}
