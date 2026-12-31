/**
 * Las rutas del portal, en un solo sitio.
 *
 * Se escriben aqui y no sueltas por las pantallas para que cambiar una direccion
 * sea cambiar una linea. El enrutador usa los patrones; todo lo demas usa las
 * funciones.
 */

export const patrones = {
  inicio: '/',
  /**
   * Buscar vacantes: la pantalla con el buscador, los filtros y el orden. Hasta el
   * 25/09/2026 «las vacantes» eran una sección de la portada, `/#vacantes-abiertas`,
   * que sigue existiendo con las tres más recientes.
   */
  vacantes: '/vacantes',
  vacante: '/vacantes/:vacanteId',
  /**
   * El perfil público de una empresa (V85), sin cuenta como el tablón: su
   * presentación y todas sus vacantes abiertas. El código va en minúsculas
   * (`/empresas/molinos-del-sur`).
   */
  empresa: '/empresas/:codigo',
  /** El módulo «Perfil de la empresa» del panel (V85), fuera de Configuración. */
  adminEmpresa: '/admin/empresa',
  postular: '/vacantes/:vacanteId/postular',
  ingresar: '/ingresar',
  acceso: '/acceso',
  registro: '/registro',
  clave: '/clave',
  /**
   * Elegir la contraseña nueva con el enlace del correo. El token llega en la
   * query y la pantalla lo quita de la barra al cargar (`replace`).
   */
  restablecer: '/restablecer',
  perfil: '/perfil',
  procesos: '/procesos',
  proceso: '/procesos/:uuid',
  evaluacion: '/procesos/:uuid/evaluacion',
  prueba: '/procesos/:uuid/prueba',
  /** La otra forma de la etapa de la prueba: el cuestionario técnico de la vacante. */
  cuestionarioTecnico: '/procesos/:uuid/prueba-tecnica',
  simulacion: '/procesos/:uuid/simulacion',
  validacion: '/procesos/:uuid/validacion',
  decision: '/procesos/:uuid/decision',
  privacidad: '/privacidad',
  /**
   * La politica de privacidad **sin sesion**.
   *
   * No duplica a `/privacidad`: aquella es el panel de acciones y todas
   * necesitan saber quien las pide. Esta existe porque Google Play exige una
   * URL de politica que se pueda leer sin cuenta, y porque el borrado de datos
   * tiene que poder pedirse desde la web sin instalar la aplicacion.
   */
  politica: '/politica-de-privacidad',

  // ---------- El panel del equipo ----------
  adminEntrar: '/admin/entrar',
  /**
   * Canjear la invitacion del correo. El token va en la query, como el acceso
   * del candidato.
   *
   * ⚠️ **Hay dos**, y no es un descuido. El backend arma el enlace como
   * `{renaser.panel.url}/invitacion?token=…`, asi que si esa propiedad no
   * apunta a `…/admin` el correo manda a `/invitacion` a secas. La segunda ruta
   * recoge ese caso y redirige conservando el token; sin ella, el comodin de
   * abajo lo tragaria y el token desapareceria en silencio.
   */
  adminInvitacion: '/admin/invitacion',
  invitacionSuelta: '/invitacion',
  /** Pedir el enlace de contraseña nueva del panel. Sin la línea de talento. */
  adminClave: '/admin/clave',
  /**
   * Elegir la contraseña nueva del panel.
   *
   * ⚠️ **Aquí no hay ruta suelta como la de `/invitacion`, y no puede haberla.**
   * `/restablecer` a secas es la pantalla del candidato; por eso el backend arma
   * el enlace del equipo con `/admin/restablecer` siempre, lleve o no
   * `renaser.panel.url` el `/admin`. Un enlace de equipo nunca aterriza en el
   * portal.
   */
  adminRestablecer: '/admin/restablecer',
  adminVacantes: '/admin',
  /**
   * Las vacantes archivadas, en su propia direccion.
   *
   * Direccion y no un estado dentro de `/admin`: la vista tiene que sobrevivir a
   * la recarga y al boton Atras del navegador. Con un `useState` dentro de la
   * lista, recargar devolveria a la lista habitual sin decir nada y Atras
   * saldria del panel entero.
   */
  adminVacantesArchivadas: '/admin/archivadas',
  adminVacante: '/admin/vacantes/:id',
  /** La ficha del puesto y su cuestionario tecnico: la primera sub-ruta de una vacante. */
  adminPruebaTecnica: '/admin/vacantes/:id/prueba-tecnica',
  /** Las preguntas propias de la vacante, agrupadas por criterios (V66). */
  adminPreguntasPropias: '/admin/vacantes/:id/preguntas',
  /** La prueba técnica de una vacante nueva, escrita en el editor (V67). */
  adminPruebaPropia: '/admin/vacantes/:id/prueba',
  /**
   * El visor de los informes por etapa (spec informe-pdf-por-etapa): la lista de
   * postulantes —en el orden de su nota ponderada, el mismo del informe general— y el
   * informe del que se elija. Quién y qué pestaña van en la query
   * (`?postulante=12&etapa=cv`), para que «Ver informes» desde la ficha abra el visor en
   * esa persona.
   */
  adminInformes: '/admin/vacantes/:id/informes',
  /**
   * El informe general de la vacante: los 5 primeros comparados (spec informe-del-grupo).
   * Si se elige a otras personas, van en la query (`?personas=11,12`).
   */
  adminInformeGeneral: '/admin/vacantes/:id/informe-general',
  adminSesiones: '/admin/simulacion',
  /**
   * «Pruebas»: el índice de las preguntas y pruebas que la empresa escribió en
   * sus vacantes (spec pruebas-indice-de-la-empresa). La pestaña, los filtros y
   * la fila abierta viajan en la query (`?tipo=prueba&nivel=EJECUCION&vacante=12`).
   */
  adminPruebas: '/admin/pruebas',
  /**
   * La versión de una plantilla de la antigua sección «Pruebas», retirada: solo
   * lleva a la lista de vacantes, para quien la tenga guardada. Leía el
   * catálogo de preguntas de toda la plataforma (spec
   * fuga-del-catalogo-de-preguntas).
   */
  adminVersionDePruebaRetirada: '/admin/pruebas/versiones/:versionId',
  adminConfiguracion: '/admin/configuracion',
  /**
   * La gestión de personas (V64): la lista, el alta y la ficha. `nuevo` va
   * antes que `:id` solo por legibilidad: el enrutador ya prefiere el tramo fijo.
   */
  adminColaboradores: '/admin/colaboradores',
  adminNuevoColaborador: '/admin/colaboradores/nuevo',
  adminColaborador: '/admin/colaboradores/:id',
} as const

export const rutas = {
  inicio: () => '/',
  /**
   * La búsqueda, los filtros y el orden viajan en la query (`?q=…&ciudad=1501`):
   * quien ya la tiene la pasa entera para volver a la lista tal como estaba.
   */
  vacantes: (busqueda?: string) =>
    busqueda === undefined || busqueda === '' || busqueda === '?' ? '/vacantes' : `/vacantes${busqueda.startsWith('?') ? '' : '?'}${busqueda}`,
  vacante: (vacanteId: number | string) => `/vacantes/${vacanteId}`,
  /** El perfil público de una empresa, con su código en minúsculas. */
  empresa: (codigo: string) => `/empresas/${encodeURIComponent(codigo.toLowerCase())}`,
  postular: (vacanteId: number | string) => `/vacantes/${vacanteId}/postular`,
  /** Recuerda a que vacante se estaba postulando, para volver despues. */
  ingresar: (vacanteId?: number | string) =>
    vacanteId === undefined ? '/ingresar' : `/ingresar?vacante=${vacanteId}`,
  /** La entrada sin contrasena. El token va en la query, no en el camino. */
  acceso: (token: string) => `/acceso?token=${encodeURIComponent(token)}`,
  /** El registro recuerda a que vacante se estaba postulando, para volver despues. */
  registro: (vacanteId?: number | string) =>
    vacanteId === undefined ? '/registro' : `/registro?vacante=${vacanteId}`,
  /** La contraseña olvidada: pedir el enlace para elegir una nueva. */
  clave: (vacanteId?: number | string) =>
    vacanteId === undefined ? '/clave' : `/clave?vacante=${encodeURIComponent(vacanteId)}`,
  /** Solo para pruebas y documentación: el enlace lo arma el backend. */
  restablecer: (token: string) => `/restablecer?token=${encodeURIComponent(token)}`,
  perfil: () => '/perfil',
  /** La sección «Reseñas de empresas» del perfil: a donde llevan sus avisos (V63). */
  resenasDelPerfil: () => '/perfil#resenas',
  /**
   * El celular de la cuenta, con el campo ya abierto: a donde lleva «Cámbialo en Mi
   * cuenta» de la ventana «Notificaciones» (V92). Ver `ANCLA_CELULAR` en `MiCelular`.
   */
  celularDeLaCuenta: () => '/perfil#celular',
  procesos: () => '/procesos',
  proceso: (uuid: string) => `/procesos/${uuid}`,
  evaluacion: (uuid: string) => `/procesos/${uuid}/evaluacion`,
  prueba: (uuid: string) => `/procesos/${uuid}/prueba`,
  cuestionarioTecnico: (uuid: string) => `/procesos/${uuid}/prueba-tecnica`,
  simulacion: (uuid: string) => `/procesos/${uuid}/simulacion`,
  validacion: (uuid: string) => `/procesos/${uuid}/validacion`,
  decision: (uuid: string) => `/procesos/${uuid}/decision`,
  privacidad: () => '/privacidad',
  /**
   * La politica que se lee sin cuenta. La que Play necesita enlazar.
   *
   * Con `ancla` lleva directo a un bloque. Las casillas de consentimiento la
   * enlazan con `'el-texto-que-aceptas'`: quien pulsa desde una casilla no quiere
   * la politica entera, quiere el parrafo que esta a punto de firmar.
   */
  politica: (ancla?: string, vacanteId?: number | string) => {
    const base = '/politica-de-privacidad'
    const query = vacanteId === undefined ? '' : `?vacante=${vacanteId}`
    return ancla === undefined ? base + query : `${base}${query}#${ancla}`
  },
  /** El bloque con los textos publicados, palabra por palabra. */
  anclaDeLosTextos: 'el-texto-que-aceptas',

  // ---------- El panel del equipo ----------
  adminEntrar: () => '/admin/entrar',
  adminInvitacion: (token: string) => `/admin/invitacion?token=${encodeURIComponent(token)}`,
  adminClave: () => '/admin/clave',
  /** Solo para pruebas y documentación: el enlace lo arma el backend. */
  adminRestablecer: (token: string) =>
    `/admin/restablecer?token=${encodeURIComponent(token)}`,
  adminVacantes: () => '/admin',
  adminVacantesArchivadas: () => '/admin/archivadas',
  adminVacante: (id: number | string) => `/admin/vacantes/${id}`,
  adminPruebaTecnica: (id: number | string) => `/admin/vacantes/${id}/prueba-tecnica`,
  adminPreguntasPropias: (id: number | string) => `/admin/vacantes/${id}/preguntas`,
  adminPruebaPropia: (id: number | string) => `/admin/vacantes/${id}/prueba`,
  adminInformes: (id: number | string, postulante?: number, etapa?: string) => {
    const query = new URLSearchParams()
    if (postulante != null) query.set('postulante', String(postulante))
    if (etapa) query.set('etapa', etapa)
    const cola = query.toString()
    return `/admin/vacantes/${id}/informes${cola ? `?${cola}` : ''}`
  },
  adminInformeGeneral: (id: number | string) => `/admin/vacantes/${id}/informe-general`,
  /** La vacante con la ficha de una persona abierta en su pestaña: «Abrir ficha» del visor. */
  adminFichaEnLaVacante: (id: number | string, postulante: number, etapa: string) =>
    `/admin/vacantes/${id}?etapa=${encodeURIComponent(etapa)}&postulante=${postulante}`,
  /** Con `busqueda`, la pestaña y los filtros tal como estaban (`?tipo=prueba&…`). */
  adminPruebas: (busqueda?: string) =>
    busqueda === undefined || busqueda === '' || busqueda === '?'
      ? '/admin/pruebas'
      : `/admin/pruebas${busqueda.startsWith('?') ? '' : '?'}${busqueda}`,
  adminSesiones: () => '/admin/simulacion',
  adminConfiguracion: () => '/admin/configuracion',
  adminEmpresa: () => '/admin/empresa',
  adminColaboradores: () => '/admin/colaboradores',
  /** Con `postulacion`, el alta sale precargada con lo que se sabe del contratado. */
  adminNuevoColaborador: (postulacionId?: number) =>
    postulacionId === undefined
      ? '/admin/colaboradores/nuevo'
      : `/admin/colaboradores/nuevo?postulacion=${postulacionId}`,
  /**
   * La ficha. Con `reingreso`, abre el reingreso; con `postulacion` además, el
   * periodo nuevo queda enlazado a esa contratación.
   */
  adminColaborador: (id: number | string, reingreso?: { postulacionId?: number }) => {
    const base = `/admin/colaboradores/${id}`
    if (reingreso === undefined) return base
    return reingreso.postulacionId === undefined
      ? `${base}?reingreso=1`
      : `${base}?reingreso=1&postulacion=${reingreso.postulacionId}`
  },
} as const
