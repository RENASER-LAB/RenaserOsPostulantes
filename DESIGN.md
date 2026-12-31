---
name: EX · Enfoque y panel del equipo
description: Enfoque es el diseño definitivo de Despegue para buscar trabajo, postular y seguir cada proceso. El panel privado conserva Northstar.
colors:
  cielo: "#ffffff"
  cielo-hundido: "#f6f8fc"
  nube: "#ffffff"
  nube-hundida: "#f3f6fc"
  nube-honda: "#e6ebf6"
  tinta: "#111312"
  tinta2: "#414f68"
  tinta3: "#56647b"
  tinta-invertida: "#ffffff"
  regla: "#dce3ef"
  regla2: "#cad4e6"
  borde-control: "#c7d2e4"
  activo: "#05187f"
  azul-despegue: "#05187f"
  activo-pulsado: "#03125f"
  activo-regla: "#05187f"
  activo-bruma: "#eef3fc"
  accion-fuerte: "#111312"
  accion-fuerte-pulsado: "#2b2f2d"
  noche: "#111312"
  noche-tarjeta: "#141416"
  noche-tinta: "#f0f0f2"
  frente-del-campo: "#527ada"
  bien: "#0b7a63"
  bien-bruma: "#e6f5f0"
  duda: "#05187f"
  duda-bruma: "#eff4ff"
  duda-tinta: "#182d68"
  duda-tinta2: "#3b4f8f"
  duda-punto: "#527ada"
  mal: "#c22a3f"
  mal-pulsado: "#9e2134"
  mal-bruma: "#fdedf0"
  mal-regla: "#f3c3cc"
  activo-panel: "#1e3a8a"
  papel-panel: "#fcfcfa"
  bruma-panel: "#e9edff"
  whatsapp: "#25d366"
typography:
  display:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "min(clamp(50px, 6.2vw, 80px), clamp(46px, 8.8svh, 80px))"
    fontWeight: 540
    lineHeight: 1.04
    letterSpacing: "-0.052em"
  pagina:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "clamp(28px, 3.3vw, 42px)"
    fontWeight: 540
    lineHeight: 1.12
    letterSpacing: "-0.045em"
  encabezado:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "clamp(32px, 3.85vw, 50px)"
    fontWeight: 535
    lineHeight: 1.05
    letterSpacing: "-0.046em"
  title:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  entradilla:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  lead:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "clamp(16px, 1.5vw, 19px)"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  boton:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 545
    lineHeight: 1.32
    letterSpacing: "-0.012em"
  navegacion:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 520
    lineHeight: 1.5
    letterSpacing: "-0.015em"
  ui:
    fontFamily: "Syne, Onest, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  pie:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 550
    lineHeight: 1.4
    letterSpacing: "-0.01em"
rounded:
  celda: "0px"
  marca: "4px"
  menor: "10px"
  control: "10px"
  etiqueta: "7px"
  superficie: "18px"
  tarjeta-oscura: "16px"
  ventana: "18px"
  barra: "20px"
  boton: "12px"
  panel: "4px"
spacing:
  e1: "4px"
  e2: "8px"
  e3: "12px"
  e4: "16px"
  e5: "24px"
  e6: "32px"
  e7: "48px"
  e8: "72px"
components:
  button-accion:
    backgroundColor: "{colors.activo}"
    textColor: "{colors.tinta-invertida}"
    rounded: "{rounded.boton}"
    padding: "12px 20px"
    height: "44px"
    typography: "{typography.boton}"
  button-accion-hover:
    backgroundColor: "{colors.activo-pulsado}"
    textColor: "{colors.tinta-invertida}"
  button-accion-disabled:
    backgroundColor: "{colors.nube-honda}"
    textColor: "{colors.tinta3}"
  button-secundario:
    backgroundColor: "{colors.cielo}"
    textColor: "{colors.activo}"
    rounded: "{rounded.boton}"
    padding: "12px 20px"
    height: "44px"
    typography: "{typography.boton}"
  button-cabecera:
    backgroundColor: "{colors.activo}"
    textColor: "{colors.tinta-invertida}"
    rounded: "{rounded.boton}"
    padding: "0 22px"
    height: "44px"
    typography: "{typography.navegacion}"
  button-peligroso:
    backgroundColor: "{colors.mal}"
    textColor: "{colors.tinta-invertida}"
    rounded: "{rounded.boton}"
    padding: "0 32px"
    height: "48px"
  input:
    backgroundColor: "{colors.nube}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "46px"
    typography: "{typography.body}"
  celda:
    backgroundColor: "{colors.cielo}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.superficie}"
    padding: "18px 16px"
  superficie:
    backgroundColor: "{colors.nube}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.superficie}"
    padding: "24px"
  panel-te-toca:
    backgroundColor: "{colors.nube}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.superficie}"
    padding: "24px"
  panel-espera:
    backgroundColor: "{colors.cielo-hundido}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.superficie}"
    padding: "24px"
  pie-oscuro:
    backgroundColor: "{colors.noche}"
    textColor: "{colors.noche-tinta}"
    rounded: "{rounded.tarjeta-oscura}"
    padding: "0 18px 18px"
  nav-enlace:
    textColor: "{colors.tinta}"
    rounded: "{rounded.boton}"
    padding: "0 clamp(10px, 1.4vw, 20px)"
    height: "44px"
    typography: "{typography.navegacion}"
  nav-enlace-activo:
    backgroundColor: "#edf2fc"
    textColor: "{colors.activo}"
  nav-panel-activo:
    backgroundColor: "{colors.bruma-panel}"
    textColor: "{colors.activo-panel}"
    rounded: "{rounded.panel}"
    padding: "0 12px"
    height: "44px"
  pestana:
    backgroundColor: "{colors.papel-panel}"
    textColor: "{colors.tinta2}"
    rounded: "{rounded.panel}"
    padding: "0 16px"
    height: "44px"
  pestana-activa:
    backgroundColor: "{colors.bruma-panel}"
    textColor: "{colors.activo-panel}"
  buscador:
    backgroundColor: "{colors.nube}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.barra}"
    padding: "8px"
  label:
    textColor: "{colors.activo}"
    typography: "{typography.label}"
---

# Design System · EX · Enfoque y panel del equipo

## Overview

**Enfoque** es el diseño definitivo de Despegue. El puesto, la empresa y la acción
que sigue tienen prioridad visual. El azul corporativo señala la selección y las
acciones principales. La ilustración acompaña al título y se detiene al buscar.
Las rutas del portal cargan este diseño también al abrir un enlace guardado.

El tema claro se aplica a las 21 rutas del postulante y a `/admin/entrar`,
`/admin/clave` y `/admin/restablecer`. El panel privado usa **Northstar**.
La invitación de equipo se monta aparte. La referencia de rutas está en
[App.tsx](src/app/App.tsx) y el [mapa de pantallas](docs/03-ESTADO-DEL-REDISENO.md).

La cabecera YAML recoge los valores de Enfoque y distingue los del panel con el
sufijo `-panel`. [Armazon](src/app/Armazon.tsx) importa
[postulante.css](src/estilos/postulante.css) y marca el portal con `data-despegue`.
`body:has([data-despegue])` permite que diálogos y avisos montados en `body` hereden
la misma paleta. Al pasar al panel privado, el marcador desaparece y vuelven los
valores base. Una pieza compartida debe probarse en ambos contextos.

La portada combina Onest, superficies blancas, una hormiga en un avión de papel
y un paisaje de montaña. La hormiga solo vuela en Inicio. En las demás páginas,
[Horizonte](src/paginas/vacantes/Horizonte.tsx) elige una [escena](src/paginas/vacantes/Escenas.tsx)
según la ruta. Todas reutilizan la silueta de [Hormiga](src/paginas/vacantes/Hormiga.tsx).
La portada propia del postulante o de la empresa tiene prioridad sobre el dibujo.
Con `variante="acceso"` sitúa el formulario sobre el paisaje y lo centra en móvil.
Con `variante="paso"` acompaña el título y el enlace para volver. Al empezar una
evaluación se retira el paisaje para dejar espacio al enunciado, el mapa y el tiempo.

Las variables generales viven en [mundo.css](src/estilos/mundo.css), las acciones
en [piezas.module.css](src/estilos/piezas.module.css) y las columnas y bloques en
[pagina.module.css](src/estilos/pagina.module.css). El [plan de QA](docs/QA-DESPEGUE.md)
incluye los recorridos para revisar cambios.

## Colors

### Primary

| Uso | Enfoque | Panel interno |
| --- | --- | --- |
| Acción y selección | `#05187F` | `#1E3A8A` |
| Acción al pasar el puntero | `#03125F` | `#172A66` |
| Fondo seleccionado | `#EEF3FC` | `#E9EDFF` |
| Fondo y texto | `#FFFFFF` y `#111312` | `#FCFCFA` y `#111312` |
| Texto secundario y auxiliar | `#414f68` y `#56647b` | `#4A5251` y `#687170` |
| Línea y borde secundario | `#DCE3EF` y `#CAD4E6` | `#E6E7E4` y `#D4D6D3` |

El contenido interior parte de un degradado de `#F3F6FC` a blanco. Los bloques
de tareas usan blanco y las zonas de apoyo, `#F6F8FC` o `#F3F6FC`. El negro
`#111312` del pie enmarca la marca blanca. Las montañas de Inicio usan `#ADBDDA`, `#7289B9`
y `#344E8B` sobre un cielo cálido. En las páginas interiores, el filtro de
saturación al 79 % se aplica al dibujo. Las fotos y los logotipos conservan sus colores.

### Estado

El verde `#0B7A63` indica que algo se completó. El rojo `#C22A3F` distingue
errores y acciones destructivas. El azul señala la tarea actual, el estado de
espera o el destino activo. Cada estado tiene además texto, icono o una marca
accesible. En la ficha del panel, el punto `#527ADA` de «Qué buscar en el CV»
significa «lo menciona, sin detalle». WhatsApp usa su propio verde de marca.

## Typography

La interfaz del portal usa **Onest** local de [public/tipografia](public/tipografia/).
Los botones se leen en caja normal. Syne se conserva en el panel.

| Elemento | Tamaño y peso | Particularidad |
| --- | --- | --- |
| Titular de Inicio | Hasta 80 px, 540 | Dos líneas, la segunda azul. Hasta 700 px usa `clamp(32px, 9.4vw, 46px)`. |
| Sección de Inicio | 32–50 px, 535 en escritorio | El ancho compacto admite saltos naturales. |
| Título interior | 28–42 px, 540 | Interlineado 1,12 y espaciado de −0,045 em. La ficha de vacante usa 26–38 px. |
| Lectura y campos | 16 px | Los campos usan peso 420 e interlineado 1,45. |
| Acción y enlace de barra | 15 px | Pesos 545 y 520 respectivamente. |
| Etiqueta de etapa | 14 px, 550 | `data-seccion` permite mostrar el rótulo sobre el título. |

## Layout

El buscador de Inicio llega a 864 px. El contenido de Inicio y el pie llegan a
1160 px, la cabecera a 1250 px y la búsqueda a 1320 px. La hoja compartida mide
hasta 1168 px. La prosa y los formularios compartidos llegan a 852 px.
Las secciones de Inicio dejan de 60 a 98 px entre sí. La lista de vacantes
recientes y los bloques de beneficios pasan a una columna hasta 767 px.

## Elevation & Depth

`--sombra-tarjeta` separa cada bloque del fondo. `--sombra-accion` da relieve al
botón principal y `--sombra-aviso` se reserva para elementos superpuestos.
Los campos de texto tienen borde `#C7D2E4`,
que al enfocar pasa a azul con halo de 3 px. Un error mantiene el borde rojo
y su explicación junto al dato.

## Shapes

Las tarjetas y los diálogos usan `--radio-paso` de 18 px. Los campos usan
`--radio-control` de 10 px y miden al menos 46 px de alto. Los botones usan
`--radio-accion` de 12 px y las etiquetas de modalidad, `--radio-etiqueta` de 7 px.
Las hojas móviles dejan recto el borde que toca la pantalla.

## Components

### Buttons (`piezas.module.css`)

Los botones tienen un alto mínimo de 44 px, texto Onest de 15 px y peso 545.
El primario combina blanco con azul y el secundario lleva fondo blanco y borde fino.
Las acciones destructivas se distinguen en rojo y WhatsApp conserva su identidad.
Las transiciones de color duran 150 ms. La respuesta al pulsar usa una escala de
0,97 y respeta la preferencia de movimiento reducido.

### Cards / Containers

Una tarea por sección. La lectura combina tarjetas blancas, borde fino y sombra azul suave.
Los errores permanecen junto al dato a corregir. Los estados de carga, error y vacío
usan el mismo ancho de lectura. El perfil de empresa conserva su logo, portada y propósito.

### Inputs / Fields (`ui/campos/Campo.module.css`)

Los campos de texto son blancos y usan 16 px. Cada dato tiene una etiqueta visible.
Al navegar con teclado, el borde y el halo señalan el foco. Los errores incluyen
un mensaje específico. El registro y la postulación llevan al primer campo con error.

### Navigation (`app/Armazon.tsx`)

La barra blanca de 69 px se muestra de inmediato y se mantiene arriba. La marca va
a la izquierda, los destinos en el centro y la cuenta a la derecha. El destino
activo usa peso 600 sobre `#EDF2FC`. Hasta 620 px el menú de dos trazos reúne los enlaces.
El menú y su fondo aparecen en 190 ms con movimiento habilitado.
La campana abre los avisos y la tuerca da paso a los ajustes. Hasta 30 rem los
avisos se presentan en una hoja inferior.

### El pie (`app/Armazon.tsx`)

Fondo negro `#111312`, marca blanca y tres grupos de enlaces. «Volver arriba»
conserva los filtros y el estado de edición de la URL. El acceso, el registro
y la recuperación de contraseña llevan una versión corta.

### Acceso y registro

Los dos portales comparten el [formulario de ingreso](src/ui/acceso/Ingreso.tsx).
La sesión y el destino de cada uno dependen de su ruta. La tarjeta se sitúa junto a la
ilustración en escritorio y debajo de ella hasta 780 px. La puerta recibe al postulante
y la oficina identifica el panel de empresas. El candado se abre al solicitar un enlace.
El estado se indica también por escrito, con el foco en el mensaje de confirmación.

En el registro, los datos, la contraseña y los permisos tienen su propia sección.
Los campos emparejados se apilan hasta 640 px. La coincidencia de las contraseñas
se indica solo al cumplir la longitud mínima. La opción de contacto futuro es independiente.

«¿Olvidaste tu contraseña?» lleva a la recuperación del portal correspondiente.
En Registro solo «política de privacidad» es enlace dentro de «Acepto la política
de privacidad». Se abre en otra pestaña y conserva el formulario. La etiqueta y
el enlace son elementos hermanos. `aria-labelledby` da nombre completo a la casilla.

### La portada (`paginas/vacantes/Vacantes.tsx`)

- **Buscador**. Las etiquetas permanecen visibles al escribir. La barra blanca tiene
  radio de 20 px, borde `#CFDAED` y 8 px de espacio interior. En escritorio los campos
  y el botón miden 56 px de alto. Hasta 700 px se apilan y el botón ocupa todo el ancho.
  El recuento se anuncia sin desplazar la barra. «Borrar búsqueda» conserva la ciudad
  y devuelve el foco al campo de texto. El formulario comparte la búsqueda de `/vacantes`.
- **Fondo**. `Paisaje` y `Vuelo` dibujan los Andes y la hormiga sobre un avión de papel
  con SVG. El avión despega una vez y sigue planeando en la fila inferior de la portada.
  La hormiga se mueve junto con el avión. La escena se pausa mientras el buscador
  tiene el foco, cuando la pestaña está oculta o cuando el paisaje sale de pantalla.
  La pausa manual se conserva al salir del buscador. Con movimiento reducido se ve
  una imagen estática.
- **Vacantes abiertas**. Se muestran las tres más recientes por fecha de
  publicación. El total de puestos y el de ciudades se calculan sobre la lista completa.
  Cada tarjeta muestra el logo, las iniciales o el icono de empresa, según los datos que
  haya. El paisaje decorativo de cada tarjeta tiene una proporción de 360 × 82 y un
  alto máximo de 96 px. El logo de 44 px se alinea con el nombre de la empresa.
- **Sigue de cerca tu postulación**. `Recorrido` presenta una postulación de ejemplo.
  Historial muestra los cambios con sus fechas y Pendientes muestra la tarea del mismo
  ejemplo. Ambas vistas ocupan el mismo espacio. La hormiga y el subrayado acompañan el
  cambio de vista, que es inmediato con teclado o movimiento reducido. El acceso a
  los datos del postulante se hace desde «Ver mis procesos».
- **Confianza y preguntas**. Una frase explica el objetivo de conectar personas y empresas
  que comparten una visión. Dos aviones de papel ilustran cómo el postulante también
  elige a qué equipo sumarse. Las otras dos piezas explican la revisión del currículum
  y la decisión humana. Las preguntas usan `details` nativos.
- **Cierre**. El paisaje reutiliza los dibujos SVG de la portada. Los dos enlaces llevan a
  las vacantes y a Mis procesos.

### La búsqueda y el detalle de vacantes

En la banda de `Horizonte` la hormiga observa con un telescopio al buscar y encuentra
señales de dirección en la ficha. El buscador tiene un solo anillo de foco. Los resultados se actualizan al escribir y los filtros conservan
la posición de la lista. La opción de orden se desliza al pulsar con el ratón y cambia
de inmediato con teclado o movimiento reducido.

Cada fila tiene un único enlace. Desde 1280 px, un borde azul identifica la selección y
el panel de la derecha ofrece «Ver ficha completa». En ventanas menores el enlace abre
la ficha directamente. El panel y la ficha comparten la descripción, los requisitos y
la presentación de la empresa. Los requisitos indispensables se destacan en azul claro.

Hasta 899 px la acción de postular se fija al borde inferior de la ficha. El pie
reserva espacio para la barra y el área segura del teléfono.

### Empresa y presentación

[PerfilDeEmpresa](src/paginas/empresas/PerfilDeEmpresa.tsx) prioriza la portada
de la empresa, con descripción accesible, y usa la escena `empresa` si falta.
El logo tiene una alternativa de iniciales. Los datos pasan al inicio en móvil.
Propósito, misión, visión, beneficios, redes, video y brochure dependen de la
información publicada. Misión y visión pueden mostrarse por separado.
«Ver vacantes» lleva a los puestos abiertos de esa empresa.

La ficha del puesto incluye «Sobre…» cuando hay información. El
[recuadro de video](src/ui/presentacion/RecuadroDeVideo.tsx) reserva la proporción
16∶9 y espera a que se pulse reproducir antes de montar el reproductor externo.
Es una pieza compartida con la vista previa de empresa del panel.

### Postular a una vacante

[Tu avance](src/paginas/postular/Avance.tsx) cuenta los apartados obligatorios del
formulario. Siempre muestra currículum y logro. La expectativa salarial y los requisitos
aparecen según la vacante. Cada botón lleva el foco al campo correspondiente.
El índice acompaña el desplazamiento en escritorio y se puede desplegar en móvil.

El nombre de la empresa enlaza su política para la vacante en otra pestaña.
El botón de envío identifica a la empresa si la vacante incluye su nombre.
Si una respuesta cierra la postulación, el formulario advierte de la consecuencia antes
del envío y permite revisarla. La bandera del buzón se levanta al completar el formulario
sin respuestas excluyentes. Tras enviar, «Mis procesos» confirma la recepción y ofrece
«Seguir mi postulación» cuando encuentra el código recibido en la lista.

### Mis procesos y el detalle de una postulación

La lista muestra el camino hasta la cima y el detalle muestra una barca en la laguna.
Las dos vistas comparten la insignia de la empresa y el azul `#05187f` de Despegue. La lista llega a 1050 px y el detalle a 1120 px.

- **Lista**. El resumen cuenta tareas del postulante. Los filtros con recuento separan
  pendientes, en espera y finalizadas. La selección usa texto azul de peso 600, fondo
  claro y contador blanco. En móvil se distribuyen en dos filas. «Ver detalle»
  se reduce a una flecha con el nombre del puesto y la empresa para lectores de pantalla.
- **Recorrido**. El número y el orden de los hitos dependen de la vacante. En una tarjeta
  con 615 px de espacio interior o menos, la secuencia se lee de arriba abajo. El color
  se acompaña de una marca, un punto, un reloj o una línea y un estado accesible.
- **Detalle**. La tarjeta principal muestra la acción disponible o el estado del proceso.
  El historial distingue quién registró cada cambio. La remuneración y el retiro ocupan
  la columna lateral en escritorio. Al apilarse, el retiro queda al final.
- **Movimiento**. El filtro responde al pulsarlo y las flechas acompañan al puntero.
  El contenido cambia de inmediato y se respeta la preferencia de movimiento reducido.

[Momentos](src/paginas/procesos/Momentos.tsx) distingue cuatro resultados.

| Situación | Presentación y acción |
| --- | --- |
| Recepción | Sobre con sello, «Postulación enviada» y enlace a la postulación recibida cuando se conoce su código. Si ya terminó, se muestra «Ver resultado» sin celebración. |
| `CONTRATADO` | Cumbre con banderín y «¡Felicidades!» personalizado si la sesión aporta nombre. La empresa indica los siguientes pasos. |
| `NO_CONTINUA` | «Gracias por participar», estado, fecha y hasta tres anuncios recientes. Se excluyen pares repetidos de empresa y puesto, incluidos los ya postulados. Siempre queda el acceso a las vacantes. |
| `CERRADA` | Se explica el cierre del proceso. Las alternativas corresponden a `NO_CONTINUA`. |

### Mi cuenta y la edición del perfil

`/perfil` usa el paisaje de Despegue como portada y conserva la selección de la
galería o la imagen propia del postulante. La tarjeta de identidad muestra la foto
o las iniciales, el nombre, el titular y los enlaces. Los menús de foto y portada
se abren junto al control y se cierran con Escape o al perder el foco.

En escritorio, el índice lateral acompaña al lector y marca la sección en pantalla.
Por debajo de 820 px, el progreso y el currículum pasan encima del contenido.
El editor se abre en la misma página con `?editar=perfil`. Guardar y Cancelar
permanecen visibles dentro del formulario largo y vuelven al flujo normal en
ventanas de poca altura. Las acciones de la cuenta se agrupan junto al celular.

### El logotipo (`ui/Marca.tsx`)

Una «E» maciza y una «X» de trazos huecos, cruzada por una hormiga de perfil (28/09/2026). Es
el PNG que entregó el usuario (`src/ui/logotipo.png`, 808 × 714, negro sobre transparente y sin
margen), **usado tal cual**: no se vectorizó ni se redibujó.

- **Se pinta como máscara.** `Marca` pone el PNG en `mask-image` —y en `-webkit-mask-image`,
  que es lo que entiende una WebView de Android sin actualizar— sobre un fondo
  `currentColor`. En las cabeceras del portal y del panel el logo es negro y solo cambia
  a `--azul-despegue` (#05187F) mientras el cursor está sobre el dibujo. El pie oscuro
  usa blanco y las marcas de agua usan `--regla2`. Para imprimir se conserva la tinta.
- **`Marca` es el único sitio que conoce el archivo.** Lo importa, así Vite le pone huella al
  nombre y un logotipo nuevo no deja a nadie con el viejo en caché. Ninguna pantalla importa
  el PNG.
- **`tamano` es el alto total del dibujo.** El ancho sale de la proporción del archivo
  (≈ 1,13) y la caja se reserva aunque la imagen tarde: nada salta.
- El logo mide 34 px en las cabeceras del portal y del panel. En el pie completo de Despegue mide 56 px.
- **Accesibilidad:** se anuncia como imagen llamada «EX». Donde el enlace lleva su etiqueta
  («EX, inicio», «Panel del equipo, inicio») manda la del enlace.
- **Colores forzados:** `forced-color-adjust: none` y `CanvasText`, o el sistema anularía el
  fondo y el logotipo desaparecería.
- La pestaña usa la hormiga blanca sobre azul Despegue de `public/favicon.svg`, con trazos
  reforzados para 16 px. El icono de Android, la pantalla de arranque y el PNG anterior
  salen de `python3 herramientas/derivados-del-logotipo.py`, que parte del PNG original.

### Evaluación, prueba y seguimiento

[Marco](src/paginas/unaPorPantalla/Marco.tsx) organiza la evaluación y la prueba
del editor en torno a una pregunta. La barra superior mantiene el avance y
los controles. Su altura medida determina dónde empiezan el mapa y la lectura.
En móvil el mapa se abre en una hoja. El número actual, las respuestas que
faltan y lo guardado tienen indicaciones propias. Al cerrar con Escape se
recupera el contexto de la pregunta.

- El reloj depende del vencimiento del servidor. La ficha previa muestra tiempo,
  límite y materiales antes de confirmar el inicio. Ver la ficha o cancelar la
  confirmación deja intacto el tiempo.
- El texto pendiente se distingue del que confirmó el servidor. Al intentar
  entregar, se destacan los archivos obligatorios que faltan hasta adjuntarlos.
  El cuestionario técnico conserva su propio formulario y guardado.
- La simulación separa elegir una sesión de confirmar la reserva. Validación
  enseña el inicio si consta en el historial. En Decisión, el contacto con el
  equipo sigue disponible mientras el envío de evidencia está deshabilitado.

### Privacidad y errores

La política pública usa secciones enlazables. En `/privacidad` se separan
retirarse de un proceso, revocar futuros contactos y solicitar el borrado.
El retiro y el borrado tienen confirmaciones distintas. Los mensajes indican
la operación concreta y permiten corregir o cancelar antes de confirmar.

En formularios largos, [enfocarSinTapar](src/ui/campos/enfocarSinTapar.ts)
reserva espacio para `data-pegada-arriba` y `data-pegada-abajo`. Mantén juntos
el control, su etiqueta y el error. Si falla el renderizado, el
[límite de errores](src/app/Salvavidas.tsx) ofrece una salida visible.

### Ventanas y avisos

[Modal](src/ui/Modal.module.css) limita la altura central a `min(88dvh, 52rem)`.
El fondo aparece en 150 ms y la caja en 180 ms. El cuerpo admite desplazamiento.
Hasta 640 px, la variante completa respeta
el área segura y aparece en su posición final. Hasta 385 px, las acciones
del pie se apilan. El panel lateral usa un fundido que mantiene las ayudas
fijas en las coordenadas de la ventana.

La [campana](src/ui/Campana.tsx) conserva el contador al abrirla. Leer un aviso
o marcar todos como leídos lo actualiza. `CONTRATACION_CONFIRMADA` incluye
el puesto y lleva a la postulación por `postulacionUuid`. El panel mide hasta
380 px de ancho en escritorio. Hasta 30 rem, adopta forma de hoja inferior con
esquinas superiores de 22 px y un botón de ajustes de 44 × 44 px.
Las acciones de cabecera permanecen en su posición desde el primer fotograma.

Los [ajustes](src/ui/notificaciones/Ajustes.tsx) se aplican a todos los procesos.
El diálogo mide hasta 504 px en escritorio. En teléfono la flecha devuelve a
los avisos. Correo, portal y WhatsApp muestran su estado mediante interruptores.
El verde `#25D366` con texto oscuro identifica WhatsApp. Su activación usa
el mismo flujo desde los ajustes y desde la guía.

La [guía](src/ui/notificaciones/Guia.tsx) enfoca primero la campana y después
los ajustes. El tercer paso aparece cuando WhatsApp está disponible. Si ya
está activo, basta con «Entendido». La guía se puede saltar con Escape y
volver a ver desde la campana. La burbuja tiene 18 px de radio y hasta 360 px
de ancho en escritorio. En teléfono deja 16 px a cada lado y pasa por encima
de la hoja abierta cuando hay espacio.

### Movimiento

| Interacción | Comportamiento |
| --- | --- |
| Botón | Color en 150 ms y respuesta al pulsar en 140 ms con `cubic-bezier(.23, 1, .32, 1)`. |
| Inicio | El mensaje aparece en 480 ms. El avión despega en 1,5 s, planea en ciclos de 9 s y cambia de dirección cada 17 s. |
| Secciones y tarjetas | Los bloques de Inicio suben 6 px en 260 ms. Al pasar el puntero, la tarjeta se eleva 2 px en 180 ms. El título viaja a la ficha en 210 ms. |
| Resultado | El sobre llega en 460 ms y el sello aparece en 230 ms a partir del milisegundo 310. El banderín de contratación se despliega en 480 ms. El texto está disponible desde el principio. |
| Campana | Entrada de 200 ms y salida de 130 ms. Durante la guía, con teclado o con movimiento reducido, el panel aparece directamente. |
| Prueba en curso | Sin animación decorativa. Cambiar de pregunta, consultar el mapa o leer el reloj no debe exigir esperar. |

Con `prefers-reduced-motion: reduce` el paisaje y las celebraciones conservan
su composición final. Las acciones y los estados siguen siendo comprensibles
por su etiqueta, orden y foco.

## El panel privado

El [armazón del equipo](src/panel/Armazon.tsx) mantiene el lateral de Northstar,
los grupos de navegación en Syne y la entrada activa con fondo `#E9EDFF` y una
línea azul a la izquierda. Los botones propios del panel usan Onest 400 en
mayúsculas. Los selectores `html:not(.mundo-panel)` conservan la especificidad
de las reglas base. Al editar una pieza compartida, delimita la variante del
portal con `data-despegue`.

- **Etapas de esta vacante** configura el recorrido. Perfil Integral va primero
  y puede ser la única etapa. Prueba, Simulación y Validación son opcionales
  y admiten orden propio. Si se incluye Decisión, queda al final. El portal
  utiliza las etapas y el orden que recibe para cada postulación.
- **Informes por etapa** usa botones de 44 px. El PDF disponible se identifica
  con azul macizo y flecha. «Generando…» lleva contorno y bloquea la repetición.
  Un reloj y un motivo accesible explican la indisponibilidad. El visor reúne
  lista de postulantes, informe y descargas. Persona y etapa quedan en la URL.
- **Informe general** compara de 2 a 5 postulantes en una sola página. El azul
  `#1E3A8A` marca el primer lugar y lo mejor de cada fila; los demás van en
  `#92AAE6`. El rojo queda para un riesgo o un requisito que no se cumple. Una
  etapa sin nota se dibuja con rayas grises y nunca con un cero. En el teléfono
  se comparan dos personas a la vez. El diálogo «Cambiar personas» y el menú
  «Descargar PDF» usan las piezas `dialog` y `dropdown-menu` de
  `src/ui/shadcn`, con los colores del panel.
- **Perfil de la empresa** separa la edición del perfil y el brochure. La
  vista previa permite verificar datos opcionales y videos. El resultado
  público pertenece a Despegue.

Las reglas del ranking, permisos y descargas se detallan en [PANEL.md](docs/PANEL.md).

## Comprobar un cambio de diseño

1. Compara portal y panel privado. Comprueba el foco con teclado y la vuelta
   desde el diálogo, incluido el caso de contenido largo.
2. Revisa el ancho mínimo de 320 px y la altura de 520 px de una ventana
   apaisada. Comprueba también zoom, textos largos y movimiento reducido.
3. Si cambian colores, medidas o estados, sincroniza este documento con el
   [catálogo visual](.impeccable/design.json) y los ejemplos de
   [QA de Despegue](docs/QA-DESPEGUE.md).
