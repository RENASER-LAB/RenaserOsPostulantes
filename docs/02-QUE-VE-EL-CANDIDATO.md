# Análisis para el rediseño del portal del candidato (EX)

Fecha: 23/08/2026 · Fuente: código de `RENASER-RECLUTAMIENTO` (backend) y `RenaserOsPostulantes` (portal actual)

Este documento responde una sola pregunta: **qué información puede ver el candidato, qué puede
hacer, y qué avisos tiene que recibir** — para poder maquetar sin adivinar.

---

## 1. El recorrido, en una línea

`Postular → Perfil Integral → Prueba del puesto → Simulación → Validación → Decisión`

Ese es el recorrido completo. **Desde el 25/11/2026 (V95) cada vacante elige el suyo**: el Perfil
Integral siempre primero y las demás etapas solo si la vacante las tiene, en el orden que eligió
—una nueva nace con Perfil → Prueba → Decisión—. El candidato ve solo las de su vacante: ver 2.6.

Cinco etapas en el catálogo, dieciocho estados. El nombre de cada estado es `ETAPA_MOMENTO`, y el momento dice
**de quién se espera algo**. Para el candidato eso se reduce a tres situaciones:

| Termina en | Qué ve el candidato |
|---|---|
| `TURNO_CANDIDATO` | **Le toca a él.** Hay botón y hay algo que hacer |
| `CALIFICANDO` | La IA está trabajando. Solo se informa, y la pantalla se refresca sola |
| `POR_HABILITAR` / `POR_CONFIRMAR` | Espera a una persona de Renaser. Solo se informa |

**Solo 5 de los 18 estados dan trabajo al candidato.** Los otros 13 son pantallas de espera. Ese
desequilibrio es el problema de diseño central: hoy las trece esperas se pintan igual que las
cinco acciones y el candidato no distingue "tengo que hacer algo" de "no tengo que hacer nada".

### Los 18 estados y lo que le toca al candidato

| Estado | Etapa | ¿Le toca? | Destino |
|---|---|---|---|
| `POSTULADA` | Perfil | No (sistema) | — |
| `PERFIL_TURNO_CANDIDATO` | Perfil | **Sí** | Evaluación |
| `PERFIL_CALIFICANDO` | Perfil | No (sistema) | — |
| `PERFIL_POR_CONFIRMAR` | Perfil | No (equipo) | — |
| `PRUEBA_TURNO_CANDIDATO` | Prueba | **Sí**, salvo con `pruebaSinCompletar` | Prueba del puesto (también la escrita en el editor de una vacante nueva) **o** cuestionario técnico — lo dice la vacante, ver 2.9 y 2.9b. Si su prueba del editor quedó sin completar, ya no le toca, salvo que el equipo le dé más tiempo: ver 2.9 |
| `PRUEBA_CALIFICANDO` | Prueba | No (sistema) | — |
| `PRUEBA_POR_CONFIRMAR` | Prueba | No (equipo) | — |
| `SIMULACION_POR_HABILITAR` | Simulación | No (equipo) | — |
| `SIMULACION_TURNO_CANDIDATO` | Simulación | **Sí** | Elegir fecha / ver la sesión |
| `SIMULACION_POR_CONFIRMAR` | Simulación | No (equipo) | — |
| `VALIDACION_POR_HABILITAR` | Validación | No (equipo) | — |
| `VALIDACION_TURNO_CANDIDATO` | Validación | **Sí, pero sin pantalla** | ⚠️ hoy lleva al detalle del proceso |
| `VALIDACION_POR_CONFIRMAR` | Validación | No (responsable) | — |
| `DECISION_TURNO_CANDIDATO` | Decisión | **Sí, pero sin API** | ⚠️ formulario entero y apagado (`fieldset disabled`), hasta que haya ruta |
| `DECISION_POR_CONFIRMAR` | Decisión | No (responsable) | — |
| `CONTRATADO` | — final | No | Resultado |
| `NO_CONTINUA` | — final | No | Resultado |
| `CERRADA` | — final | No | Resultado |

### ⚠️ Hay dos caminos, no uno

Cada vacante decide si aplica una evaluación (`vacante.aplica_evaluacion`) y, desde el
30/09/2026, de dónde salen sus preguntas: el banco de su nivel o **las preguntas propias que la
empresa escribió para esa vacante**. Para quien postula las dos se recorren igual —la misma
pantalla, ver «2.8 Evaluación»—; lo que parte el recorrido en dos experiencias distintas desde el
primer minuto es que haya evaluación o no:

| | Camino A · con evaluación | Camino B · sin evaluación (vacante Administrador) |
|---|---|---|
| Al postular cae en | `PERFIL_TURNO_CANDIDATO` | **`PERFIL_POR_CONFIRMAR`** |
| Lo primero que ve | Una evaluación que responder | **Una pantalla de espera, sin ninguna acción** |
| Quién mueve la ficha | Él mismo | El equipo, cribando currículums |
| Su única evaluación | Evaluación + prueba | Solo la prueba (que vale por las dos etapas) |
| Forma de la prueba | Reto con entregables | Cuestionario de 20 preguntas, sin entregables |

**El camino B es el peor caso del portal:** el candidato envía su postulación y la primera
pantalla que ve no tiene nada que hacer. Si el diseño no cuida ese momento, la primera impresión
es un callejón sin salida.

**Con pase automático, la espera desaparece en los dos caminos** (07/10/2026). Si la vacante
avanza sola y ya tiene su prueba montada, al entregar la evaluación (camino A) o al postular
(camino B, si cumple los requisitos) el candidato pasa en ese momento a
`PRUEBA_TURNO_CANDIDATO` y el portal lo lleva a la portada de su prueba —o del cuestionario
técnico— con el aviso «Tu prueba del puesto ya está disponible». La IA califica por detrás.
Sin pase o sin prueba, todo como antes. Ver 2.5 y 2.8.

---

## 2. Pantalla por pantalla: qué datos existen de verdad

Todo sale de los `record` de Java (`DtosPortal`, `DtosEvaluacion`, `DtosPrueba`, `DtosSimulacion`).
Lo que no está aquí, **el backend no lo manda**.

### 2.1 Portada · las vacantes más recientes — pública, sin cuenta
`GET /portal/vacantes`

Por vacante: `id`, `titulo`, `nombreEmpresa`, `descripcion`, `proposito`, `responsabilidades`,
`requisitos`, `modalidad`, `horario`, `ubicacion` (desde el 25/09/2026, la **zona o
referencia**), `ciudad` (`{codigo, nombre, departamento}` del catálogo, o nula), `publicadaEn`
(puede venir nula en una vieja), `remuneracion` y la lista de `requisitosObjetivos` (`id` +
`descripcion`). Desde el 16/11/2026 (`V85`), también `codigoEmpresa` (el del perfil público),
`empresa` (lo que la empresa cuenta de sí misma, o nulo) y `videoPuesto`; los tres son opcionales
en el tipo, así que un backend anterior deja la vacante como antes. ⚠️ `proposito` sigue siendo
**el del puesto**; el de la empresa viaja dentro de `empresa`.

Casi todos los campos son **texto libre con saltos de línea**, y varios pueden venir en nulo. El
maquetado tiene que aguantar tanto una vacante con tres campos llenos como una con diez.

Desde el 25/09/2026 la portada enseña **solo las 3 más recientes**, en sus tarjetas de pie, y un
botón **«Ver las N vacantes»** que lleva a `/vacantes`. La cinta de la portada cuenta las
ciudades del catálogo, sin «Fuera del Perú». La pestaña del navegador dice «Inicio».

**El bloque de ejemplo del recorrido ya no promete cinco etapas** (25/11/2026, V95): decía «Cinco
etapas para conocer cómo trabajas» y dice **«Cada vacante arma su recorrido con estas etapas»**.
Debajo siguen las etapas del catálogo con su texto corto, como antes: así explica por qué una
vacante puede tener menos y sigue siendo cierto el día que se agregue una etapa.

### 2.1b Buscar vacantes — pública, sin cuenta (25/09/2026)
`/vacantes` · la misma `GET /portal/vacantes`. **Buscar, filtrar y ordenar pasa en el
navegador**, sobre la lista entera: el backend no tiene parámetros de búsqueda.

- **El buscador** mira el título, la empresa, la modalidad, la ciudad y la zona; no la
  descripción ni los requisitos. Sin mayúsculas ni tildes. Encima de la lista, cuántas quedan.
- **Filtros, siempre con su cantidad**: Ciudad, Modalidad y Publicada (cualquier fecha, últimas
  24 horas, 7 días o 30 días) se ven siempre, aunque no separen nada; «Sin indicar» cuenta las
  que no dicen ese dato. **Empresa** solo aparece si hay más de una.
- **«Ordenar por: Relevantes / Recientes»** se ve siempre, con Relevantes marcado de entrada. Con
  texto, Relevantes pone arriba lo que mejor coincide en el título. Sin texto, pone primero las
  vacantes **más completas** —las que dicen modalidad, ciudad, horario, resumen y sueldo
  publicado—; entre iguales, la más reciente, y las que no tienen fecha van al final.
  Recientes ordena por fecha.
- **La dirección guarda la búsqueda** (`?q=…&ciudad=1501&publicada=7d`) sin llenar el
  historial; el orden solo viaja si es `orden=recientes`. Un enlace con un filtro que hoy no
  tiene vacantes lo enseña igual como etiqueta, para poder quitarlo.
- **La pantalla es más ancha que el resto del portal** (06/10/2026): la cabecera se estira al
  entrar.
- **Desde 1024 px, los filtros en una columna a la izquierda**, todos abiertos y con su número,
  como en Computrabajo o Indeed: cada grupo se pliega desde su título y, con más de cinco
  opciones, enseña cinco y «Ver N más». A su lado, la lista. **Desde 1280 px**, a la derecha, la
  vacante elegida entera —con su «Postular», que se queda arriba al bajar por una vacante
  larga—, sin salir de la página. Pulsar otra tarjeta la cambia; la elegida viaja en la
  dirección (`?vacante=27`). Sin elegir, se ve la primera. **De 1024 a 1279** no hay panel: la
  tarjeta abre la ficha.
- **De 641 a 1023 px**, una barra con el botón negro «Filtros», que abre todos los grupos
  juntos, y el orden; la lista a todo el ancho, y la tarjeta abre la ficha. **En el teléfono**
  los filtros se pliegan tras «Filtrar (n)».
- **La tarjeta** dice la empresa con su avatar de color, el puesto —con «Nueva» si es de los
  últimos tres días—, cuándo se publicó, la modalidad en una pastilla de color, la ciudad y el
  sueldo —en verde si está publicado; si no, «Sueldo sin publicar»—. El horario está en el
  panel y en la ficha. Las etiquetas de los filtros activos y «Quitar filtros» van **encima de
  las tarjetas**.
- **Teclado**: buscador, borrar, «Buscar», filtros, orden, etiquetas, tarjetas y, desde 1280
  px, el panel. **Cada tarjeta es una sola parada de Tab**: su enlace, con el título por
  nombre; con Intro sobre una tarjeta, con el panel, el foco pasa al título del panel.
- **Al volver desde la ficha** la lista queda a la misma altura. Hay estados propios para
  cargando, sin conexión, ninguna publicada y ninguna que coincida.
- La pestaña se titula «Vacantes abiertas», y «Vacantes» de la cabecera se enciende aquí y en
  la ficha.

### 2.2 Ficha de la vacante — pública
`GET /portal/vacantes/{id}` · los mismos campos, más las etapas del proceso (texto de producto,
no dato del backend).

Dónde es el puesto se pinta como **«Modalidad · Ciudad · Zona · Horario»**, con lo que haya, y
sin repetir la zona si dice lo mismo que la ciudad; sin ciudad, solo la zona.

**Acción única:** postular. Si no hay cuenta, lleva a crearla recordando a qué vacante.

**Quién ofrece el puesto** (16/11/2026). Primero se lee el puesto y después quién lo ofrece:
- Sobre el titular ya no va la etiqueta «Vacante / Ficha del puesto». Debajo, el nombre de la
  empresa lleva a su perfil público.
- **Después de toda la información, requisitos incluidos**, el bloque «Sobre {empresa}»: su
  propósito con sus saltos de línea, la web y las redes con su nombre, y al cierre «Ver perfil de
  {empresa} →». Solo con lo que la empresa llenó; si no llenó nada, el bloque no sale y la ficha
  se ve como antes.
- **El video.** En PC (900 px o más) va arriba de la tarjeta lateral fija, encima de
  «Remuneración»: «Conoce a {empresa}», o «Conoce el puesto» si la vacante tiene video propio, y
  debajo «Ver perfil de {empresa} →». Con video del puesto, el de la empresa baja al bloque
  «Sobre…»; sin él, no se repite. En el teléfono, el del puesto va arriba de la ficha y el de la
  empresa en «Sobre…». Lo mismo en la pantalla partida de `/vacantes`.
- **El video no carga nada de YouTube ni de Vimeo hasta que se pulsa**: es un recuadro 16:9 con
  el nombre de la empresa y un botón de reproducir. Al pulsarlo entra el reproductor sin cookies de
  seguimiento y empieza solo; debajo queda siempre «Ver en YouTube» o «Ver en Vimeo», que abre el
  video fuera. Al elegir otra vacante en la pantalla partida, el que sonaba se detiene. Un video
  privado o borrado lo avisa el propio reproductor.

### 2.2b Perfil de la empresa — público, sin cuenta (16/11/2026)
`/empresas/<código>` · `GET /portal/empresas/{codigo}`, con el código en minúsculas.

Del estilo de los perfiles de empresa de los portales de empleo. Arriba, «← Volver a las
vacantes», la portada a todo lo ancho, el logo (o sus iniciales), el nombre, «Sector · Tamaño ·
Fundada en AAAA» con lo que haya, la provincia de su primera sede, «Ver vacantes (N)», «Visitar
web» y, desde el 18/11/2026 (`V86`), «Descargar brochure (PDF)». En la columna principal: «Quiénes
somos», «Nuestro propósito», «Misión y visión», el video, «Beneficios» y «Vacantes abiertas (N)»
con la misma tarjeta del tablón; a la derecha, la ficha fija «Datos de la empresa». En el teléfono,
todo en una columna con la ficha antes que lo demás, y los botones bajo el nombre, pasando a la
línea siguiente cuando no caben.

**«Misión y visión»** (18/11/2026) va con el estilo de «Quiénes somos»: las dos en dos columnas,
cada una con su subtítulo; en el teléfono, una debajo de otra. Si la empresa solo escribió una, el
bloque lleva solo esa y se titula «Misión» o «Visión»; sin ninguna, no hay bloque.

**«Descargar brochure (PDF)»** (18/11/2026), con el estilo secundario y el icono de descarga, abre
en otra pestaña y sin cuenta el brochure de la empresa: su perfil pasado a papel en un PDF A4, en
la plantilla y el color que ella eligió, que el navegador deja ver, guardar o imprimir con el
nombre «Brochure - {empresa}.pdf». Siempre lleva lo último que la empresa guardó. El perfil trae su
dirección en `brochure` (`GET /portal/empresas/{codigo}/brochure`); si la empresa no tiene «Quiénes
somos», no hay brochure y el botón no sale.

Sin datos sale igual, con el nombre y las vacantes y sin bloques vacíos; sin vacantes dice «Ahora
no tiene vacantes abiertas». Una empresa suspendida o un código que no existe dan «no encontrada».
Lleva la cabecera y el pie del portal también sin cuenta. Un backend anterior a la `V86` no manda
`mision`, `vision` ni `brochure`, y el perfil se pinta como antes.

### 2.3 Crear cuenta — pública
`POST /portal/cuentas` — `nombre`, `apellidos`, `correo`, `telefono` (obligatorio desde el
13/10/2026), `contrasena` (mín. 8), `ciudadUbigeo` (obligatorio desde el 01/09/2026),
`aceptaPlataforma` (obligatorio), `aceptaFuturosContactos` (opcional).

**El celular (13/10/2026).** «Celular (WhatsApp)» va justo después del correo, con el **+51
dibujado dentro de la caja**: nueve cifras que empiezan por 9, o el número entero con su prefijo
si es de otro país («+34 612 345 678» o «0034…»). Es el número al que le llegarán los avisos por
WhatsApp si los enciende (2.6b), y por eso lo dice la etiqueta. **Desde la V92 es de una sola cuenta**: si ya lo usa
otra, «Ese número ya está en otra cuenta. Usa otro o entra con esa cuenta.» junto al campo.

**El campo no deja escribirlo mal** (12/11/2026, `src/ui/campos/CampoCelular.tsx`, el mismo en
«Mi cuenta», en la ventana «Ajustes de avisos» y en la ficha del colaborador del panel):

- Solo entran cifras, y se agrupan solas de tres en tres —«987 654 321»—; **una décima cifra no
  se escribe**. Letras, guiones, puntos, paréntesis y espacios tampoco.
- Lo que se pega, o lo que rellena el navegador, se lee entero: «987-654-321», «(987) 654 321»,
  «51987654321» y «+51 987 654 321» quedan «987 654 321». Si no es un celular —«hola»,
  «12345678901234567»—, el campo se queda como estaba y sale el mensaje de la regla. **Un número
  largo nunca se corta en silencio a sus nueve primeras cifras.**
- Si empieza por «+», o por «00», que se vuelve «+», es un número de otro país: **el «+51»
  desaparece** y se admiten el «+» y hasta 15 cifras, con los espacios que ponga la persona. Al
  borrar el «+», vuelve el «+51».
- Al corregir en medio del número el cursor se queda donde estaba, y un retroceso justo detrás de
  un espacio borra la cifra de al lado. En el teléfono se abre el teclado de teléfono, que trae
  el «+».

Al enviar se aplica la regla de siempre: si falta, «Escribe tu celular.»; si no vale —«987 65», a
medias, o «812 345 678», que no empieza por 9—, «Escribe un celular de 9 cifras que empiece por 9,
o el número completo con su prefijo», junto al campo y sin perder lo demás. Es la misma frase que
devuelve el backend con su 400. La regla vive en `src/dominio/celular.ts` y es copia de la del
backend: si se separan, el formulario dejaría pasar un número que la API rechaza (ver
[REGLAS-DEL-CODIGO](REGLAS-DEL-CODIGO.md)). El portal manda lo que deja la máscara y el backend lo
guarda en E.164.

`aceptaPlataforma` se llamaba `aceptaProceso` hasta la V54 del backend. Cambió con el nombre
lo que se firma: antes era el texto de una vacante —que habla de «esta vacante» cuando en el
registro todavía no hay ninguna— y ahora es el de la **plataforma**, el permiso con Renaser
que cubre la cuenta, el perfil, la IA y los proveedores. El de cada empresa se firma al
postular, en su formulario.

**Dos casillas, y esta pantalla ya no pide ningún texto al backend** (15/09/2026). Cada casilla
lleva **un título corto y un enlace**: «Acepto el tratamiento de mis datos», con un enlace a
`/politica-de-privacidad#el-texto-que-aceptas`, y «Quiero que me avisen de futuras vacantes».
Antes cada una traía el texto legal entero plegado bajo un «Leer el texto completo», con su
propio scroll: **ese plegable se quitó**. Nadie lee un documento de miles de caracteres dentro de
una caja en un formulario, y lo que hace todo el mundo es casilla más hipervínculo. Con eso se
fue también la llamada a `GET /portal/consentimientos/textos` desde el registro — una petición
menos en el peor sitio para esperar.

⚠️ **Al acortar la explicación, todo el peso informativo pasó al enlace.** La versión anterior
nombraba ahí mismo la inteligencia artificial y los proveedores de fuera del Perú, que es la
primera capa del aviso por capas: lo que hace defendible que el resto viva detrás de un enlace.
Se acortó a una línea por decisión de producto. **Si ese enlace se rompe o la política se
recorta, el consentimiento deja de estar informado** aunque la casilla siga ahí. Es lo primero
que hay que mirar antes de tocar cualquiera de los dos.

**Otros retoques del mismo día**: se quitaron las ayudas de campo del correo y de la ubicación,
la bajada bajo el título solo sale cuando se llega desde una vacante —ahí dice algo, que la
postulación no se pierde—, y la etiqueta «Dónde vives» pasó a «Ubicación» (el 17/09 pasó a
**«Ciudad»**; ver más abajo). Las ayudas de campo siguen quitadas.

⚠️ **Los textos siguen sin revisión de un abogado.** Lo que cambió es que ya no falta
información; falta la firma. Y **quien creó su cuenta antes del 14/09 nunca firmó el texto
nuevo**: la migración no toca las aceptaciones ya hechas y no hay ninguna pantalla de
re-aceptación. Si algún día se decide pedírsela, es pantalla nueva y no existe.

**Ciudad (01/09/2026; «Dónde vives» hasta el 15/09, «Ubicación» hasta el 17/09).**
`ciudadUbigeo` es el ubigeo
de nivel 2 —la provincia— o `EXT` si
vive fuera del Perú, y el backend lo valida contra su catálogo: un código que no exista sale con
400. Las opciones llegan de `GET /portal/catalogos/ubigeo`, ya ordenadas por departamento y
nombre, con `departamento` en nulo únicamente en `EXT`.

⚠️ **Que es obligatorio se dice antes de pulsar, no al rebotar (17/09/2026).** La etiqueta lleva
un **asterisco** pegado al nombre del campo y el desplegable va con `aria-required`. Hacía falta
porque un `<select>` cuya primera opción es un texto de ayuda se lee como si ya hubiera algo
elegido: quien no lo tocaba se enteraba al enviar. Esa primera opción vale `''` y **no cuenta
como elección**; si falta, el formulario no se manda y el campo se marca con **«Selecciona tu
ciudad»** —la frase exacta que pidió el cliente, sin punto final— sin perder nada de lo ya
escrito. Al elegir una ciudad el aviso se retira, y «Fuera del Perú» es una elección válida como
cualquier provincia.

**La marca es de todo el formulario, no solo de Ciudad (17/09/2026).** Llevan asterisco los ocho
controles que el esquema exige —nombre, apellidos, correo, celular (desde el 13/10/2026),
contraseña, repetir contraseña, ciudad y el permiso de tratamiento de datos—; el permiso de avisos de futuras vacantes se queda sin él y
sigue diciendo «· opcional» con todas sus letras, porque «no tiene asterisco» no es algo que
nadie note. Entre el resumen de errores y el primer campo va una línea que lo explica: «Los
campos con \* son obligatorios.» Ahí y no más arriba: cuando hay algo que corregir, lo primero
que hay que leer es cuántos datos faltan.

**Al enviar con algo que corregir, el campo se ve entero** (12/11/2026). El foco va al primer
campo con error y la página se mueve lo justo para que su etiqueta, el campo y el mensaje queden
por debajo de la cabecera, en el escritorio y a 390 × 844; antes la cabecera tapaba la etiqueta.
Pasa igual al entrar, en «Mi perfil» y sus reseñas, al postular, al elegir contraseña y al pedir
el enlace, y en los formularios del panel. Con Tab y Shift+Tab todavía no: ver
[PENDIENTES](PENDIENTES.md).

⚠️ **La lista de obligatorios se deduce del esquema `Datos` de zod, no se escribe a mano**: un
campo lleva asterisco si su valor vacío (`''`, o `false` en las casillas) no pasa su validación.
Si mañana una validación se afloja, la marca se va sola; una lista escrita aparte habría acabado
diciendo que algo es obligatorio cuando ya no lo es.

⚠️ **El asterisco no es la única señal, y no es para todo el mundo.** Va con `aria-hidden` —un
`*` a solas se oye como «asterisco» o no se oye— y detrás viaja la palabra «obligatorio»,
escondida a la vista y dentro de la etiqueta, para que entre en el nombre del campo. El estado de
verdad lo dice `aria-required` en el control. Lo que se anuncia al llegar al campo es, por
ejemplo, **«Ciudad obligatorio»** —el asterisco no entra, porque va oculto—, y así se comprobó
sobre el árbol de accesibilidad real, no solo leyendo el marcado. Consecuencia para las pruebas:
el texto de la etiqueta ya no es «Nombre» sino «Nombre * obligatorio», así que se busca por
expresión (`/^Nombre/`) y no por texto exacto.

En pantalla es **un solo desplegable nativo con las 196 provincias agrupadas por departamento**,
no dos encadenados: encadenar dos obliga a esperar una petición entre el primero y el segundo
para preguntar una sola cosa. «Fuera del Perú» va suelto al final, fuera de todo `optgroup`,
porque no cuelga de ningún sitio del Perú y es donde se busca.

⚠️ **El catálogo se pide sin token, y no es un descuido**: lo consulta justamente la pantalla
que todavía no tiene ninguno. Y si no carga, se dice con palabras: el campo es obligatorio, así
que un desplegable apagado y mudo deja a la persona pulsando «Crear cuenta» contra un error que
no explica nada. Desde el 17/09 hay además un botón **«Volver a cargar las ciudades»** debajo del
campo: antes el aviso decía «recarga la página», que con el formulario a medias es pedirle
escribirlo otra vez por un fallo que no es suyo. Sin lista no se crea la cuenta — el fallo del
catálogo no abre la puerta a un registro sin ciudad.

⚠️ **Se pregunta una vez y nunca más.** A quien ya tiene cuenta no se le pide jamás, ni al
postular ni después: esta pantalla es el único sitio del producto por donde entra el dato.
Consecuencia directa, y hay que contar con ella: **ninguna postulación anterior a esa fecha trae
ciudad**. Quien la use en el panel tiene que decir que no la hay, en vez de enseñar una columna
de guiones.

### 2.4 Entrar — dos caminos, no uno
| Camino | Ruta | Quién lo usa |
|---|---|---|
| Correo + contraseña | `POST /portal/auth/login` | Quien se registró en el portal |
| **Enlace del correo, sin contraseña** | `POST /portal/auth/acceso` | **Quien fue cargado desde una carpeta de CVs: no tiene contraseña** |

El segundo no es un caso raro: es la vía normal para toda una tanda de candidatos. Cualquier
diseño cuya historia de entrada sea solo "correo y contraseña" deja fuera a ese grupo.

Errores que la pantalla pinta: **401** (mismo texto si el correo no existe o si la contraseña
es otra) y **429** tras 5 intentos, con cuántos minutos faltan sacados de `segundosDeEspera`
—«Vuelve a probar en 11 minutos.»—. Desde el 18/11/2026 lo pinta igual que el panel:
`src/api/demasiadosIntentos.ts`, compartido por los dos.

El login devuelve `{ token, usuarioId, nombre, apellidos }` desde el 05/09/2026, y lo mismo el
acceso por enlace. Los dos nombres pueden venir vacíos —`persona` los admite en null—, así que
un «Hola, {nombre}» sigue necesitando su caso sin nombre.

⚠️ **Y hace falta el otro camino: `GET /portal/auth/sesion`.** El portal solo entra una vez; a
partir de la segunda visita arranca de un token guardado y nadie le ha dicho el nombre. Sin ese
endpoint, la cabecera del perfil decía «Tu perfil» sobre un disco de iniciales vacío a quien
volvía al día siguiente, cambiaba de navegador o vaciaba el almacenamiento.

#### Si olvidó la contraseña (22/09/2026)

«¿Olvidaste tu contraseña?», en `/ingresar`, lleva a **`/clave`**, que ya no es una pantalla que
solo explica: pide el correo y manda un enlace. El recorrido:

1. Escribe su correo y pulsa «Enviar enlace» (`POST /portal/auth/recuperacion`). Un correo mal
   escrito se marca en el campo y no se manda nada.
2. Ve **siempre lo mismo**, tenga cuenta o no: «Si ese correo tiene una cuenta, te enviamos un
   enlace. Revisa también tu carpeta de spam. Vale por 60 minutos.». Así la pantalla no sirve
   para averiguar qué correos están registrados. «Reenviar enlace» se enciende a los 60
   segundos, con la cuenta atrás en el botón, y «Usar otro correo» vuelve al formulario.
3. Debajo, en los dos estados, sigue «¿No te llega? Escríbenos a talento@renaser.pe».
4. El enlace del correo abre **`/restablecer?token=…`**. El token **sale de la barra al
   cargar** y no queda en el historial. Abrir la pantalla no gasta el enlace.
5. Elige la contraseña nueva y la repite: al menos 8 caracteres, sin espacios al principio ni
   al final (se avisa, no se recortan) y como mucho 72 bytes —una tilde o una «ñ» cuentan
   doble, un emoji cuádruple—. Si es igual a la de antes, el aviso sale en el campo y el enlace
   sigue sirviendo.
6. Al guardar (`POST /portal/auth/restablecer`) va a `/ingresar` con «✓ Contraseña cambiada
   exitosamente» encima. **No queda con la sesión abierta**: entra con la nueva.

Si el enlace venció, ya se usó o se pidió otro después, la pantalla dice una sola cosa, «Este
enlace ya no sirve.», con «Pedir un enlace nuevo». Si el token falta —enlace cortado al
pegarlo—, dice «El enlace está incompleto.». ⚠️ **Recargar `/restablecer` después de que el
token salió de la barra también muestra «El enlace está incompleto.»** Es una decisión aprobada:
el enlace del correo sigue sirviendo si se vuelve a abrir.

⚠️ **«Vale por 60 minutos» va escrito a mano** (`src/ui/recuperacion/reglas.ts`). La vida del
enlace es un parámetro del backend, `minutos_vida_recuperacion`, y la respuesta no trae el
número: si se cambia allí, se cambia aquí.

**Quien no puede usarlo:** quien fue cargado desde una carpeta de CVs tiene un correo inventado
y no le llega nada; por eso la línea de talento se queda. Y **sin el correo encendido en el
backend no le llega a nadie** (ver [PENDIENTES.md](PENDIENTES.md)).

### 2.5 Postular — con cuenta
`POST /portal/postulaciones` (multipart): `cv` (PDF o Word, máx. 10 MB), `resultadoOrgulloso`
(texto obligatorio), `portafolio`/`linkedin`/`github` (opcionales), y `requisitosConfirmados`.

⚠️ **La confirmación de requisitos es el único descarte automático del sistema.** Un requisito
activo sin confirmar cierra la postulación en el acto (`NO_CONTINUA`). Tiene que leerse como una
decisión seria, no como una casilla más del formulario. Desde el 14/09/2026 es también una de las
tres cosas que el texto legal enumera como «pasan sin que intervenga una persona», junto al
cierre por plazo vencido —desde la `V78`, en la evaluación, que la vacante se cierre antes de
terminarla— y el pase automático de las vacantes que avanzan solas.

**El permiso se firma con la empresa, no con Renaser**, y desde el 14/09/2026 su texto **ya no
repite lo técnico**: la inteligencia artificial y los proveedores se aceptaron al crear la
cuenta. Lo que queda es lo de esa empresa —que ella publica la vacante, que ella decide, y que el
permiso no alcanza a las demás del portal—, y es **el mismo texto para todas**, con el nombre de
la suya puesto dentro.

⚠️ **Aquí ya no hay casilla de consentimiento** (15/09/2026). Se retiró. Lo último antes del
botón es una frase que dice quién va a recibir la candidatura y enlaza el texto entero, en
`/politica-de-privacidad?vacante={id}#el-texto-que-aceptas` —con el `?vacante=` para que se lea
con el nombre de esa empresa y no con un genérico—. Enviar la candidatura a una empresa que se
eligió, después de leer quién la recibe, es el acto afirmativo; una casilla encima no añade
voluntad, añade fricción, y el candidato ya viene de marcar dos en el registro.

**Lo que no se retiró es la constancia**: al enviar se sigue guardando la firma a nombre de esa
empresa con el texto, la fecha y la dirección, y el backend **sigue exigiendo `aceptaTratamiento`
en `true`** para cortarle el paso a quien llame a la API por su cuenta. Lo que cambió es cómo se
da el permiso, no que se dé.

⚠️ **Y es la pieza que más necesita el visto bueno del abogado**: se pasa de «consentimiento
expreso por casilla» a «consentimiento por acto inequívoco». Las dos se defienden y no son lo
mismo.

Lo que la pantalla sí necesita es el nombre de la empresa, y **ese ya viene con la vacante**: la
llamada a `GET /portal/vacantes/{id}/consentimiento` se fue de aquí y vive ahora en la política
de privacidad, que es donde se lee el texto.

**Después de enviar**, el portal lo lleva a «Mis procesos», siempre. Del 07/10 al 12/10/2026, en
una vacante sin banco con pase automático, la prueba se abría al postular y el portal saltaba a su
portada; **desde la V72 (12/10/2026) ya no hay prueba al instante**: el pase espera a que la IA
termine la nota del currículum y solo se da si llega a la mínima de la vacante, y entonces le
llegan el correo y el aviso de la campana. `laPruebaAlInstante.ts` se borró. La campana se
refresca en el mismo momento, porque postular puede dejar ya un aviso.

### 2.6 Mis procesos — el centro del portal
`GET /portal/postulaciones` → por postulación: `uuid`, `vacante`, `estado`, `estadoNombre`,
`grupoPrioridad`, `diasSinCambio`, `creadoEn`, `instrumentoEtapaTecnica`, desde el 01/10/2026
`pruebaSinCompletar` y, desde el 13/10/2026, `whatsapp` —la tarjeta de cada proceso, que el portal
ya no pinta desde la V92: WhatsApp se ajusta para toda la cuenta en «Ajustes de avisos», la tuerca de la campana (ver 2.6b)—
y, desde el 25/11/2026 (V95), `etapas`: el recorrido de su vacante, `[{codigo, nombre}]` en su
orden.

**«Tu recorrido» tiene un tramo por etapa de su vacante, en su orden** (V95). Tres etapas son tres
tramos que llenan el ancho (`Seguimiento` pasa el número en `--tramos` y la banda pinta
`repeat(var(--tramos), minmax(0, 1fr))`), y el texto de debajo dice
cuántas son: «Las tres etapas del proceso, con la fecha en que llegaste a cada una», o «La etapa
del proceso, con la fecha en que llegaste» con una sola (`entradillaDelRecorrido`). Cumplida, en
curso o pendiente se decide por la posición en ese recorrido (`recorridoDe(estado, etapas, corte)`
en `src/dominio/estados.ts`): en Perfil → Simulación → Prueba se pinta en ese orden. En el
teléfono la barra conserva su comportamiento con cualquier número de tramos. Un código de etapa
que el portal no conoce no se pinta, y una postulación sin `etapas` —un backend anterior— se pinta
con las cinco de siempre.

**Los rótulos «Etapa N /» de las pantallas de etapa llevan su posición en el recorrido de la
vacante** (V95): en Perfil → Simulación → Prueba, la prueba dice «Etapa 3 / Prueba del puesto»;
con el recorrido con el que nace una vacante, «Etapa 2 / Prueba del puesto». Cada pantalla
—evaluación, prueba, cuestionario técnico, simulación y validación— lo saca de `etapas` del detalle
de su postulación (`numeroDeEtapa` y `rotuloDeEtapa`), y **mientras no llega el rótulo sale sin
número** («Prueba del puesto»), nunca con uno equivocado.

⚠️ **`pruebaSinCompletar` cambia lo que dice una fila en `PRUEBA_TURNO_CANDIDATO`.** Su prueba del
editor venció con algo pendiente, el intento se cerró y la postulación sigue en ese estado hasta
que el equipo le dé más tiempo o cierre su proceso: sin este dato, el portal le seguiría diciendo
que abra una prueba que ya no puede rendir. Con él, la fila dice «Tu tiempo terminó y la prueba
quedó sin completar», sin botón, y no cuenta como algo que le toca. Lo resuelven
`momentoDeLaEtapa` y `leTocaAlCandidatoEn` en `src/dominio/estados.ts`, para «Mis procesos» y el
seguimiento. **Si el equipo le da más tiempo** (18/11/2026), `pruebaSinCompletar` vuelve a llegar
falso: ese texto deja de verse y la fila vuelve a ofrecerle su prueba, sin cambiar nada del portal.

🚫 **`grupoPrioridad` llega en la respuesta y NUNCA debe pintarse aquí.** Es la clasificación
interna del equipo, y esta es la pantalla del candidato: nadie tiene que enterarse por su propio
portal de en qué casilla lo pusieron, ni con esa palabra ni con otra más suave. Sigue prohibido
después del rediseño.

⚠️ **La prohibición es de este lado, y conviene decirlo porque leída suelta ya bloqueó trabajo
legítimo.** El panel del equipo, en `/admin`, **sí enseña el grupo en cada fila del ranking**:
ahí quien mira es el dueño de esa clasificación, y saber que un 95 arrastra un riesgo crítico es
justo lo que hay que ver antes de llamar a alguien. Son dos sesiones con dos tokens distintos;
lo que no puede pasar es que el dato cruce de una a la otra.

Lo que hay que resolver aquí: separar visualmente **lo que le toca** de las esperas, y que el
candidato entienda `diasSinCambio` sin que parezca abandono.

**La campana avisa de cada cambio de etapa** (07/10/2026). Cada paso que le manda correo —le toca
algo, la prueba está disponible, no continúa, se cerró, confirmamos tu retiro— le deja también un
aviso en la campana ligado a su proceso, que suma en `avisosSinLeer` de esa fila y al pulsarlo
abre ese proceso. Lo mismo los recordatorios de la evaluación sin entregar —desde la `V78`, solo
el primero, porque el Perfil Integral no tiene fecha— y de la prueba sin empezar. Desde el
18/11/2026, también «Tienes más tiempo para tu prueba» cuando el equipo le da una fecha nueva para
una prueba que no completó, con el mismo texto que el correo y el WhatsApp. Si el equipo lo movió sin avisarle, no aparece nada. La campana se vuelve a pedir al
abrirla y después de entregar la evaluación, postular o retirarse, sin esperar a recargar la
página.

**El recuadro de espera dice «No tienes que hacer nada.» una sola vez** (13/10/2026). En «Estamos
revisando tu postulación» salía dos veces, porque el texto del momento ya la traía y el recuadro
la añade: ahora la pone solo el recuadro.

### 2.6b Ajustes de avisos: WhatsApp, correo y portal en un solo ajuste (24–25/11/2026, V92 y V93)

En la cabecera del panel de la campana, junto a «Marcar todos como leídos», hay una **tuerca**
(«Ajustes de avisos», con su globito al pasar). Abre una ventana con tres interruptores para
**toda la cuenta**: **WhatsApp** (primero, con la etiqueta «Recomendado»), **Correo** y **En el
portal**. Sustituye a la tarjeta de WhatsApp que llevaba cada proceso, su línea al pie de la
acción y «Dejar de recibir», que ya no existen: WhatsApp vale para todos sus procesos, los de hoy y
los que vengan, y quien ya no quiere saber de un proceso se retira de él. Spec:
`notificaciones-del-candidato`, en `specs/` del backend, con su maqueta.
Lo pintan `src/ui/Campana.tsx` (la tuerca) y `src/ui/notificaciones/Ajustes.tsx` (la ventana), con
`GET /portal/notificaciones`. Solo existe con sesión de candidato, como la campana.

⚠️ **«Mis procesos» no lleva entrada propia a los ajustes, ni línea de estado de WhatsApp, ni
mensaje flotante**, aunque la spec y su maqueta los dibujan: se cambiaron tras la QA del
25/11/2026, antes de publicarse. La entrada es la tuerca, el estado se ve en la ventana y la
invitación es el paso 3 de la guía de la primera vez (abajo). El porqué, en
[BITACORA-2026-11](BITACORA-2026-11.md).

**El puntito verde de la tuerca** sale cuando WhatsApp está disponible y no está encendido
—apagado, sin número, por BAJA o con un número nuevo— y nunca con WhatsApp activo. No lleva texto:
el nombre de la tuerca no cambia.

**Desde el 09/12/2026 (V100) la fila de WhatsApp solo enciende o apaga** (spec
`whatsapp-con-un-interruptor`, en `specs/` del backend). Ya no existen «Te abrimos
WhatsApp. Envía el mensaje…» ni «No nos llegó tu mensaje»: quien se quedó esperando su mensaje
antes de ese día lo ve apagado, con el texto normal, y lo enciende con un clic como cualquiera.

| `whatsapp.estado` | Tuerca | Fila de WhatsApp en la ventana |
|---|---|---|
| `SIN_NUMERO` | Con puntito | Sin interruptor: «Agrega tu celular para recibir avisos por WhatsApp.», el campo y «Guardar» (el mismo guardado que «Mi cuenta»); al guardarlo aparece el interruptor apagado |
| `APAGADO` | Con puntito | Interruptor gris, su número debajo del nombre y el consentimiento: «Al activarlo aceptas recibir por WhatsApp las novedades de tus procesos. Escribe BAJA cuando quieras dejarlo.» (también tras cambiar el número). Por BAJA: «Lo apagaste escribiendo BAJA el 12 nov. Actívalo y vuelves a recibir…» |
| `ACTIVO` | Limpia | Interruptor verde y un recuadro «Te llegan al **+51 987 654 321**» —el número entero, el que recibe los avisos— con «Cambiar número», que lleva al celular de «Mi cuenta». Recién activado, y solo si el bot dice que le mandó la confirmación, encima en verde: «Te mandamos un WhatsApp para confirmarlo.» |

**«¿Tienes dudas?»** es un bloque aparte, bajo los tres canales, con la bruma del azul de acción
de fondo: el título, «Escríbenos por WhatsApp.» y el botón con contorno «Abrir chat ↗», que abre
el chat del bot en otra pestaña con «Hola, tengo una duda sobre mi postulación» ya escrito (en la aplicación de Android se navega y el
sistema se lo da a WhatsApp). **Solo sale con WhatsApp encendido**: ni apagado, ni mientras se
activa, ni con el error, ni sin celular. Escribir ahí no cambia el interruptor; como su número ya
está vinculado, el bot le atiende como postulante.

**En el teléfono** (≤ 30rem) la campana abre una hoja inferior a todo el ancho, con su asa y un
velo detrás; la tuerca mide 44 px. Los ajustes se pintan como la misma hoja, con una flecha
«Volver a tus avisos» en lugar de la ×, que devuelve a la hoja de avisos con el foco en la tuerca.

**Al cerrar** la ventana, el foco vuelve a la tuerca si el panel sigue abierto, o a la campana.
**Al cambiar de ruta** —un aviso, «Cambiar número» o el «atrás» del navegador— el panel y
la ventana se cierran: si no, se quedarían encima del destino con todo lo de debajo inerte.

**Encenderlo es siempre un clic** (desde el 09/12/2026), haya escrito o no alguna vez al bot desde
ese número, también tras escribir BAJA: el interruptor se ve encendido, atenuado y quieto con
«Activando…», y queda activo **sin abrir ningún chat**. Lo que pasa detrás: el backend firma su
consentimiento y le pide al bot que vincule sus procesos vivos; el bot le manda un WhatsApp de
confirmación, como mucho uno cada 24 horas por número, y por eso «Te mandamos un WhatsApp para
confirmarlo» solo sale cuando el bot dice que lo mandó: apagar y volver a encender antes de que
pasen 24 horas no lo repite. **Sin procesos vivos** queda encendido sin mandar nada; su próxima postulación se vincula
sola y, si el bot nunca habló con ese número, lo primero que le llega es esa confirmación. Hasta el
09/12/2026, con un número que nunca había escrito, se abría el chat del bot y quedaba activo solo
cuando enviaba el mensaje.

Si el bot falla, no contesta o no conoce el número: el interruptor vuelve a apagado con «No pudimos
activarlo. Vuelve a intentarlo en un momento.» en rojo, y no cambia nada. **Apagarlo** cierra todos
sus vínculos; volver a encenderlo es con un clic.

⚠️ Nadie comprueba que el número tenga WhatsApp o sea de esa persona: si no lo tiene, queda encendido
y no le llega nada; si es de otra, le llega a ella. Por eso el número va entero con el interruptor
encendido. Detectarlo desde los estados de entrega de Meta quedó para después.

**Correo y En el portal** vienen encendidos. Al apagarlos se dice debajo qué deja de llegar: «No te
llegarán por correo los plazos de tus pruebas. Los verás aquí, en el portal.» y «La campana dejará
de marcar novedades. Tus procesos siguen mostrando su estado.». Los correos de la cuenta (crearla,
recuperar la clave, el borrado) salen siempre. Con la beta apagada (`whatsapp.disponible` falso) no
hay fila de WhatsApp, ni puntito en la tuerca, ni paso 3 en la guía; correo y portal siguen.

**La guía de la primera vez** (V93). La primera vez que una cuenta entra en «Mis procesos» con al
menos una postulación sale una guía de tres pasos con foco sobre la campana (un velo con un agujero
y un anillo azul claro alrededor de lo señalado, y una burbuja con su pico):

1. Foco en la campana: «Aquí te avisamos de todo» / «Cada vez que tu proceso avanza, la campana se
   marca con un número.» [Saltar guía] [Siguiente].
2. La campana se abre y el foco pasa a la tuerca: «Con la tuerca eliges por dónde» / «Enciende o
   apaga cada canal cuando quieras.», con las chapas WhatsApp, Correo y En el portal. [Atrás]
   [Siguiente].
3. «Recibe tus avisos por WhatsApp» / «Y pregúntanos tus dudas. Correo y portal ya están
   encendidos.», el botón verde «Activar WhatsApp» con el consentimiento debajo, y [Atrás]
   [Ahora no]. «Activar WhatsApp» abre los ajustes y lo enciende como el interruptor: un clic, sin
   abrir ningún chat (sin número, abre los ajustes con el foco en el campo del celular).

Variantes: con WhatsApp ya activo, el paso 3 es «Todo listo» / «Te avisamos de todos tus procesos y
puedes escribirnos tus dudas.» con un solo «Entendido». Sin WhatsApp disponible hay solo dos pasos
y el segundo termina en «Entendido». Hasta el 09/12/2026 había una tercera variante, «Termina de
activar WhatsApp» con «Abrir WhatsApp», para quien esperaba enviar su mensaje: se fue con ese
camino.

**Sale una vez por cuenta**, en cualquier dispositivo: «Saltar guía», «Ahora no», «Activar
WhatsApp», «Entendido» o Esc la dan por vista (`POST /portal/notificaciones/guia-vista`, y
`guiaVista` en el GET). Es un diálogo modal: el foco empieza en el botón principal de cada paso, no
sale de la burbuja y al terminar vuelve a la campana. En el teléfono la burbuja va a todo el ancho
bajo la cabecera y, en los pasos 2 y 3, encima de la hoja. Con movimiento reducido el foco cambia de
sitio sin deslizarse. La pide `Procesos.tsx` (`usePedirLaGuiaAlEntrar`) y la pinta la campana
(`src/ui/notificaciones/Guia.tsx`), una sola vez por visita aunque llegue otra respuesta del
servidor.

El mensaje flotante que pedía la spec y su contador (`mensaje` en el GET, `POST …/mensaje-visto`)
están en el backend, pero el portal no los usa.

**Un número, una cuenta.** Un celular que ya usa otra cuenta se rechaza con 409
`TELEFONO_EN_USO`, en el registro, en «Mi cuenta» y en la ventana, y se dice junto al campo: «Ese
número ya está en otra cuenta. Usa otro o entra con esa cuenta.».

### 2.7 Detalle de una postulación
`GET /portal/postulaciones/{uuid}` → el resumen anterior —con sus `etapas` desde la V95— más
`historial`: una lista de `estadoAnterior`, `estadoNuevo`, `fueElSistema`, `ocurridaEn`.

Es historial **real**, no inventado. Se puede pintar como línea de tiempo.

**Acción:** retirarse (`POST .../retiro`). Retirarse ≠ borrar datos: son cosas distintas y hay
que decirlo.

⚠️ **Si la empresa eliminó la vacante (21/09/2026), el proceso deja de verse.** No llega en
«Mis procesos», y abrirlo desde un enlace viejo responde 404: la pantalla dice «Esta vacante ya
no está disponible.» y «La empresa la retiró, así que su proceso dejó de verse aquí. No tienes que
hacer nada», con la vuelta a la lista. El detalle público de esa vacante dice lo mismo en su
título. Quien seguía en carrera recibe en la campana un aviso **sin enlace**, y los avisos que ya
tenía de esa vacante se quedan, también sin enlace.

**Lo mismo en las pantallas de su proceso** (22/09/2026): la prueba del puesto, la evaluación, el
cuestionario técnico y las fechas de la simulación enseñan ese mismo aviso (`VacanteRetirada`, en
`src/ui/Mensajes.tsx`) en lugar de un error y sin ofrecer reintentar. Un 404 de esas pantallas no
basta —en la simulación también es «todavía no elegiste fecha»—, así que se le pregunta a su
proceso, y solo si también responde 404 se dice que la vacante ya no está. **Con la pantalla
abierta desde antes** quien se entera es el botón: un 404 al empezar, responder, subir, entregar o
confirmar fecha vuelve a pedir la pantalla, y si la vacante se eliminó la pantalla entera pasa al
aviso. Si la vacante sigue ahí, ese 404 era otra cosa y se enseña su error normal; en la prueba,
sin cerrar el diálogo. Lo hacen las cuatro con el mismo hook, `usePantallaAbierta`
(`src/paginas/procesos/useVacanteRetirada.ts`).

### 2.8 Evaluación (Perfil Integral) — la pantalla difícil
`GET /portal/evaluacion/{uuid}` → `estado`, `venceEn`, `iniciadaEn`, `terminadaEn`,
`minutosObjetivo`, `total`, `respondidas`, y **todas las preguntas de golpe**.

**Las cifras reales:** el banco v3 tiene 190 ítems en total, pero **cada candidato responde solo
los de su nivel: entre 50 y 85** (85 directivo, 55 coordinación, 50 operativo). No se muestrea y
**no se baraja**: se aplica el banco completo del nivel, en el orden del documento (ese orden
separa los pares de consistencia). **Desde el 10/11/2026 (`V78`) no tiene plazo**: se responde
mientras la vacante esté abierta, y `venceEn` llega vacío. Hasta entonces eran 14 días desde que
postulaba.

⚠️ **El número lo manda el backend en `EvaluacionCandidato.total`.** Nunca una constante: un
examen de 50 y uno de 85 se recorren igual, pero el maquetado no puede dar por hecho ninguno.

**Ocho formatos de respuesta** en el banco, y solo dos son "marca una opción" o "escribe un
texto" (las preguntas propias traen otros cuatro, debajo de la tabla):

| Formato | Cómo se responde | Qué se manda |
|---|---|---|
| `PC` | Una opción | `opcionId` |
| Abierta / `V` | Texto | `texto` |
| `EF-4` | Marca la que **más** y la que **menos** se le parece | `{mas, menos}` |
| `SJT-R` | Califica **cada** opción del 1 al 5 | `{calificaciones}` |
| `SEC` | **Ordena** cinco pasos | `{orden}` |
| `INV` / `DE` | Marca varias (ninguna también es respuesta) | `{marcadas}` |
| `CD` | Rellena N campos, cada uno con su etiqueta | `{campos}` |

Los `CD` traen `casosPedidos` (cuántas casillas) y `campos` (qué pide cada una).

**Las preguntas propias de una vacante** (30/09/2026) se responden en esta misma pantalla, con
cuatro tipos (`src/paginas/evaluacion/Formatos.tsx`):

| Tipo | Cómo se responde | Qué se manda |
|---|---|---|
| `ABIERTA` | Texto | `texto` |
| `OPCION_UNICA` | Una opción, como un `PC` | `opcionId` |
| `OPCION_MULTIPLE` | Casillas, **al menos una**: aquí no marcar nada es no haber respondido, y no hay casilla de «ninguna» como en un `INV` | `{marcadas}` |
| `ESCALA` | Un nivel, de menor a mayor en fila y con los rótulos de los extremos debajo. Con más de cinco niveles, o en un teléfono, pasan a una columna con el rótulo de cada nivel al lado | `opcionId` |

El orden de los niveles es el que manda el servidor: ordenarlos por la letra como texto dejaría
1, 10, 2… 🚫 A esta pantalla no llegan sus puntos, sus criterios ni «qué debe tener una buena
respuesta».

Reglas duras que el maquetado no puede romper:
- **Se puede volver atrás y corregir.** El backend acepta guardar en cualquier orden.
- **Se retoma.** Nadie responde 190 ítems de una sentada: las respuestas vuelven al recargar.
- **Lo escrito no sale de la cola hasta que el servidor confirma**, se reintenta cada 5 s, se
  dice cuántas quedan sin guardar y **no se deja entregar mientras quede alguna**.
- **Una pregunta en blanco está "sin responder", no "guardada".** Ningún indicador fijo.
- Máximo 20 000 caracteres por respuesta (`@Size` del backend).
- El backend **rechaza entregar una evaluación incompleta**.
- 🚫 Nunca viaja al navegador: puntaje de cada opción, lógica interna, dimensión medida.

⚠️ **El Perfil Integral no enseña ningún plazo, ni pone nada en su lugar** (10/11/2026, `V78`).
Dura hasta que la vacante se cierra y el candidato no ve esa fecha, como en los portales de
empleo: la publicación está ahí mientras se pueda responder (`src/paginas/evaluacion/Evaluacion.tsx`).

- **En la portada** desaparece «14 días · para entregarla» y queda solo el dato de los minutos de
  referencia, si los hay. **Si no queda ningún dato, la banda con sus dos líneas no se dibuja**:
  vacía, parecía que faltaba algo.
- **En la barra fija** desaparecen «N días para entregarla», «Se entrega hoy» y la cuenta atrás de
  la última hora. La barra recibe `tiempo={null}` y **no reserva el hueco**: vacío, ocupaba un
  sitio de la fila y desalineaba «Pregunta N de M» (`src/paginas/unaPorPantalla/Marco.tsx`).
- **Si la vacante se cierra con la evaluación abierta**, guardar o entregar recibe un 409 con «La
  vacante se cerró y esta evaluación ya no se puede responder.», y la pantalla lo dice con esas
  palabras: al guardar, la pregunta queda en «No se pudo guardar» y el motivo se enseña aparte;
  al entregar, el error de la entrega dice ese mismo texto.
  Su postulación se cierra con el correo y la campana de siempre. Las reglas, en
  `docs/03-ESTADOS-POSTULACION.md` del backend, «Se cierra la convocatoria».
- Recibe **solo el primer recordatorio** («Aún no has respondido tu evaluación para X»): el de
  «vence el…» no sale, porque no hay fecha.

Del 31/08 al 10/11/2026 los días que quedaban se veían también mientras se respondía —desde el
09/10, en la barra fija—, y en la última hora los sustituía, en rojo, la cuenta atrás de «Queda
poco plazo»; al vencer, la evaluación se cerraba sin entregarse. Nada de eso aplica ya al Perfil
Integral.

**De aquí salen las quejas reales.** Una pregunta por pantalla dejó a un candidato saltando de la
50 a la 10 sin forma de volver, y por eso hoy existen el mapa de preguntas, "siguiente sin
responder" y "volver a la 50". Es el punto donde el candidato se pierde.

**Desde el 09/10/2026 la evaluación y la prueba del editor comparten el marco**
(`src/paginas/unaPorPantalla/`: `useRecorrido` y `Marco`), así que el candidato se mueve igual en
las dos:

- **Barra fija** con el tiempo (en la evaluación, ninguno desde la `V78`), «Pregunta 3 de 8», lo que falta («Te faltan N por terminar» o
  «Todo listo para entregar»), «Ver las N» u «Ocultar el mapa», «Siguiente sin responder»,
  «Volver a la N» —solo después de un salto— y el botón de entregar de cada pantalla. La
  evaluación conserva su barra «N de M respondidas».
- **El mapa**, a la izquierda en escritorio y como hoja desde abajo en el teléfono, ajustada a la
  barra: una casilla por pregunta con tres estados que se distinguen por la forma —**lista**
  rellena, **a medias** con media casilla en diagonal y **sin responder** con borde punteado— y la
  actual con un anillo oscuro. Debajo, la leyenda «Lista · A medias · Sin responder». Cada casilla
  dice su número y su estado al lector de pantalla.
- **«Siguiente sin responder»** da la vuelta al llegar al final; **«Volver a la N»** recuerda el
  primer salto y se olvida al navegar a mano. **«Ir al final» ya no existe.**
- **La posición se apunta por pestaña** (`sessionStorage`): al recargar se vuelve a la misma
  pregunta, y sin dato, a la primera sin responder.
- **El foco va al enunciado** al cambiar de pregunta.
- **Entregar con huecos no entrega**: un aviso en la página dice qué falta y lleva un botón a lo
  primero que falta («Ir a la pregunta N»). La ventana que contaba «Faltan N preguntas» se fue.
- **La doble pulsación no cuenta dos veces**: `useUnaSolaPulsacion` descarta la segunda pulsación
  de una serie que cae sobre otra cosa que la primera —una opción de la pregunta nueva, que es
  más alta—, y el diálogo «Entregar» lleva `aPruebaDeDobleClic` (ver la 2.9).

**Al entregar** (12/10/2026, V72) vuelve siempre al detalle de su proceso, con «Evaluación
entregada. Te avisaremos por correo y en la campana cuando haya novedades.»
(`EVALUACION_ENTREGADA_A_LA_ESPERA`, en `src/dominio/estados.ts`). **Ya no pasa a la prueba en ese
momento**, ni siquiera en una vacante con pase automático: el pase espera a que la IA termine la
nota del Perfil Integral y solo se da si llega a la mínima de la vacante. Si llega, le llegan el
correo y el aviso de la campana, y la prueba aparece en «Mis procesos»; si no, su proceso dice
«Tu perfil está en revisión» hasta que alguien del equipo decida. Por eso el aviso no promete la
prueba.

Del 07/10 al 12/10/2026, con pase automático y prueba montada, el portal saltaba a la portada de
la prueba al entregar («la prueba al instante»); se retiró porque el pase pasó a mirar la nota.
Antes del 07/10 salía «Te avisaremos cuando avance», y muchos cerraban la página y no volvían. Si
dos pestañas entregan a la vez, la segunda recibe un 409 («Esta evaluación ya fue entregada»).

### 2.9 Prueba del puesto — **dos formas incompatibles en una sola pantalla**
`GET /portal/prueba/{uuid}` → `estadoIntento` (`PENDIENTE`|`EN_CURSO`|`ENTREGADA`), `modalidad`,
`iniciadoEn`, `venceEn`, `duracionMinutos`, `enunciado`, `materiales`, `herramientasPermitidas`,
`cambioTexto`, `preguntas[]`, `entregables[]`, desde el 10/10/2026 `totalPreguntas` y desde el
18/11/2026 `fechaConcedidaAMano` (ver «Con su fecha puesta a mano», más abajo).

⚠️ **Antes de «Empezar» no llega el contenido** (decisión del 10/10/2026, «nada antes del
reloj»), en las dos pruebas: `preguntas` llega vacía, y `enunciado`, `materiales`, `consigna` y el
`detalle` de cada entregable, nulos. Sí llegan el tiempo y la modalidad, la fecha límite o los
días, `totalPreguntas`, las herramientas y los entregables con nombre, si son obligatorios,
formato y `posicionDeLaPregunta`. Lo demás llega en la respuesta de `POST …/inicio`. Por eso
**la pantalla previa no puede contar las preguntas con `preguntas.length`** ni saber si hay caso:
lo resuelve `loQueDiceLaPrevia.ts`.

| Forma | Cómo se reconoce | Qué se ve |
|---|---|---|
| **Cuestionario** (vacante Administrador) | `entregables` llega **vacío** (lista, nunca nula) | 20 preguntas y nada más |
| **Reto con entregables** | `entregables` no vacío | Enunciado, materiales, herramientas, preguntas, entregables y el cambio inesperado |

El mismo layout tiene que servir para las dos. Hoy la pantalla pinta secciones que en el
cuestionario quedan vacías.

Reglas:
- **El cronómetro es del servidor.** Sale de `venceEn`, corregido por el desfase de reloj. Empieza
  al confirmar y **no se detiene al cerrar la página** — hay que avisarlo antes de arrancar.
- ⚠️ **`duracionMinutos` y `venceEn` NO son excluyentes** (31/08/2026). Esto es **otro eje**, sin
  relación con las dos formas de arriba: aquella partición es por `entregables`, y esta es por
  cómo se acaba el tiempo — cualquiera de las dos formas puede traer uno de los plazos o los dos.
  Los minutos los trae el instrumento y cuentan desde que se confirma; `venceEn` es el cierre de
  la convocatoria y es el mismo para todos. Cuando llegan los dos **rige el que caiga antes**, y
  lo resuelve el servidor al arrancar el intento. Antes de empezar hay que decir **los dos y
  cuál acorta a cuál**: enseñar solo los minutos deja a quien abre a las 17:40 con cierre a las
  18:00 leyendo noventa minutos cuando tiene veinte. Sin `venceEn` no se inventa ninguna fecha.
- **El cambio inesperado no lo dispara el navegador**: `cambioTexto` llega en nulo hasta que el
  backend decide mostrarlo. La pantalla consulta cada pocos segundos.
- **Los entregables son una lista**, cada uno con `nombre`, `detalle` (solo después de empezar),
  `formato`, `esObligatorio`, `entregado`. Se sube archivo **o** enlace, por rutas distintas.
- Entregar exige todos los obligatorios; la respuesta dice cuántos `faltantes`.
- Misma cola de guardado que la evaluación.
- Hay un minuto de gracia: el backend sigue diciendo `EN_CURSO` aunque `venceEn` ya pasó, porque
  quien cierra el intento es un barrido que corre cada minuto. La pantalla tiene que detectarlo.
- La consigna llega como texto libre con párrafos y direcciones dentro.

**La pantalla previa, en las dos pruebas (10/10/2026).** Es una ficha corta, la misma para la de
plantilla y la del editor (`src/paginas/prueba/FichaPrevia.tsx`), en una sola superficie y sin
tarjetas dentro:

1. **Los datos** —Tiempo, Fecha límite, Preguntas y Archivos (con cuántos son obligatorios)— en
   una fila, y en 2×2 en el teléfono. Lo que no hay no sale.
2. **La condición junto a «Empezar prueba»**, en una fila; en el teléfono, la condición encima y
   el botón a todo el ancho.
3. **«Lo que entregarás»**, sin detalle —el nombre, si es obligatorio, «en la pregunta N» y cómo
   se entrega—, y **las herramientas permitidas**, de consulta.

Los textos de la entradilla, la condición y el diálogo «¿Empezar ahora?» se arman con lo que la
prueba tiene (`loQueDiceLaPrevia.ts`), sin prometer un caso que quizá no hay. La entradilla dice
«El contenido y las preguntas se abren al empezar, y desde ahí corre el tiempo». La condición de
la del editor dice qué hay que completar para entregar; la de plantilla, «Si el tiempo termina, se
entrega lo que hayas guardado.». El diálogo lleva `aPruebaDeDobleClic` y su foco inicial va a
«Aún no»: un doble clic en «Empezar prueba» no arranca el reloj, y uno en «Sí, empezar» manda un
solo `POST /inicio`. **La de plantilla, en curso, sigue toda en vertical.**

**Con su fecha puesta a mano, el tiempo es esa fecha** (18/11/2026). Si el equipo le fijó la fecha
con «El plazo de esta persona» —también si lo hizo después de darle más tiempo—, al empezar el
reloj llega hasta ella y los minutos no cuentan, así que la celda «Tiempo» dice **«Hasta la fecha
límite»** y la de «Fecha límite» añade «hora de Lima»; la entradilla dice «desde ahí tienes hasta la
fecha límite», y la condición y el diálogo hablan de la fecha, no del cronómetro. En los demás
casos sigue «N min · desde que pulses Empezar · o hasta la fecha límite, si llega antes», también
para quien recibió más tiempo sin haberla abierto: su cronómetro arranca al pulsar «Empezar» y la
fecha nueva es solo el tope. Lo decide el servidor en `fechaConcedidaAMano`, con la misma regla con
que arranca el reloj; `loQueDiceLaPrevia.ts` solo lo lee.

**La prueba escrita en el editor de la vacante (01/10/2026).** Es la de toda vacante nueva y entra
por la misma pantalla (`src/paginas/prueba/Prueba.tsx`), con `delEditor: true`; en curso la pinta
`PruebaDelEditor.tsx`. **Desde el 05/10/2026 es una sola prueba**, haya o no entregables:
`cuestionario` sigue llegando, pero la pantalla ya no lo usa y la palabra no sale. **Desde el
09/10/2026 va de una pregunta por pantalla**, con el marco común de la evaluación (ver la 2.8).
Diferencias con la de plantilla:

- **La fecha límite** es `fechaLimite`: la de la vacante, o la suya si se la dieron a mano.
- **Guarda con la cola de la evaluación** (`useColaDeRespuestas`, que expone `reintentando`): lo
  pendiente se reintenta aunque su pregunta no esté en pantalla, y el mapa y lo que falta salen de
  todas las preguntas. Si un guardado falla, la pregunta sale «a medias» con «No se pudo guardar;
  se reintenta». No hay mensajes «Se guarda sola…»; sí el aviso de caracteres cerca del límite.
- **El caso, si existe, va en un lateral a la derecha** con su comienzo recortado y «Leer el caso
  completo», que abre una **vista de lectura**: una ventana ancha, de unos 70 caracteres por línea,
  con el PDF (`ElCaso.tsx`). Un caso corto que cabe entero va entero y sin botón, y los enlaces del
  extracto recortado no reciben Tab. El lateral se oculta con «Ocultar» y vuelve con «Ver el caso»,
  y el foco pasa de uno a otro. Por debajo de 1100 px va plegado encima de la pregunta.
- **El archivo de una pregunta se sube dentro de ella** —«Archivo de esta pregunta: Flujo de
  caja.xlsx · obligatorio»—: lo dice su `preguntaId`. Su recuadro se pone en ámbar **solo después
  de intentar entregar**. Los generales (`preguntaId` nulo) son un paso **«Entregables»** al final
  del mapa, después de la última pregunta.
- **Las preguntas vienen en los cuatro tipos** —abierta, opción única, opción múltiple y escala—,
  con los mismos componentes que la evaluación. Cada una trae sus opciones (id, texto y orden) y
  su número; **nunca puntos, claves, criterios, calificadores ni qué mira cada criterio**. Se
  responde con `texto`, `opcionId` o `marcadas`.
- **No hay cambio inesperado.**
- **Solo se entrega con todas las preguntas respondidas y los entregables obligatorios
  subidos.** Hasta entonces, «Entregar» no entrega: un aviso en la página dice qué falta —«Para
  entregar te falta responder 2 preguntas (la 3 y la 7)»— con un botón a lo primero que falta, en
  el orden de la prueba: una pregunta, el archivo de una pregunta o el paso «Entregables». Un texto
  en blanco no cuenta, y una múltiple necesita al menos una marcada. El servidor lo exige también.
- **Antes de empezar se avisa**, en la condición de la ficha y en el diálogo, de que si el tiempo
  termina con algo pendiente queda sin completar y no se califica.
- **Al vencer**, con todo completo se entrega sola; si falta algo, `estadoIntento` llega
  `NO_COMPLETADA` y la pantalla dice **«Tu tiempo terminó y la prueba quedó sin completar»**, sin
  nada que hacer. Su proceso no cambia de etapa: el equipo lo ve y, desde el 18/11/2026, le da más
  tiempo o lo cierra.
- **Si le dan más tiempo**, le llega el aviso por correo, campana y, si escribió al bot, WhatsApp:
  «Tienes más tiempo para la prueba de {vacante}, hasta el {fecha} (hora de Lima). Entra a Mis
  procesos para continuarla.». La prueba vuelve a `EN_CURSO` con lo que había respondido y subido y
  el reloj cuenta hasta la fecha nueva; si nunca la abrió, vuelve a la pantalla previa, sin ver nada
  antes de «Empezar». Para reabrirla el portal no necesitó cambios: lee el estado de siempre.


### 2.9b Cuestionario técnico — la OTRA forma de esa misma etapa (30/08/2026)

`GET /portal/cuestionario-tecnico/{uuid}` → `estado`, `iniciadaEn`, `terminadaEn`, `venceEn`,
`minutosObjetivo`, `total`, `respondidas`, `preguntas[]`.

**No es una variante de 2.9: es un instrumento distinto, y cada vacante rinde uno.**
La vacante lo dice en `instrumentoEtapaTecnica`, que viaja con la postulación
(`PLANTILLA` | `CUESTIONARIO_TECNICO` | `PRUEBA_PROPIA`). Las vacantes nuevas, desde el
01/10/2026, rinden siempre `PRUEBA_PROPIA` —la de 2.9, escrita en el editor—: este cuestionario
queda para las vacantes de antes.

| | Prueba del puesto (2.9) | Cuestionario técnico |
|---|---|---|
| Qué se entrega | Archivos y enlaces | **Nada: se contesta escribiendo** |
| De dónde salen las preguntas | Una plantilla reutilizable | Escritas por la IA **para esa vacante** |
| Cuándo arranca el reloj | Al confirmar | **Al abrir la prueba** |
| Quién pone la nota de etapa | El equipo, ponderando la rúbrica | El método, sola |

⚠️ **Los dos comparten los mismos estados.** `PRUEBA_TURNO_CANDIDATO` no basta para saber a
qué pantalla llevar a nadie: hace falta el instrumento. Sin ese dato se trata como la prueba de
siempre, que es lo que hacían todas las vacantes.

⚠️ **La pregunta presencial no se le envía.** Para DIRECCION son doce escritas y once rendidas:
la muestra de trabajo se hace en persona.

Reglas:
- **El reloj lo fija la vacante** y arranca al abrir. Antes de empezar se le dice cuánto tendrá.
- **Lo escrito no se da por guardado hasta que el servidor lo confirma**, con la misma cola que
  la evaluación del banco. Una pregunta en blanco está *sin responder*, no «guardada».
- **No se entrega a medias**, y entregar pregunta antes: después ya no se toca.
- **Al entregar se sale de la pantalla** al detalle del proceso, que pasa a decir «Estamos
  calificando tu prueba». Si dos pestañas entregan a la vez, la segunda recibe un 409 («Esta
  evaluación ya fue entregada», 07/10/2026).

### 2.10 Simulación
`GET /portal/simulacion/{uuid}/sesiones` → fechas con `fechaHora`, `duracionMinutos`, `modalidad`,
`lugar`, `enlace`, `plazasLibres`.
`POST .../sesiones/{sesionId}` para elegir.
`GET /portal/simulacion/{uuid}` → la sesión elegida, con sus `tramos` (código, nombre, minuto de
inicio y de fin) y el `enunciado`.

Son **dos pantallas en una ruta**: elegir fecha, y —ya inscrito— la agenda de la sesión.

🚫 No viaja la matriz de información crítica: es justo lo que se espera que el candidato descubra
o pregunte por su cuenta.

⚠️ Las plazas se agotan y las sesiones se cancelan **desde fuera**: la postulación puede volver
sola a `SIMULACION_POR_HABILITAR`. La pantalla tiene que aguantar quedarse sin fechas.

### 2.11 Validación — sin pantalla propia
`VALIDACION_TURNO_CANDIDATO` tiene botón ("Ver detalle") que **lleva al mismo sitio donde ya
está**. No hay endpoint de portal para la validación: ni métricas, ni días restantes, ni el
responsable. El rediseño tiene que decidir qué se enseña aquí en vez de heredar el placeholder.

### 2.12 Decisión ámbar — sin API
`DECISION_TURNO_CANDIDATO` existe en el backend, pero **no hay ninguna ruta en `/api/v1/portal`**
para leer qué evidencia se pide ni para enviarla. Hoy la pantalla explica la situación y remite a
un correo. Es una decisión de producto pendiente: o se pide la ruta al backend, o el diseño asume
que ese contacto se hace fuera del portal.

### 2.13 Privacidad — tres cosas distintas que se confunden
| Acción | Ruta | Qué hace |
|---|---|---|
| Retirar una postulación | `POST /postulaciones/{uuid}/retiro` | Sale de **esa** vacante. No borra datos |
| Retirar futuros contactos | `POST /consentimientos/futuros/retiro` | Sale del radar de talento |
| Pedir borrado de datos | `POST /solicitudes-borrado` | Borra todo |

Se parecen y no son lo mismo. Es un sitio donde el candidato se equivoca si el diseño no las
separa con claridad.

### 2.14 Política de privacidad — pública, y no es la misma pantalla que la de arriba
`/politica-de-privacidad` **solo cuenta**: quién responde por los datos con su RUC y su
domicilio, qué se recoge, para qué, quién más lo ve —los cinco proveedores en una tabla, con lo
que recibe cada uno—, que los datos salen del Perú, cuánto se conservan y cómo se pide el
borrado. La de 2.13 es el panel de acciones y vive dentro de la sesión; esta se lee sin cuenta,
que es lo que exige Google Play.

**El último bloque no lo escribe la pantalla**: son los **tres** textos publicados que sirve
`GET /portal/consentimientos/textos`, enseñados **palabra por palabra**. Un documento que los
resume a mano se desvía del que la gente firma de verdad, y el que vale es el firmado. Si esa
petición falla, lo de arriba se lee igual y abajo se dice que el texto no cargó, con la dirección
para pedirlo — y lo mismo si llega la lista a medias, que es el fallo silencioso: un 200 con un
texto de menos dejaría el bloque con su título y el vacío debajo.

Ese bloque lleva el ancla **`el-texto-que-aceptas`**, que es a donde apuntan los enlaces de las
casillas del registro y la frase de postular: quien pulsa desde ahí no quiere la política entera,
quiere el párrafo que está a punto de firmar.

⚠️ **Con `?vacante={id}` el texto de postular sale con el nombre de esa empresa.** Es lo que
enlaza la pantalla de postular. Sin ese parámetro el mismo texto se enseña con «la empresa que
publica la vacante», que sirve para leerlo en frío, y la pantalla lo dice: es el mismo para todas
y en cada vacante aparece el nombre de la suya.

⚠️ **El número de versión no se enseña, y el versionado sigue intacto.** Cada aceptación queda
amarrada en la base a la versión exacta que se firmó, con su huella — eso es lo que sostiene la
prueba. Pero a quien lee, un «versión 1.0» no le dice nada y lo único que sugiere es que hay
otras versiones que no puede ver. Lo que le importa es el texto, y el texto está entero.

La página también identifica al responsable con **razón social, RUC y domicilio**, y lista a los
encargados uno a uno —DeepSeek, Google, Supabase, Amazon Web Services y Vercel— con lo que recibe
cada uno. Y enumera **las tres cosas que pasan sin que intervenga una persona**, porque la
versión anterior prometía lo contrario y era falso. **Desde la V72 (12/10/2026) dice que solo la
tercera depende de una nota, y nunca para descartar**: el pase a la etapa siguiente se da si la
nota del Perfil Integral llega a la mínima que fijó la empresa, y si no llega una persona revisa
el caso. **Desde la V73 (13/10/2026) dice además** que el celular se pide al crear la cuenta, que
se le escribe sobre sus procesos «por correo, en el portal y, si tú nos escribes primero, por
WhatsApp desde el número de Renaser», y que quien escribe por WhatsApp pasa sus mensajes por **Meta
Platforms**, que puede tratarlos fuera del Perú —una frase junto a la tabla de encargados, no una
fila más—. Es lo mismo que el texto `PLATAFORMA` 1.3 que firman las cuentas nuevas, que conserva
lo de la 1.1 y la 1.2 (`PoliticaPublica.tsx`).

⚠️ **Desde la V78 (10/11/2026) la segunda de las tres dice** «Cierra tu proceso si la vacante se
cierra antes de que termines tu evaluación, o si se te pasa el plazo que tenías para dar una
prueba», porque el Perfil Integral ya no tiene plazo propio. Desde la `V79` (11/11/2026) el texto
firmado dice lo mismo: las cuentas nuevas firman la `PLATAFORMA` 1.3, que la página enseña abajo
palabra por palabra; quien firmó la 1.2 sigue ligado a ella.

### 2.15 Mi perfil · las reseñas de empresas (28/09/2026)

La empresa que contrató a la persona por EX puede dejarle, a partir del primer mes, de 1 a 5
estrellas y una opinión. **No las acepta ni las rechaza**: puede **responder** a cada una y
**reportar** la que incumpla las normas. Las ven también las empresas donde se postula, y **no
cambian ninguna nota**. `GET /portal/resenas` trae la lista entera de una vez; el resumen de la
cabecera viaja con `GET /portal/perfil`.

| Dónde | Qué se ve |
|---|---|
| Cabecera | «★ 4,5 · 3 reseñas» debajo de los años de experiencia, como enlace a la sección. Con una sola, «★ 5,0 · 1 reseña». Sin reseñas visibles la línea no sale |
| Índice «En esta página» | «Reseñas», al final, después de «Enlaces», con cuántas hay. **Sale siempre**, también sin reseñas, para que la persona sepa que existe |
| Sección «Reseñas de empresas» | Al final de la columna principal: la explicación, el resumen —promedio grande, estrellas con medias, y cinco barras de 5★ a 1★— y las **dos más recientes**, con la empresa, «Contratado como [puesto]», la fecha, «Editada» si toca, el texto cortado a 4 líneas con «Leer más», su respuesta debajo y «Responder» y «Reportar». «Ver todas las reseñas (N)» solo con más de dos. Sin ninguna: «Todavía no tienes reseñas…» |
| Ventana «Ver todas» | El mismo resumen, con **las barras pulsables** para filtrar por esas estrellas; chips de estrellas que se combinan —los que están en 0, apagados—; «Empresa» solo si hay reseñas de dos o más; y el orden: más recientes, más antiguas, mejor y peor calificadas. Textos completos. Pie «Se ven X de N» y «Quitar filtros». En el teléfono ocupa la pantalla y los chips se desplazan de lado |

**Una sola ventana, siempre.** «Reportar» y «Responder» son pasos de la misma ventana: desde
«Ver todas» se pasa al paso y se vuelve, y desde la sección la ventana se abre directamente en él.
Al cerrar, el foco vuelve al botón que la abrió.

**Cerrar no tira lo escrito** (05/10/2026). Si el paso tiene texto sin guardar —una respuesta
nueva, una edición distinta de lo publicado o algo en «Cuéntanos más» al reportar; elegir solo el
motivo y los espacios de los extremos no cuentan—, «Volver», Escape, el aspa o tocar fuera no
cierran: el pie de la misma ventana pregunta «¿Descartar lo que escribiste? No se guardará.»,
con el foco en «Seguir escribiendo». Ese botón, o Escape, devuelve al campo con el texto intacto;
«Descartar» hace lo que iba a hacer el cierre —«Volver» desde «Ver todas» vuelve a la lista—.
Sin texto nuevo, tras enviar o en «Esta reseña ya no está disponible», cierra sin preguntar.
Recargar la página o el «atrás» de Android sí lo pierden: quedó fuera.

- **Reportar** pide el motivo —insultos, datos personales o de salud, discriminación, que es falsa
  u otro, que exige contarlo, hasta 500 caracteres— y avisa de que la reseña sigue visible mientras
  se revisa. Enviado, la tarjeta dice «Reportada · en revisión» y el botón desaparece. La reseña
  sigue contando en el promedio: reportar no la esconde.
- **Responder** pide «Tu respuesta», de 30 a 500 caracteres con su contador, y avisa de que la
  verán las empresas donde se postule. Publicada, sale debajo de la reseña como «Tu respuesta»,
  cortada a 3 líneas en la sección y entera en la ventana. Durante 30 días lleva «Editar» y
  «Borrar»; borrarla deja volver a responder. Si la plataforma la oculta, se ve atenuada con la
  nota y ya no se puede cambiar ni volver a responder.

⚠️ **Lo que puede cambiar con el paso abierto lo decide el servidor**: si la empresa borró la
reseña o la plataforma la ocultó, la ventana dice «Esta reseña ya no está disponible»; si venció el
plazo, «Ya no se puede cambiar». En los dos casos la sección se refresca. Si la sección no carga,
dice «No pudimos cargar las reseñas» con «Reintentar», y el resto del perfil sigue funcionando.

**La campana suma cuatro avisos**, sin correo, que llevan a `/perfil#resenas`: la empresa le dejó
una reseña; la empresa editó una que ya había respondido, con la fecha hasta la que puede revisar
su respuesta; se revisó su reporte —se ocultó o se mantuvo—; y la plataforma ocultó su respuesta.

La **descarga de mis datos** lleva sus reseñas, sus respuestas y sus reportes con el resultado.

### 2.16 Mi perfil · los logros clave (09/10/2026)

Hasta tres frases cortas con lo que la persona ha conseguido —«Reduje de 10 a 4 días el cierre
contable»—, para que quien decide vea de un vistazo por qué contratarla. **Las escribe solo ella**:
la lectura del currículum no las propone ni las toca, y ninguna IA las lee. Viajan en `logros` con
`GET /portal/perfil` y se guardan con el resto de «Acerca de ti».

| Dónde | Qué se ve |
|---|---|
| Cabecera | El rótulo «Logros clave» y la lista numerada, debajo de las señas y de la línea de reseñas y antes de los enlaces. Cada logro ocupa **como mucho dos líneas** y, si no cabe, termina en «…»; el lector de pantalla lo lee entero. En el teléfono va debajo de la foto, a todo el ancho de la tarjeta |
| «Acerca de ti» | Los mismos, con el mismo rótulo, número y orden, entre el texto de «En pocas palabras» y «Lo que sabes hacer». Aquí van **enteros** |
| «Acerca de ti» → «Editar lo tuyo» | Debajo de «En pocas palabras», el bloque «Tus logros clave» con la ayuda «Hasta tres resultados por los que deberían contratarte…» y tres cajas de una línea, numeradas y opcionales. Cada caja corta en 100 caracteres lo que se teclea o se pega y, pasado el 80 %, enseña «81 de 100 caracteres», como «En pocas palabras». Al volver a editar vienen con lo guardado |

**Sin logros no sale nada** en ninguno de los dos sitios: ni rótulo ni hueco. Con alguno, «Acerca
de ti» ya no cuenta como vacía y deja de enseñar el aviso «Cuéntale al equipo…».

Al guardar solo cuentan las cajas con algo, **en su orden**: llenar la 1 y la 3 las deja como 1 y
2. Los saltos de línea pegados pasan a ser espacios. Vaciar las tres y guardar los borra.

**El mismo rótulo, la misma numeración y el mismo orden en los dos sitios, a propósito**: «Acerca
de ti» dejó de repetir el titular y las señas porque la segunda aparición parecía otro dato, y los
logros tienen que leerse como uno solo. Nada en índigo, ni el número.

⚠️ **El guardado de «Acerca de ti» manda siempre `logros`, también vacío.** Para el backend, la
lista vacía es «bórralos» y el campo ausente, «no los toques». La app de Android compilada antes
de este cambio no lo manda, y por eso sus guardados no los borran.

La **descarga de mis datos** los lleva. El panel los recibe con el perfil del candidato, pero
ninguna pantalla del panel los pinta todavía. **El medidor «Tu perfil N %» no los cuenta**: ver
[PENDIENTES](PENDIENTES.md).

### 2.17 Mi cuenta · el celular (13/10/2026)

«Mi cuenta» lleva a `/perfil`, y el celular va en un bloque propio, **«Tu cuenta»**, justo encima
del pie de la página: es un dato de la cuenta y no del perfil que ven las empresas
(`src/paginas/perfil/MiCelular.tsx`). Lo lee de `GET /portal/auth/sesion`, que trae `telefono`.

| Caso | Qué se ve |
|---|---|
| Con celular | «Celular: **+51 987 654 321**» y «Cambiar» |
| Sin celular (cuenta anterior al 13/10/2026) | «Celular: todavía no lo has dado» y «Añadir». No se le obliga a darlo |
| Editando | El campo «Celular (WhatsApp)» con el +51 dibujado y el número de ahora sin él, ya con su forma («987 654 321») y la máscara activa; uno de otro país, entero con su «+» y sin el +51 (12/11/2026). La misma regla y los mismos mensajes que el registro (2.3), «Guardar» y «Cancelar» |

Debajo, siempre: «Es el número desde el que nos escribes por WhatsApp. Si lo cambias, dejas de
recibir las novedades en el anterior.». **Es literal**: `PUT /portal/cuenta/telefono` cierra los
vínculos de WhatsApp del número anterior, se lo cuenta al bot y apaga WhatsApp en «Ajustes de avisos»
(V92): el número nuevo se comprueba con un mensaje. Uno que ya usa otra cuenta se rechaza junto al
campo con «Ese número ya está en otra cuenta. Usa otro o entra con esa cuenta.».

**`/perfil#celular` llega con el campo ya abierto** y el foco dentro. Es a donde lleva «Cámbialo
en Mi cuenta» de la ventana «Ajustes de avisos» (`rutas.celularDeLaCuenta`). El ancla no la puede
resolver el armazón, porque al navegar el perfil todavía se está cargando: la resuelve el bloque
en cuanto sabe el número, y «Cancelar» no lo vuelve a abrir.

---

## 3. Qué es público y qué no (frontera del backend)

`ConfiguracionSeguridad` deja abierto **sin token**: `GET /portal/vacantes/**`,
`GET /portal/consentimientos/textos`, `POST /portal/cuentas`, `POST /portal/auth/login`,
`POST /portal/auth/acceso`, y desde el 22/09/2026 `POST /portal/auth/recuperacion` y
`POST /portal/auth/restablecer`, y desde el 16/11/2026 `GET /portal/empresas/**` —el perfil
público de cada empresa y su logo y portada—. A esa lista se suma `GET /portal/catalogos/ubigeo`, que se pide sin
token desde crear cuenta (01/09/2026) — los otros dos catálogos del portal, niveles educativos y
de idioma, sí van con token porque solo se usan dentro del perfil. **Todo lo demás exige token de
candidato.**

Traducido al layout: se puede navegar vacantes, leer una ficha completa, abrir el perfil de una
empresa y leer los textos legales sin cuenta. Cualquier cosa del proceso propio exige entrar.

Y una regla de errores que afecta a lo que se pinta: **404 también significa "esto no es tuyo"**.
La evaluación y la prueba nunca responden 403 a propósito — decirlo ya confirmaría que existe.

Única excepción: las tres rutas de **simulación** sí exigen el permiso `elegir_sesion_simulacion`,
que la semilla `V18` da al rol `CANDIDATO` con alcance `PROPIO`. Con la base bien sembrada nunca
falla, pero el 403 es posible y las pantallas de simulación deberían saber pintarlo.

---

## 4. Lo que hay que arreglar en el rediseño

| # | Problema de hoy | Por qué importa |
|---|---|---|
| 1 | 13 estados de espera se pintan igual que las 5 acciones | El candidato no sabe si tiene algo que hacer. En el camino B, la **primera** pantalla tras postular ya es una espera |
| 2 | 50–85 ítems, una pregunta por pantalla, sin vista de conjunto natural | Es la queja real que ya llegó |
| 3 | La prueba tiene dos formas y un solo layout | En el cuestionario sobran secciones vacías |
| 4 | Validación y Decisión con botones que no llevan a nada | Prometen una acción que no existe |
| 5 | Tres acciones de privacidad que suenan iguales | Riesgo de borrar datos por error |
| 6 | "Te avisaremos por correo" | ⚠️ El correo sale con `transporte: log` **por defecto**: hoy no sale. Es una promesa que el sistema puede no cumplir. Desde el 07/10/2026 el texto dice «por correo y en la campana», y la campana sí recibe cada cambio de etapa; que el correo llegue en producción **falta comprobarlo** |
| 7 | El saludo depende de un nombre que puede no existir | **Resuelto**: al entrar, el portal pide `GET /auth/sesion` (`quienSoy`), que trae el nombre, también desde otro navegador |
| 8 | Consentimientos con poco sitio | **Resuelto de otra manera** (15/09/2026): el texto ya no se pinta dentro del formulario. Las casillas llevan un título corto y un enlace a la política, que los enseña enteros. Lo que hay que vigilar ahora es el enlace: si se rompe, el consentimiento deja de estar informado |

---

## 5. Estado del portal actual (qué se conserva y qué se tira)

**Lo único que sobrevive como archivo:** el nombre **EX** y el **logotipo**
(`src/ui/Marca.tsx`) — entonces, la palabra EX con la hormiga dentro de la X, incluida la
variante en champagne; desde el 28/09/2026 es otro dibujo, ver [DESIGN.md](../DESIGN.md) › El
logotipo. Todo lo demás se puede borrar: CSS, páginas, armazón, capa de datos, componentes.

**Pero cinco comportamientos hay que reimplementar**, cada uno porque saltarlo ya costó un fallo
real. Los archivos pueden morir; estas reglas no:

| Regla que el rediseño hereda | Por qué |
|---|---|
| **Una sola fuente para los 18 estados** | Si cada pantalla decide qué enseñar, añadir un estado obliga a tocarlas todas |
| **La hora la manda el servidor** | El cronómetro sale de `venceEn` menos el desfase de reloj. Si cuenta el navegador, se falsea cambiando la hora del equipo |
| **Lo escrito no sale de la cola hasta que el servidor confirma** | Se validó con uno de cada cinco guardados cayendo: antes se perdían 4 de 20 respuestas, después llegaban las 20 |
| **Ningún indicador fijo de "guardado"** | Tiene que salir de comparar con el servidor. Y en blanco es "sin responder", no "guardada" |
| **Las 8 formas de respuesta del banco v3** | La forma exacta de lo que se envía la valida el backend (`ValidadorDetalleV3`) y responde 400 si no cuadra |

Dos trampas técnicas que también hay que respetar aunque se reescriba todo: los errores del
backend llegan como `application/problem+json` (comprobar con `includes('json')`, no
`'application/json'`, o se pierde el mensaje del servidor), y hay que mirar el **estado** de la
respuesta antes que el cuerpo.

**Modo claro, y ya no hay nada que limpiar.** ~~`src/app/Tema.tsx`~~, ~~`ProveedorTema`~~, el
bloque `html[data-theme="dark"]` y ~~`variables.css`~~ **se borraron**; `index.html` abre en
claro. El champagne `#816220` que aquí se citaba tampoco existe: el mundo visual se sustituyó
cuatro veces desde entonces y hoy es «Northstar» —papel casi blanco, tinta casi negra y un solo
azul `#1E3A8A` para la acción y para «te toca a ti»—. Ver [DESIGN.md](../DESIGN.md).

⚠️ **Lo que sigue vigente de este documento es el contrato de datos**: los dieciocho estados,
qué ve el candidato en cada uno y de quién se espera algo. Eso sale del backend y no ha
cambiado. Lo que dice de color o de archivos de tema está viejo y se deja tachado a propósito,
para que nadie lo reimplemente.

---

## 6. Propuesta: en qué deberían diferenciarse las 3 variaciones

El layout de la portada o del formulario de registro tiene poco margen. Donde de verdad se decide
si el candidato se pierde es en dos sitios, y ahí deberían separarse las variaciones:

1. **Cómo se recorren los 50–85 ítems** de la evaluación: una por pantalla con mapa · por bloques
   agrupados · lista con progreso fijo.
2. **Cómo el centro del portal separa "te toca a ti" de las 13 esperas**: panel destacado ·
   bandeja de tareas · línea de tiempo del proceso.
3. **Qué se le enseña a quien no tiene nada que hacer** (camino B, y las 13 esperas en general):
   una espera puede ser una pantalla vacía con un mensaje, o el sitio donde se le cuenta qué viene
   después y cómo prepararse.

Si las tres variaciones solo cambian dónde va la cabecera, no responden a la pregunta que
importa.
