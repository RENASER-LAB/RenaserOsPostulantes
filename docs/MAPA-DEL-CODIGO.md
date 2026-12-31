# El mapa del código

El [inventario del portal](03-ESTADO-DEL-REDISENO.md) relaciona pantallas y
escenas. [DESIGN.md](../DESIGN.md) recoge los componentes de Despegue y las
diferencias con el panel privado Northstar.

## Lo que sigue vigente de las decisiones del 23/08/2026

| Pantalla | Cómo queda |
|---|---|
| Mis procesos | Cada postulación con su camino dibujado —desde el 25/11/2026, las etapas de su vacante, en su orden— y un punto donde estás. La acción vive dentro de la etapa |
| Evaluación | Una pregunta por pantalla, con **mapa lateral** de todas y su estado. Resuelve el problema conocido: saltarse una y no poder volver sin pulsar cuarenta veces. Desde el 09/10/2026 la prueba del editor va igual, con el mismo marco (`src/paginas/unaPorPantalla/`) |
| Cuando no hay nada que hacer | Se dice claro que no hay nada pendiente y se ofrece algo útil mientras tanto. El historial y el resultado siguen disponibles |

**Solo tema claro.** Es petición del cliente: no hay bloque `html[data-theme="dark"]` ni
proveedor de tema.

El [maquetado](../maquetado/LEEME.md) conserva las primeras 17 pantallas.
El [contrato por pantalla](02-QUE-VE-EL-CANDIDATO.md) describe la interfaz actual.

## Dónde está el código

| Pieza | Qué es |
|---|---|
| `src/estilos/mundo.css` | Fuentes, variables base y estilos de Northstar. Define `--azul-despegue` para la marca y el portal. |
| `src/estilos/postulante.css` | Variables, tipografía, foco y contenido de Despegue. Se importa desde el armazón del portal. |
| `src/paginas/vacantes/Horizonte.tsx` | Banda de acceso, paso o resultado. `Escenas` elige la ilustración y `Celebraciones` dibuja la recepción de la postulación o la contratación. |
| `src/paginas/unaPorPantalla/useInicioDeEtapa.ts` | Sitúa al postulante al inicio del contenido cuando empieza una etapa. |
| `src/estilos/tailwind.css` y `src/ui/shadcn/` | **La prueba piloto de shadcn/ui: en `/vacantes` (01/10/2026) y en el informe general del panel (31/12/2026)**, que trajo la ventana (`dialog`) y el menú (`dropdown-menu`). Tailwind v4 **sin preflight** y con las utilidades en `!important`, para no tocar las otras pantallas; su tema son los tokens de `mundo.css`. Los componentes de shadcn viven en `src/ui/shadcn/` (se añaden con `npx shadcn add`, y la CLI mete por error un paquete `cn`: quitarlo). Sin lucide: la casilla y el radio usan los iconos de la casa |
| `src/estilos/piezas.module.css` | Botones y estados compartidos. Las variantes del portal alcanzan las ventanas montadas en `body`. |
| `src/estilos/pagina.module.css` | **El esqueleto de una pantalla**: el carril, el encabezado, el reparto en columnas, el bloque y el hueco declarado |
| `src/app/Armazon.tsx` | Marca el portal con `data-despegue`, gestiona la cabecera de 69 px, la posición al navegar y los pies completo y compacto. |
| `src/paginas/vacantes/` | Inicio (`Despegue`, `Buscador`, `Vuelo`, `Paisaje`, `Tarjeta`, `Recorrido`), buscador de vacantes (`BuscarVacantes`, `FilaDeVacante`, `PanelDeVacante`) y ficha pública (`Vacante`). El listado y la ficha comparten la banda de `Horizonte`, los dibujos de `Escenas` y `Fondos` y los bloques de `ContenidoDelPuesto`. `presentacionDeLaVacante.ts` distribuye los videos y el perfil de la empresa. `Insignia` muestra el logo o las iniciales en las tres pantallas. |
| `src/paginas/empresas/` | Perfil público con portada propia o paisaje, misión y visión, video, brochure y vacantes abiertas de la empresa. |
| `src/ui/presentacion/` | Lo que comparten la vacante, el perfil público y la vista previa del panel (16/11/2026): `RecuadroDeVideo`, el video que no carga nada hasta que se pulsa (sus permisos, en [REGLAS-DEL-CODIGO.md](REGLAS-DEL-CODIGO.md)), y `EnlacesDeLaEmpresa`, la web y las redes |
| `src/dominio/presentacionEmpresa.ts` | La regla de los enlaces del perfil de la empresa y del video del puesto —qué web, qué red y qué video valen, con sus mensajes— y `enlaceSeguro`, que vuelve a mirarlos al pintar. Es la misma regla que el backend, sin contrato que las amarre |
| `src/panel/empresa/` | El módulo «Perfil de la empresa» del panel (16/11/2026): `PerfilDeLaEmpresa` con sus pestañas «Perfil» y «Brochure» y su vista previa, `formulario.ts` (cómo se comprueba antes de enviar y qué se manda, con las claves de error del backend) e `imagenes.ts` (revisar y recortar el logo y la portada). Desde el 18/11/2026 (`V86`), el brochure: `PestanaBrochure` (elegir y guardar al momento la plantilla y el color, y descargar), `brochure.ts` (el catálogo de plantillas y colores, el mismo que el backend sin contrato que los amarre, y cómo se abre el PDF) y `MiniaturaDelBrochure` (el dibujo de la primera hoja). La API, en `src/panel/api/presentacion.ts`. Ver [PANEL.md](PANEL.md) |
| `src/panel/vacantes/informe-general/` | El informe general de una vacante (31/12/2026): `PaginaDelInformeGeneral` (la página, qué se pide y cada cuánto se pregunta), `BotonInformeGeneral` (la entrada, en el ranking y en el visor de informes), `ParaDecidir`, `Comparar` (las tablas), `LoEscrito` (los textos de la IA y las respuestas), `Escribiendo` y `CambiarPersonas` (la ventana). La API, en `src/panel/api/informeGeneral.ts`. Ver [PANEL.md](PANEL.md) |
| `src/paginas/cuenta/` | Entrar, crear cuenta, canjear el enlace del correo y recuperar la contraseña. `Cuenta.module.css` organiza el registro. |
| `src/ui/acceso/` | Formulario de ingreso y estilos de las tarjetas de acceso del postulante y de empresas. |
| `src/paginas/postular/` | Postular. `Avance` permite recorrer los apartados obligatorios según la vacante. **Aquí vive el único descarte automático del sistema** |
| `src/paginas/procesos/` | `Procesos` y `Proceso` para lista y detalle. `Seguimiento` interpreta las etapas. `Momentos` resuelve confirmación, contratación y alternativas tras un resultado sin selección. |
| `src/ui/notificaciones/` | `Guia` y `Ajustes`, anclados a `Campana`. `guiaPedida` coordina la primera visita y la repetición voluntaria. |
| `src/paginas/perfil/` | «Mi perfil», con sus secciones. `MiCelular` (13/10/2026) es el bloque «Tu cuenta» con el celular, encima del pie; su ancla `#celular` llega con el campo abierto |
| `src/paginas/evaluacion/` | La evaluación y los ocho formatos del banco v3, y `useColaDeRespuestas`, la cola de guardado que comparte con la prueba del editor |
| `src/paginas/unaPorPantalla/` | **El marco de una pregunta por pantalla** (09/10/2026), el mismo para la evaluación y la prueba del editor. `useRecorrido` lleva el paso, los saltos con «Volver a la N», la posición en `sessionStorage` y `useUnaSolaPulsacion`; `Marco` pinta la barra fija, el mapa con su leyenda (y su hoja en el teléfono), la tarjeta de la pregunta y el aviso de lo que falta para entregar. **Nada se mueve dentro** (la regla del reloj), y el mapa se aparta a propósito de la regla de la voz única |
| `src/paginas/prueba/` | La prueba del puesto, en sus dos formas. `Prueba.tsx` decide y pinta la de plantilla en curso; `PruebaDelEditor.tsx`, la del editor en curso, sobre el marco; `FichaPrevia.tsx` es la pantalla previa de las dos, con sus textos en `loQueDiceLaPrevia.ts`; `ElCaso.tsx`, el lateral del caso y su vista de lectura; `Entregable.tsx`, subir un archivo o un enlace |
| `src/paginas/simulacion/` | Elegir fecha, y la sesión ya reservada con su agenda |
| `src/paginas/validacion/` | El periodo trabajando. Ver más abajo por qué no se enlaza |
| `src/paginas/decision/` | El caso en duda (antes «ámbar»). El formulario va entero y **apagado** |
| `src/paginas/privacidad/` | La política pública y las tres acciones sobre los datos |
| `src/panel/entrar/` | Las tres puertas del panel —entrar, pedir el enlace y elegir contraseña—, **dentro del armazón del portal** y con su aspecto. El resto de `/admin` va con su propia disposición |
| `src/ui/recuperacion/` | La contraseña olvidada —pedir el enlace y elegir la nueva—, **la misma pieza en el portal y en el panel**. Se pinta para ir dentro de una tarjeta, que pone cada pantalla |
| `src/ui/Marca.tsx` y `logotipo.png` | Solo `Marca` importa el PNG. La pestaña usa `public/favicon.svg`. Los iconos y el arranque de Android se regeneran con `python3 herramientas/derivados-del-logotipo.py`. Ver DESIGN.md › El logotipo |
| `src/ui/Estados.module.css` | Carga, error, acceso necesario y vacío. Los fallos de render tienen su propia salida en `src/app/Salvavidas.tsx`. |
| `src/ui/movimiento.tsx` | Las piezas de movimiento, documentadas en DESIGN.md |
| `src/ui/Modal.tsx` | El aviso compartido: entregas y confirmaciones. Con `aPruebaDeDobleClic` (10/10/2026) ignora el puntero que sigue a la pulsación que lo abrió; ver [REGLAS-DEL-CODIGO.md](REGLAS-DEL-CODIGO.md). Con `enElCuerpo` (18/11/2026) se pinta en un portal al final de `<body>`: para el que se abre desde la ficha de una fila del ranking, cuya envoltura le hace de techo y deja la barra del panel encima. Hoy solo lo usa «Darle más tiempo» |
| `src/ui/TextoPlano.tsx` | Texto libre con sus párrafos y sus direcciones convertidas en enlaces. `enlacesTabulables={false}` saca los enlaces del Tab (el extracto recortado del caso) y `listas` (09/10/2026, en el caso, los materiales y las herramientas de la prueba) pinta como `ul` las líneas que empiezan por «- », «• » o «* », y como `ol` las que empiezan por «1. », «2. »… |
| `src/ui/campos/` | Campo, Seleccion, AreaTexto y Consentimiento: etiqueta y error atados al campo. La marca de obligatorio está en [REGLAS-DEL-CODIGO.md](REGLAS-DEL-CODIGO.md). `Campo` admite **`prefijo`** (13/10/2026): un texto que no se escribe, como el «+51» del celular, dibujado dentro de la caja a la izquierda y en el gris de la ayuda; el lector de pantalla lo oye como parte de la descripción del campo («Con el prefijo +51 delante.»). **`prefijo=""` no es lo mismo que no darlo**: esconde el prefijo sin volver a montar el `<input>`, y es lo que usa el celular mientras el número empieza por «+»; quitarlo con `undefined` haría perder el foco y el cursor. `CampoCelular` y `mascaraCelular` (12/11/2026) son el campo del celular con su máscara: ver [REGLAS-DEL-CODIGO.md](REGLAS-DEL-CODIGO.md). `enfocarSinTapar` lleva el foco a un campo con error sin dejarlo bajo la cabecera: ver «Dependencias» |
| `public/tipografia/` | Onest y Syne (todo el sitio); Geist, Figtree y Mulish, de mundos anteriores, por si se vuelve |

`src/dominio/estados.ts` lleva las funciones que usa el recorrido. **Desde el 25/11/2026 (V95)
`ETAPAS` es el registro de las etapas que el portal sabe pintar, no el orden**: el orden es el de
`etapas` de cada postulación, y sin ellas —un backend anterior— el del registro.

| Función | Para qué |
|---|---|
| `etapasDelRecorrido()` | Las etapas del recorrido de la postulación, en su orden, como claves del portal. Un código que el portal no conoce no se pinta |
| `recorridoDe(estado, etapas, corte)` | En qué punto está cada etapa del recorrido de su vacante: cumplida, en curso o pendiente, por la posición en ese recorrido |
| `numeroDeEtapa()` y `rotuloDeEtapa()` | El «Etapa N / …» de las pantallas de etapa, con la posición en el recorrido; sin recorrido todavía, el rótulo va sin número |
| `entradillaDelRecorrido()` | El texto bajo «Tu recorrido»: «Las tres etapas del proceso…», o «La etapa del proceso…» con una sola |
| `fechasDelRecorrido()` | Cuándo se alcanzó cada etapa, leído del historial |
| `etapaDeCorteDe()` | Dónde se detuvo una postulación terminada. Los tres estados finales no lo dicen; el historial sí |
| `comoOcurrio()` | El nombre de un cambio **en pasado**. Los títulos de `MOMENTOS` están en presente y en un registro de hace tres semanas suenan a que sigue pendiente |

⚠️ **La lista de postulaciones no trae historial y el detalle sí.** De ahí sale que «Mis
procesos» pinte el recorrido sin fechas y el detalle con ellas, y que una postulación
terminada solo pueda enseñar dónde se detuvo en el detalle. No es un descuido: inventar una
fecha sería peor que no ponerla.

### Cómo se resolvió el descarte automático

Los requisitos indispensables **no son casillas, son preguntas de sí o no**. Una casilla se
marca sin leer; una pregunta hay que contestarla, y no se puede enviar dejando alguna en
blanco.

Responder «no» **no bloquea el envío**: lo explica. Impedirlo sería decidir por el candidato.
La pantalla nombra los requisitos que dijo no cumplir, dice que la postulación se cerrará de
inmediato y que no podrá volver a postular, y le deja elegir. La opción por defecto del aviso
es volver y revisar.

### La evaluación: los tests son la especificación

`Evaluacion.test.tsx` y `Formatos.test.tsx` prueban exactamente los fallos que ya costaron
respuestas perdidas: que lo escrito se mande al cambiar de pregunta, que lo rechazado no se dé
por guardado, que el aviso sobreviva al cambio de pregunta, que no se pueda entregar con algo
pendiente, y las ocho formas de responder. Si uno se pone rojo, la pregunta no es cómo callarlo.

Tres avisos por si se retoca:

- **No partir textos con elementos dentro.** Poner `<b>` alrededor de los números de «Pregunta 2
  de 4» rompió cuatro tests, y por la misma razón que rompe a un lector de pantalla: la frase
  deja de leerse de una pieza.
- **El SEC se ordena solo con flechas, no arrastrando.** Arrastrar va mal en un teléfono, y
  desde el teléfono responde casi todo el mundo. `Formatos.module.css` conserva `.asa` de ese
  intento: es CSS muerto.
- **`.letra` también es CSS muerto, y a propósito.** Separar la letra de una opción en su
  propio `<span>` deja el nombre accesible como «a.Aviso antes de mover nada», sin espacio.

### Dos pantallas completas y no conectadas

Ninguna finge tener datos que no tiene.

**Decisión en duda** (`/procesos/:uuid/decision`, antes «decisión ámbar»). El formulario está entero y
**deshabilitado**, con un `fieldset disabled`, y se dice por qué antes de que nadie escriba. La
acción que sí funciona —escribirle al equipo— es la que lleva el azul. Los endpoints que
hacen falta están en la cabecera de `Decision.tsx`.

**Validación** (`/procesos/:uuid/validacion`). La ruta existe pero **no se enlaza desde ningún
sitio**: `VALIDACION_TURNO_CANDIDATO` sigue llevando al detalle del proceso. El maquetado tiene
«Día 6 de 15» y un responsable, y el backend no expone nada de eso; enseñarlo inventado a quien
está trabajando esos días es peor que no enseñarlo. **Conectarla es una línea en
`dominio/estados.ts`** cuando el backend abra su ruta.

---

## `impeccable` en este proyecto

La skill de diseño lee cuatro cosas de aquí, y las cuatro tienen que decir la verdad:

| Archivo | Qué lleva |
|---|---|
| [PRODUCT.md](../PRODUCT.md) | Quién usa el portal y para qué. No es visual |
| [DESIGN.md](../DESIGN.md) | El sistema visual, con su cabecera de tokens |
| `.impeccable/design.json` | Lo que el formato de DESIGN.md no admite: rampas tonales, sombras, movimiento, cortes y ejemplos en HTML y CSS que su panel puede pintar |
| `.impeccable/config.json` | La configuración del detector (sin excepciones desde el 14/11/2026) |

El documento y el catálogo se mantienen juntos. La cabecera YAML de
`DESIGN.md` define los valores y referencias. El JSON contiene los ejemplos,
las escalas tonales y las reglas de movimiento. Contrasta los estilos del
portal con `postulante.css` y los del panel con `mundo.css`. La plataforma
en `PRODUCT.md` sigue siendo `adaptive` por la aplicación Android.

Lo que se corrió sobre el portal y cuándo:

| Comando | Cuándo |
|---|---|
| `extract`, `document`, `audit` (17/20), `critique` (27/40), `polish` | 24/08, sobre el mundo de entonces. El registro, en la [bitácora de agosto](BITACORA-2026-08.md) |
| `document` | 25/09, al pasar a «El cielo despejado» |
| (a mano, sin el comando) | 13/11, al pasar a «Northstar» |
| `document` (siguiendo su guía a mano; la skill no cargaba en la sesión) | 14/11, al pasar el panel a Northstar: DESIGN.md refrescado, `design.json` con las reglas y los do/don't de DESIGN.md, el menú y las pestañas del panel, y el foco nuevo de los campos |
| Revisión manual de Despegue | 22/12, paleta, rutas, buscador, estados, guía de avisos y ejemplos del catálogo. |

---

## Dependencias

El portal usa módulos CSS, `motion` para transiciones y `zod` para validar.
El vuelo se implementa con SVG y animaciones CSS. En `/vacantes` y en el informe
general del panel se combinan los módulos con shadcn/ui, Tailwind v4 y Radix UI. Los controles del examen
mantienen el foco y el tiempo visibles durante la tarea.

⚠️ **`react-hook-form` y `@hookform/resolvers` están instalados y NO los usa nadie.** Los
formularios son `useState` + `zod.safeParse` a mano, y el bloque que se copia está en
`Registro.tsx`: `safeParse` → primer error por campo (`nuevos[campo] ??= mensaje`) →
`requestAnimationFrame` que enfoca el primer `[aria-invalid="true"]`. Ese
`requestAnimationFrame` no sobra: sin él el atributo todavía no está en el DOM cuando se busca.
**El foco se lleva con `enfocarPrimerCampoConError()` o `enfocarSinTapar(campo)`
(`src/ui/campos/enfocarSinTapar.ts`), nunca con `.focus()` a secas**: el salto del navegador
dejaba el campo y su etiqueta debajo de la cabecera fija. El ayudante mide lo que lleva
`data-pegada-arriba` (la cabecera del portal y la barra del panel) y `data-pegada-abajo` (acciones fijas del editor). Deja la etiqueta, el dato
y el error a la vista. Un campo sin etiqueta propia marca su bloque con `data-bloque-del-campo`.

**`@dnd-kit` está instalado y no se usa**: el `SEC` se resolvió con flechas. **Radix entró con
shadcn y solo lo usan `/vacantes` y el informe general del panel**: fuera de ahí, el aviso de postular usa `dialog` nativo, el
recorrido plegable `details`, y apagar el formulario de la decisión es un `fieldset disabled`.
Antes de traer una librería, mira si el HTML ya lo resuelve.

Nada de librería de fechas —`reloj.ts` es crítico— ni de gestor de estado —TanStack Query ya
cubre lo que hay—.

⚠️ **Instálalas dentro del worktree.** `node_modules` no se comparte entre worktrees.
