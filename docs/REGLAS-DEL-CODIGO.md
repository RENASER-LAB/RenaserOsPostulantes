# Reglas del código

Lo que se lee **antes de tocar código**: los comportamientos que no se reescriben, las trampas
que ya costaron un fallo y las convenciones de escritura.

---

## Controles compartidos de Despegue

- `data-despegue` delimita el portal y las entradas del equipo. Revisa también
  el panel privado al tocar `piezas.module.css`, los campos o los diálogos.
  [DESIGN.md](../DESIGN.md) recoge las medidas, colores y comportamientos.
- Los controles fijos que ocupen espacio de lectura se identifican con
  `data-pegada-arriba` o `data-pegada-abajo`. Para el primer error se usa
  `enfocarSinTapar`. Prueba una ventana baja y navegación en ambos sentidos.
- Evita aplicar `transform` a antecesores de elementos fijos. Una transformación
  temporal en la cabecera ancla la hoja de avisos a la propia barra. El grupo
  de acciones y la ventana lateral usan transiciones de opacidad.
- Las ilustraciones de fondo son decorativas. Mantén títulos, estados y acciones
  en HTML, y verifica la misma tarea con movimiento reducido.

## Reglas que el código nuevo hereda

Los archivos se pueden reescribir enteros. Estos comportamientos no: cada uno costó un fallo
real. Hoy viven en `src/dominio/estados.ts`, `src/dominio/reloj.ts` y `src/api/cliente.ts`,
que conviene leer antes de tirarlos.

**Una sola fuente para los 18 estados.** El backend manda un estado con nombre
(`PRUEBA_TURNO_CANDIDATO`, `PERFIL_CALIFICANDO`…) y un solo archivo traduce cada uno a lo que
ve el candidato: etapa, título, ayuda y botón. Ninguna pantalla sabe qué estados existen. Si
el backend añade uno, se toca ahí y en ningún otro sitio. La regla que lo ordena: si acaba en
`TURNO_CANDIDATO` hay botón; si acaba en `CALIFICANDO`, `POR_HABILITAR` o `POR_CONFIRMAR`,
solo se informa y se espera. ⚠️ **En la etapa de la prueba el estado no basta** (01/10/2026): la
prueba del editor que venció con algo pendiente deja la postulación en `PRUEBA_TURNO_CANDIDATO`
sin nada que hacer. Por eso «le toca» se pregunta con la postulación entera
—`leTocaAlCandidatoEn`, y `momentoDeLaEtapa` con `pruebaSinCompletar`—, no con
`leTocaAlCandidato(estado)` suelto.

⚠️ **Los títulos y ayudas de `MOMENTOS` tienen un gemelo en el backend** (13/10/2026):
`TextosDelMomento`, que es lo que el bot de WhatsApp le dice al candidato. Los dos están amarrados
a un contrato igual en los dos repositorios —`src/dominio/textosDelMomento.json` aquí,
`docs/contratos/textos-del-momento.json` allí—, y `estados.test.ts` falla si `MOMENTOS` no
coincide. **Cambiar un texto es cambiarlo en los dos repositorios**, o la pantalla y el bot dirán
cosas distintas. La ayuda de un momento de espera **no lleva «No tienes que hacer nada.»**: la
añade el recuadro de espera.

**Un celular se valida con `src/dominio/celular.ts`** (13/10/2026), en el registro, en «Mi
cuenta», en la ventana «Ajustes de avisos» (hasta la V92, en la tarjeta de WhatsApp de cada
proceso) y, desde el 12/11/2026, en la ficha del colaborador del panel,
donde vacío vale. Es copia de `Celular` del backend, con el mismo mensaje: si las dos reglas se
separan, el formulario deja pasar un número que la API rechaza. Están amarradas a un contrato
igual en los dos repositorios —`src/dominio/celularCasos.json` aquí,
`docs/contratos/celular-casos.json` allí—, y `celular.test.ts` y `CelularTest` fallan si no dan
lo mismo para cada caso. **Cambiar la regla es cambiarla en los dos y añadir el caso al
contrato.** Por eso `celular.ts` quita las puntas como `String.trim()` de Java y solo los
separadores de Java (espacio, tabulador, espacio duro, guion, punto y paréntesis): un `\s` o el
`trim()` de JavaScript dejaban pasar lo que la API rechaza. El portal manda lo escrito; quien lo
guarda en E.164 es el backend.

**Un campo de celular es `CampoCelular`** (`src/ui/campos/CampoCelular.tsx`, 12/11/2026), no
`Campo` con `prefijo`. Lleva la máscara de `mascaraCelular.ts` —funciones puras: solo impiden
escribirlo mal— y no sustituye a la regla: el formulario sigue validando al enviar con
`comoE164`, porque un número a medias o uno que no empieza por 9 se escriben. Con `antiguo`
enseña tal cual, sin máscara ni «+51», un celular guardado antes de la regla, y lo enmascara en
cuanto se toca. ⚠️ **El cursor se coloca en el mismo evento**: el componente escribe en el
`<input>` el valor ya enmascarado antes de que React pinte; si se deja a React, el cursor salta al
final a mitad de escribir.

**Lo que se puede escribir en «Qué buscar en el CV» lo decide `src/panel/vacantes/reglasQueBuscar.ts`**
(13/11/2026): vacías, repetidas, el tope de seis líneas y de 200 caracteres, y lo que no se puede
buscar —edad, sexo, estado civil, hijos, salud, religión u origen—. Es copia de
`ReglasQueBuscarEnElCv` del backend, con las mismas palabras y el mismo mensaje: si se separan, el
formulario deja guardar algo que la API rechaza con 400, o al revés. **No hay contrato que las
amarre**: cada una tiene sus pruebas (`reglasQueBuscar.test.ts` aquí, `ReglasQueBuscarEnElCvTest`
allí). **Es una lista cerrada** (decisión de alcance del 13/11/2026): cubre las formas acordadas, y
otras como «Madres de familia», «Entre 18 y 35» o «Testigo de Jehová» pasan; están en
`DEFECTOS-CONOCIDOS.md` del backend, el 20. Añadir una forma es añadirla en los dos, con su caso en
las dos pruebas.

**Una columna de criterio se identifica por su `clave`, no por su nombre** (01/10/2026). Con
criterios escritos por cada vacante hay muchos «Comunicación», y agrupar por nombre —como hacía la
tabla hasta entonces— juntaría en una columna notas de criterios distintos. El servidor manda `clave` (`prueba:<id>`, `banco:<id>`) y el
panel la lee con `claveDeLaNota` y `claveDelCriterio` (`src/panel/vacantes/ranking.ts`); el nombre
solo vale para los criterios de siempre, que no la traen.

**La hora la manda el servidor.** El cronómetro de la prueba no cuenta hacia atrás desde un
número: recalcula cuánto falta hasta la hora de vencimiento del backend, descontando el
desfase entre relojes (sale de la cabecera `Date` de cada respuesta). Cambiar la hora del
equipo no lo mueve.

**Una sola puerta al backend.** Un módulo pone el token, convierte los errores HTTP en algo
que la pantalla pueda enseñar, apunta la hora del servidor y cierra la sesión sola cuando un
401 revela que el token ya no vale.

**`grupoPrioridad` nunca se pinta en el portal.** Llega en la respuesta de las postulaciones del
candidato, pero es la clasificación interna del equipo y nadie tiene que enterarse por su propio
portal de en qué casilla lo pusieron. **En el panel sí se pinta**, en cada fila del ranking de «Perfil integral»: ahí
quien mira es el dueño de esa clasificación. La regla se lee sobre la sesión del candidato, y lo
que no puede pasar es que el dato cruce de una cara a la otra.

**Una pantalla del candidato que se queda abierta pasa sus fallos de escritura por
`usePantallaAbierta`** (`src/paginas/procesos/useVacanteRetirada.ts`, 22/09/2026). Si la empresa
elimina la vacante con la pantalla abierta, quien se entera es el botón: empezar, responder, subir
o entregar reciben un 404. El `onError` de cada escritura llama a `siSeCerroLaPuerta`, que vuelve
a pedir la pantalla —la simulación ya la pedía de nuevo al fallar «Confirmar asistencia»—, y el
error se enseña solo si `seEnsena` lo deja: mientras se comprueba se calla, y si la vacante se
eliminó la pantalla entera pasa a `VacanteRetirada`. Hoy lo usan la
prueba, la evaluación, el cuestionario técnico y la simulación; la evaluación se tragaba ese 404 y
el cuestionario enseñaba el texto crudo del servidor, porque cada una lo resolvía a su manera.
Una pantalla nueva de ese tipo entra por aquí.

**Nada antes del reloj** (10/10/2026). Antes de «Empezar», la prueba del puesto llega del backend
sin preguntas, sin caso, sin materiales, sin consigna y sin el detalle de los entregables: el
caso se lee dentro del reloj, en la prueba del editor y en la de plantilla. La pantalla previa
**no cuenta las preguntas con `preguntas.length`** —usa `totalPreguntas`, en
`cuantasPreguntas`— ni da por hecho que haya caso o materiales: sus textos los arma
`src/paginas/prueba/loQueDiceLaPrevia.ts` con lo que sí se sabe. Y aunque un backend anterior
todavía mande las preguntas, la ficha previa no las enseña: es una decisión de producto, no un
hueco de la API.

**Las ocho formas de respuesta del banco v3.** `PC`, abierta/`V`, `EF-4`, `SJT-R`, `SEC`,
`INV`, `DE` y `CD`. La forma exacta de lo que se envía la valida el backend y responde 400 si
no cuadra.

---

## Trampas que ya costaron un fallo

No las reintroduzcas, aunque se reescriba todo.

**`useEffect` con cuerpo corto.** `useEffect(() => window.scrollTo(0, 0), [ruta])` devuelve lo
que devuelva `scrollTo`, y React se lo queda como función de limpieza. Al desmontar intenta
llamarlo y lanza `destroy is not a function`, que se lleva el árbol entero: página en negro.
Siempre cuerpo entre llaves salvo que devuelvas limpieza a propósito.

**Cancelar el guardado con retardo en la limpieza.** El efecto que guardaba el texto de la
evaluación cancelaba el envío al desmontarse, y como dependía de la pregunta, cambiar de
pregunta lo cancelaba. Quien escribía y pulsaba «Siguiente» rápido perdía la respuesta.

**Dar por guardado lo que solo se ha enviado.** Esa corrección no bastó: lo pendiente se
borraba al mandarlo, así que un guardado que fallaba —un 500, una red que parpadea— se perdía
igual. El candidato llegaba al final con «16 de 20 respondidas» sin saber cuáles faltaban.
**Lo escrito no sale de la cola hasta que el servidor lo confirma**, se reintenta solo cada
cinco segundos, se dice cuántas están sin guardar y no se deja entregar mientras quede
alguna. Vale para la evaluación y para la prueba.

**Indicadores que mienten.** Ese mismo sitio ponía «Respuesta guardada» siempre, porque era
texto fijo. Si un indicador dice que algo está a salvo, tiene que salir de comparar con lo
que hay en el servidor. Y una pregunta en blanco no está «guardada»: está **sin responder**,
que es otra cosa.

**Creer que el backend habla `application/json`.** No: Spring devuelve sus errores como
`application/problem+json`. Comprobar el tipo con `includes('application/json')` da falso
sobre ese, así que **todos** los errores se leían con `.text()` y su explicación se perdía.
Meses sin poder diagnosticar nada. Se comprueba con `includes('json')`.

**Límites del backend que el portal no conoce.** El texto de una respuesta tiene un
`@Size(max = 20_000)`. Si el portal deja escribir más, el guardado rebota y la respuesta no
llega.

**Mirar el cuerpo antes que el estado.** Un 500 vacío se colaba como éxito. Primero el
estado, después el cuerpo.

**Leer una fecha `YYYY-MM-DD` con `new Date(...)`.** Es la medianoche UTC, que en Lima (UTC-5)
todavía es el día anterior: `new Date('2024-10-01').getMonth()` da septiembre. En la trayectoria
del perfil, `mesesDelTramo` y `huecoEntre` contaban un mes de más o de menos frente a lo que
pintaba `mesYAno` (corregido el 01/10/2026). Una fecha sin hora se lee de la propia cadena, como
hace `src/paginas/perfil/textos.ts`.

**`<button>` sin `type`.** Por defecto es de envío. Dentro de un formulario, lo envía.

**Llevar el foco a un campo con error con `.focus()` a secas.** El navegador lo deja contra el
borde de arriba, debajo de la cabecera fija, y la etiqueta queda tapada (visto en la revisión del
celular, 12/11/2026). Se usa `enfocarPrimerCampoConError()` o `enfocarSinTapar(campo)`; el
detalle, en [MAPA-DEL-CODIGO](MAPA-DEL-CODIGO.md), «Dependencias».

**Retocar una pieza compartida desde la misma clase no hace nada.** Si una clase trae un botón
de `piezas.module.css` con `composes`, una regla sobre esa misma clase que cambie `display`,
`padding` o `font-size` pierde: en la hoja construida la pieza se escribe **después**, y a igual
especificidad manda la última. Así el botón «Más» del ranking se veía en escritorio, donde no
abre nada. La salida es escribir el retoque con el contenedor delante (`.filaFiltros .mas`), que
pesa más, no `!important`. ⚠️ En el código hay hoy unas 23 reglas así que el navegador ignora;
no se han tocado.

**Si el retoque es esconder o enseñar la pieza según el ancho, va como variante con nombre en la
hoja compartida**, no como `composes` más `display` en la hoja de la pantalla. Es
`.secundarioDelTelefono` en `piezas.module.css`: compone `secundario`, lo esconde, y hasta 640 px
lo enseña; la pantalla compone esa variante y nada más. Ahí la regla de `display` y la pieza
están en la misma hoja, y gana la que va después. Pasó con «Filtrar (n)» de `/vacantes`
(25/09/2026): su `display: none` perdía contra `.secundario` y el botón salía en escritorio,
junto a los filtros ya abiertos. Desde el 16/11/2026 hay una segunda, **`.secundarioSinLateral`**:
la misma idea, visible por debajo de 1280 px, para el botón que abre una columna lateral cuando no
cabe al lado —«Vista previa» de «Perfil de la empresa»—. Pasó lo mismo: el botón salía desde 1280
px junto a la vista previa ya abierta.

**El reproductor de video lleva los permisos que necesita y ni uno más** (16/11/2026,
`src/ui/presentacion/RecuadroDeVideo.tsx`). No carga nada de YouTube ni de Vimeo hasta que se
pulsa, y entonces monta el `<iframe>` con la dirección **reconstruida a partir del servicio, el
identificador y la clave** que da el backend, nunca copiando el enlace guardado. Va sin cookies
de seguimiento (`youtube-nocookie.com`, `dnt=1` en Vimeo) y con
`allow="autoplay; fullscreen; picture-in-picture; encrypted-media"`: sin `encrypted-media`, el
de Vimeo carga pero se queda en negro en 00:00. El `referrerPolicy` es
`strict-origin-when-cross-origin` y **no** `no-referrer`: YouTube exige saber desde qué página se
reproduce y, sin eso, enseña un error. Hoy el portal no declara política de seguridad de
contenidos; si algún día la declara, `frame-src` debe admitir solo
`https://www.youtube-nocookie.com` y `https://player.vimeo.com`. Los enlaces de la empresa (web y
redes) se vuelven a comprobar al pintarlos: lo que no sea `http` o `https` no se pinta.

**`whileTap` de `motion` convierte en parada de Tab lo que no es un control.** Le pone
`tabindex="0"` a todo elemento con gesto de pulsar que no sea botón, campo o enlace y no traiga
`tabindex` propio. Una tarjeta con `<motion.article whileTap>` y un enlace dentro eran **dos
paradas**: el `<article>`, sin nombre y donde Enter no hacía nada, y después su enlace. Por eso
`TarjetaQueResponde` (`src/ui/movimiento.tsx`) lleva `tabIndex={-1}`: la única parada es el
enlace, y el toque sigue hundiendo la tarjeta. Cualquier superficie nueva con `whileTap` necesita
lo mismo.

**Leer en un efecto adónde devolver el foco del `Modal`.** Los efectos corren de dentro hacia
fuera: un contenido que enfoca su primer campo al montarse —los pasos de reportar y de responder
de las reseñas, 28/09/2026— ya se había llevado el foco cuando el efecto del `Modal` apuntaba «el
que lo tenía antes». Guardaba ese campo, al cerrar lo devolvía a un control que ya no existía, y
el foco caía en `<body>`. Por eso `src/ui/Modal.tsx` **apunta adónde volver al pintar la
apertura**, como estado —no como ref ni en el efecto—, cuando el foco sigue en el botón que la
abrió. Y **respeta el foco que el contenido ya puso dentro**: el aspa de la cabecera solo se
enfoca si nada de dentro lo pidió. Esto va además del `onCerrar` por ref, que es lo que dejaba
escribir una sola letra (11/09/2026).

**Un solo `Modal` abierto a la vez.** Su título lleva un `id` fijo (`titulo-modal`) y no admite
dos. Lo que en otra interfaz sería una segunda ventana encima —reportar o responder desde «Ver
todas las reseñas»— es un paso dentro de la misma ventana. Por lo mismo, la pregunta de descartar
un borrador va en el pie de la ventana abierta, no en otra.

**El borrador se avisa en el `onChange` y el cierre lo lee de un ref** (05/10/2026). `onCerrar`
del `Modal` recibe por dónde se cerró (`escape`, `aspa`, `fondo`, `pie`): con la pregunta a la
vista, Escape la quita y el aspa y el fondo no hacen nada. Los pasos de las reseñas lo resuelven
con `useBorradorDeLaVentana` y `useAvisoDeBorrador` (`src/ui/resenas/ganchos.ts`). Con el aviso
en un efecto y el cierre leyendo el estado, escribir y pulsar Escape en seguida encontraba la
ventana «sin borrador» y cerraba sin preguntar, porque el `Modal` llama al `onCerrar` del último
pintado. Otra ventana que pregunte antes de descartar necesita lo mismo.

**Un doble clic que cae en lo que acaba de aparecer** (QA, 09-10/10/2026). La primera pulsación
cambia la pantalla y la segunda cae en lo que haya quedado debajo del puntero. En el examen,
«Siguiente» cambiaba de pregunta y la segunda pulsación marcaba una opción de la pregunta nueva
sin haberla visto. En «Empezar prueba» abría «¿Empezar ahora?» y la segunda caía en el fondo, que
lo cerraba, o en el teléfono en «Sí, empezar», que arrancaba el reloj. Dos salidas, y ninguna se
quita:

- **Un `Modal` que se abre desde un botón y puede decidir algo lleva `aPruebaDeDobleClic`.** Ignora
  la continuación de la serie que lo abrió (`detail > 1`) y toda pulsación que empiece en los
  primeros 500 ms, con un escudo transparente de 550 ms; el teclado y Escape van al instante. Hoy
  lo llevan «¿Empezar ahora?», los «Entregar» de la prueba de plantilla, la del editor y la
  evaluación, la vista de lectura del caso y, en el panel, `PesosDeLaDecision`. Si además arranca algo que no se deshace, su foco
  inicial va a la opción que no hace nada: el de «¿Empezar ahora?» va a «Aún no».
- **Una pantalla que cambia de contenido bajo el puntero** usa `useUnaSolaPulsacion`
  (`src/paginas/unaPorPantalla/useRecorrido.ts`): la segunda pulsación de una serie que cae sobre
  otra cosa que la primera se descarta entera.

---

## La marca de obligatorio es una sola, y la decide el esquema

Vale para los tres campos compartidos que la aceptan —`Campo`, `Seleccion` y `Consentimiento`—,
y se escribió una vez para que ningún formulario la invente otra vez.

**Un asterisco pegado al nombre del campo.** Va con `aria-hidden`, porque un `*` a solas se oye
como «asterisco» o no se oye, y detrás viaja la palabra «obligatorio» escondida a la vista,
**dentro de la misma etiqueta**, para que entre en el nombre del campo: lo que se anuncia al
llegar es «Ciudad obligatorio». El estado de verdad lo dice `aria-required` en el control, que es
otra cosa que el nombre.

**Qué campos la llevan sale del esquema de `zod` que valida el formulario**, preguntando a cada
uno si su valor vacío pasa la validación —`''` en el texto, `false` en las casillas—. Una lista
escrita aparte envejece sola: el día que una validación se afloje, la pantalla seguiría marcando
lo de antes, y un asterisco que miente es peor que ninguno.

**Lo opcional se dice con todas sus letras** —«· opcional»—, no se deduce de la ausencia del
asterisco. Importa sobre todo en una casilla de consentimiento: la que parece obligatoria se
marca «por si acaso», y ese permiso no vale nada.

---

## Cómo se escribe aquí

- **Todo en español**, incluidos los nombres del código, como en el backend. Sin eñes ni
  tildes en identificadores: el backend usa `contrasena`, no `contraseña`.
- Carpetas por funcionalidad, no por tipo de archivo.
- Los comentarios explican **por qué**, no qué. Si un comentario describe lo que ya se lee en
  la línea siguiente, sobra.
- Las rutas del portal viven todas en un solo archivo. No escribir direcciones sueltas.
- Los tipos de la API copian los `record` de Java uno a uno. Si cambia allá, cambia aquí.
- **No añadir CORS al backend.** Con la reescritura de Vercel no se necesita, y añadirlo
  abriría el backend a otros orígenes sin motivo.

---
