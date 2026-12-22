/**
 * Los iconos del portal, dibujados a mano.
 *
 * **Sin librería, y es una decisión.** El proyecto ya dibuja sus SVG así
 * (`Marca.tsx`), y una dependencia nueva por catorce iconos añade
 * un paquete que hay que actualizar, un estilo que no es el de la casa y peso
 * en un portal que se abre desde el teléfono.
 *
 * Todos comparten la misma rejilla —24×24, trazo de 1,5, extremos redondeados—
 * y **pintan en `currentColor`**: el icono es del color del texto que acompaña,
 * nunca de un color propio. Eso es lo que impide que se conviertan en decoración
 * y lo que mantiene la regla del violeta: si un icono no puede elegir color, no
 * puede robarle su significado al acento.
 *
 * ⚠️ **Son decorativos.** Van con `aria-hidden`, siempre al lado de un texto que
 * dice lo mismo. Un icono solo, sin palabra, es un jeroglífico — y esta es una
 * pantalla que rellena gente que busca trabajo, no gente que conoce la interfaz.
 */

interface PropsIcono {
  /** El lado del cuadrado, en píxeles. 20 va con la prosa; 16 con lo menor. */
  tamano?: number
  className?: string
}

function Icono({ tamano = 20, className, children }: PropsIcono & { children: React.ReactNode }) {
  return (
    <svg
      className={className}
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function IconoObjetivo(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M20.6 10a9 9 0 1 1-6.6-6.6M16.8 10.5A5 5 0 1 1 13.5 7M12 12l5-5m0 0V4l3-3v3h3l-3 3h-3Z" />
    </Icono>
  )
}

/** Un aviso. Va al lado del texto del error, nunca solo. */
export function IconoAviso(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.6v5" />
      <path d="M12 16.1h.01" />
    </Icono>
  )
}

/** Una información: la ⓘ que abre una explicación. Siempre con su nombre accesible. */
export function IconoInformacion(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.4" />
      <path d="M12 7.6h.01" />
    </Icono>
  )
}

export function IconoMaletin(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="2.5" y="7" width="19" height="13" rx="2" />
      <path d="M8.5 7V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7" />
      <path d="M2.5 12h19" />
    </Icono>
  )
}

export function IconoBirrete(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12 4 2.5 8.5 12 13l9.5-4.5L12 4Z" />
      <path d="M6 10.7v4.6c0 1.5 2.7 2.7 6 2.7s6-1.2 6-2.7v-4.6" />
      <path d="M21.5 8.5V14" />
    </Icono>
  )
}

export function IconoIdioma(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" />
    </Icono>
  )
}

export function IconoSello(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M8.5 13.8 7.5 21l4.5-2.4L16.5 21l-1-7.2" />
    </Icono>
  )
}

export function IconoEnlace(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M10 13.5a4 4 0 0 0 5.7.3l3-3a4 4 0 0 0-5.7-5.7l-1.6 1.6" />
      <path d="M14 10.5a4 4 0 0 0-5.7-.3l-3 3a4 4 0 0 0 5.7 5.7l1.6-1.6" />
    </Icono>
  )
}

export function IconoDocumento(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M14 2.8H7a2 2 0 0 0-2 2v14.4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7.8L14 2.8Z" />
      <path d="M14 2.8v5h5" />
      <path d="M8.5 13h7M8.5 16.5h4.5" />
    </Icono>
  )
}

export function IconoSubir(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12 16V4" />
      <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
      <path d="M4 15v3.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V15" />
    </Icono>
  )
}

export function IconoDescargar(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12 4v12" />
      <path d="m7.5 11.5 4.5 4.5 4.5-4.5" />
      <path d="M4 15v3.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V15" />
    </Icono>
  )
}

export function IconoPapelera(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M4 6.5h16" />
      <path d="M9.5 6.5V4.8a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5v1.7" />
      <path d="M6.5 6.5 7.4 20a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-13.5" />
    </Icono>
  )
}

export function IconoLapiz(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m14.5 6 3.5 3.5" />
    </Icono>
  )
}

export function IconoUbicacion(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12 21.5s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10.3" r="2.6" />
    </Icono>
  )
}

export function IconoReloj(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.3l3.3 2" />
    </Icono>
  )
}

/** Un edificio: la modalidad de una vacante (presencial, híbrida, remota), al lado de su nombre. */
export function IconoEdificio(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M4.5 21V4.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1V21" />
      <path d="M14.5 9.5h4a1 1 0 0 1 1 1V21" />
      <path d="M3 21h18" />
      <path d="M8 7.5h3M8 11h3M8 14.5h3" />
    </Icono>
  )
}

/** Un billete: el sueldo, al lado del monto o de «Sueldo sin publicar». */
export function IconoBillete(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="2.5" y="6" width="19" height="12" rx="1.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 9.5v5M18 9.5v5" />
    </Icono>
  )
}

/** Una equis: quitar o borrar. Siempre en un botón con nombre propio («Quitar filtro Lima»). */
export function IconoCruz(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </Icono>
  )
}

export function IconoFlechaDerecha(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </Icono>
  )
}

export function IconoPausa(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M9 6v12M15 6v12" strokeWidth="3" />
    </Icono>
  )
}

/** Una lupa: el campo de búsqueda. Siempre dentro de un campo con su etiqueta. */
export function IconoLupa(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.4-4.4" />
    </Icono>
  )
}

/** Dos reguladores: «Filtros». Siempre al lado de esa palabra. */
export function IconoFiltros(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
      <circle cx="15" cy="8" r="2" />
      <circle cx="9" cy="16" r="2" />
    </Icono>
  )
}

/** El pico hacia la derecha: «esto sigue ahí al lado». En la fila elegida de `/vacantes`, apunta al panel. */
export function IconoSiguiente(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="m9.5 6 6 6-6 6" />
    </Icono>
  )
}

/** El pico hacia la izquierda: «la anterior». Siempre con su nombre accesible. */
export function IconoAnterior(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="m14.5 6-6 6 6 6" />
    </Icono>
  )
}

/** Dos hojas superpuestas: «Usar en otra vacante», una copia. */
export function IconoCopiar(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </Icono>
  )
}

/** Una caja con la flecha saliendo: «Abrir en la vacante», que lleva a otra pantalla. */
export function IconoAbrirFuera(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M14 4.5h5.5V10M19.5 4.5 11 13" />
      <path d="M17 13.5v4a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4" />
    </Icono>
  )
}

/** El pico que se abre hacia abajo: un grupo desplegado. Girado, uno plegado. */
export function IconoDesplegar(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="m6 9.5 6 6 6-6" />
    </Icono>
  )
}

export function IconoMas(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </Icono>
  )
}

/** Subir un puesto: mover arriba un criterio o una pregunta. */
export function IconoArriba(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12 18.5v-13M6.5 11 12 5.5l5.5 5.5" />
    </Icono>
  )
}

/** Bajar un puesto. */
export function IconoAbajo(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12 5.5v13M6.5 13l5.5 5.5 5.5-5.5" />
    </Icono>
  )
}

export function IconoVisto(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="m5 12.8 4.5 4.5L19 7.5" />
    </Icono>
  )
}

export function IconoCamara(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M3 8.5h3.2l1.4-2.3a1.5 1.5 0 0 1 1.3-.7h6.2a1.5 1.5 0 0 1 1.3.7l1.4 2.3H21a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13.8" r="3.4" />
    </Icono>
  )
}

/*
 * La estrella de las reseñas de empresas, en sus tres versiones (V63).
 *
 * Una estrella de cinco puntas dibujada sobre la misma rejilla que el resto, y
 * simetrica respecto a x = 12: por eso la media es exactamente su mitad
 * izquierda rellena, sin recortes ni `clipPath` —un `id` repetido en cada una
 * de las cincuenta estrellas de la ventana «Ver todas» no seria un documento
 * valido—.
 *
 * ⚠️ **Pintan en `currentColor`, como todos**: quien las usa decide el color, y
 * no puede ser el indigo de accion. Una estrella no se pulsa ni dice «te toca».
 */
const ESTRELLA =
  'M12 3.3 14.35 9.56 21.04 9.86 15.8 14.04 17.58 20.49 12 16.8 6.42 20.49 8.2 14.04 2.96 9.86 9.65 9.56Z'
const MITAD_IZQUIERDA = 'M12 3.3 9.65 9.56 2.96 9.86 8.2 14.04 6.42 20.49 12 16.8Z'

export function IconoEstrella(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d={ESTRELLA} fill="currentColor" />
    </Icono>
  )
}

export function IconoEstrellaMedia(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d={MITAD_IZQUIERDA} fill="currentColor" stroke="none" />
      <path d={ESTRELLA} />
    </Icono>
  )
}

export function IconoEstrellaVacia(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d={ESTRELLA} />
    </Icono>
  )
}

/** El tipo de enlace decide el icono; lo que no se reconoce cae en la cadena. */
export function IconoDeEnlace({ tipo, ...props }: PropsIcono & { tipo: string }) {
  if (tipo === 'LINKEDIN') {
    return (
      <Icono {...props}>
        <rect x="3" y="3" width="18" height="18" rx="2.5" />
        <path d="M7.5 10.5V17M7.5 7.4v.1" />
        <path d="M11.5 17v-4a2.5 2.5 0 0 1 5 0v4" />
      </Icono>
    )
  }
  if (tipo === 'GITHUB') {
    return (
      <Icono {...props}>
        <path d="M9 20c-4.5 1.4-4.5-2.3-6.3-2.8M15 21.5v-3.4c0-1 .1-1.4-.5-2 2.5-.3 4.8-1.2 4.8-5.3a4.1 4.1 0 0 0-1.1-2.8 3.8 3.8 0 0 0-.1-2.9s-.9-.3-3 1.1a10.4 10.4 0 0 0-5.4 0C7.6 4.8 6.7 5.1 6.7 5.1a3.8 3.8 0 0 0-.1 2.9 4.1 4.1 0 0 0-1.1 2.9c0 4 2.3 4.9 4.8 5.2-.6.6-.6 1.2-.5 2v3.4" />
      </Icono>
    )
  }
  return <IconoEnlace {...props} />
}

// ---------- El menú lateral del panel (V64) ----------

/** Dos personas: los colaboradores de la empresa. */
export function IconoPersonas(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c.6-3.3 3.1-5.3 6-5.3s5.4 2 6 5.3" />
      <path d="M15.5 5.2a3 3 0 0 1 0 5.8" />
      <path d="M17.5 14.6c1.8.6 3.1 2.3 3.5 4.9" />
    </Icono>
  )
}

/** Tres reguladores: la configuración. */
export function IconoAjustes(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17" r="2" />
    </Icono>
  )
}

/** Tres rayas: abre el menú en una pantalla estrecha. */
export function IconoMenu(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M4 6.5h16M4 12h16M4 17.5h16" />
    </Icono>
  )
}

/** Dos picos hacia la izquierda: plegar. Girado, desplegar. */
export function IconoPlegar(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="m11.5 6.5-5.5 5.5 5.5 5.5M18 6.5 12.5 12l5.5 5.5" />
    </Icono>
  )
}

/**
 * WhatsApp (V73): el globo de conversación con el auricular dentro.
 *
 * Solo va en el botón «Escribir por WhatsApp», delante de la palabra y en su mismo
 * color de tinta. Dibujado en la rejilla de la casa y no el logotipo de relleno: el
 * verde del botón ya dice «WhatsApp», y el icono acompaña sin ser una mancha.
 */
export function IconoWhatsapp(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M3.6 20.4 4.9 16.5A8.6 8.6 0 1 1 7.9 19.3Z" />
      <path d="M9.1 8.3c.3-.6.9-.6 1.2 0l.6 1.3c.1.3.1.6-.2.8l-.5.5c.5 1.1 1.4 2 2.5 2.5l.5-.5c.2-.3.5-.3.8-.2l1.3.6c.6.3.6.9 0 1.2-.9.6-2 .7-3 .2a8 8 0 0 1-3.4-3.4c-.5-1-.4-2.1.2-3Z" />
    </Icono>
  )
}

/**
 * Una tuerca: «Ajustes de avisos», en la cabecera de la campana (25/11/2026). Siempre con su
 * nombre accesible; el trazo es el de `settings` de lucide.
 */
export function IconoTuerca(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </Icono>
  )
}

/** Un sobre: el canal del correo, en los ajustes de avisos. */
export function IconoSobre(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </Icono>
  )
}

/** Una pantalla: el canal «En el portal», en los ajustes de avisos. */
export function IconoPantalla(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M8 21h8M12 18v3" />
    </Icono>
  )
}

/** Un auricular: el celular del candidato, que se pulsa para llamar (visor de informes). */
export function IconoTelefono(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M5.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 7.2 7.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3.5 5.5a2 2 0 0 1 2-2Z" />
    </Icono>
  )
}

/** Un candado: lo que solo ve el equipo («Qué buscar en el CV», V80). */
export function IconoCandado(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Icono>
  )
}

/** Un guion: lo que se menciona sin detalle («Qué buscar en el CV», V80). */
export function IconoMenos(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M7 12h10" />
    </Icono>
  )
}

// ---------- La presentación de la empresa (V85) ----------

/** Un globo: la página web de la empresa. */
export function IconoMundo(props: PropsIcono) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </Icono>
  )
}

export function IconoFacebook(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.6 1.6-1.6h1.6V4.3a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.2H8.6v3h2.7V21" />
    </Icono>
  )
}

export function IconoInstagram(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.2 6.8v.1" />
    </Icono>
  )
}

export function IconoTiktok(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8" />
      <path d="M14 3.5a4.6 4.6 0 0 0 4.6 4.6" />
    </Icono>
  )
}

export function IconoYoutube(props: PropsIcono) {
  return (
    <Icono {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" />
      <path d="M10 9.3v5.4l4.6-2.7L10 9.3Z" />
    </Icono>
  )
}

/** El triángulo de reproducir, relleno: el botón del recuadro del video. */
export function IconoReproducir(props: PropsIcono) {
  return (
    <Icono {...props}>
      <path d="M8.5 5.5v13l10-6.5-10-6.5Z" fill="currentColor" />
    </Icono>
  )
}

/** El icono de una red de la empresa, por su código; la web, el globo. */
export function IconoDeRed({ red, ...props }: PropsIcono & { red: string }) {
  switch (red) {
    case 'FACEBOOK':
      return <IconoFacebook {...props} />
    case 'INSTAGRAM':
      return <IconoInstagram {...props} />
    case 'LINKEDIN':
      return <IconoDeEnlace tipo="LINKEDIN" {...props} />
    case 'TIKTOK':
      return <IconoTiktok {...props} />
    case 'YOUTUBE':
      return <IconoYoutube {...props} />
    default:
      return <IconoMundo {...props} />
  }
}
