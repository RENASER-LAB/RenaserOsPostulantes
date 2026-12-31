# El panel del equipo (`/admin`)

Qué es, cómo se entra, qué enseña cada entrada del menú lateral, qué exige el backend antes de
publicar una vacante, cómo se eligen su modalidad y su ciudad, cómo se corrige después y cómo se
cierra, las
reseñas de empresas —escribirlas, leerlas y moderarlas—, la gestión de personas: colaboradores,
sedes y cargos, y contratar desde la ficha; las preguntas propias de cada vacante: de dónde
salen, el editor y su nota en la ficha; la prueba técnica de cada vacante nueva, escrita en ese
mismo editor; la nota mínima con la que una vacante pasa sola a la prueba; «Qué buscar en el
CV», lo que cada vacante busca en los currículums; «Pruebas», el índice de lo que la empresa
escribió en esos editores, con su copia a otra vacante; los informes por etapa de cada
candidato, en PDF desde la ficha y en un visor; el «Informe general», que compara a los primeros
de una vacante en una página y en PDF; el «Perfil de la empresa», lo que el candidato
ve de ella en el portal, con su brochure en PDF; y «Etapas de esta vacante», el recorrido que
cada vacante elige y que siguen el ranking, la ficha y los informes. El recorrido de los dos lados —equipo y candidato— está en
[06-FLUJO-COMPLETO.md](06-FLUJO-COMPLETO.md).

---

## Acceso del equipo y alcance de Despegue

El ingreso en `/admin/entrar` y la recuperación en `/admin/clave` y
`/admin/restablecer` comparten ilustraciones y controles de Despegue.
«¿Olvidaste tu contraseña?» conserva el recorrido del equipo. La invitación
se canjea en una pantalla separada. El menú y los módulos privados conservan
Northstar. Consulta [DESIGN.md](../DESIGN.md) para los controles de informes
y la vista pública del perfil de la empresa.

Al confirmar la contratación con aviso, el postulante recibe «¡Te contrataron!»
en la campana si tiene el canal activo. El aviso abre el resultado de ese puesto.
Los movimientos silenciosos conservan su comportamiento.

- **Acceso local.** La entrada de desarrollo usa `POST /api/v1/panel/auth/dev-login`.
  Solo debe usarse con el backend de prueba. Consulta la [guía local](TRABAJAR-EN-LOCAL.md).

- **La base del panel es `/api/v1/panel`**, con token propio (`renaser_panel_token`), aparte
  del token del candidato. Un 401 del panel no puede cerrar la sesión del portal ni al revés.
- **Un menú lateral por familias** desde el 29/09/2026 (antes, pestañas arriba): en
  **Selección**, **Vacantes** (el CRUD, y dentro de cada una el embudo, el ranking con las notas
  de la IA, la ficha de cada postulante, avanzar de etapa y contratar), **Pruebas** (el índice de
  las preguntas y pruebas escritas en las vacantes, desde el 13/11/2026), **Simulación** (las
  sesiones presenciales) y **Perfil de la empresa** (cómo se presenta ante el candidato, desde el
  16/11/2026, y su brochure en PDF, desde el 18/11/2026); en **Personas**, **Colaboradores**; y al pie
  **Configuración** (parámetros, banco de preguntas por Excel, usuarios y roles, áreas, sedes,
  cargos y, solo para la plataforma, las reseñas reportadas). Cada uno ve solo lo que puede usar:
  ver «Gestión de personas: el menú lateral, los colaboradores y contratar». La «Pruebas» de hoy
  no es la sección de plantillas que se retiró el 05/10/2026: ver ««Pruebas»: el índice de lo
  escrito en el editor» y «La sección «Pruebas» se retiró», al final.
- ⚠️ **Hueco del backend, comprobado el 27/08**: `GET /panel/bandeja` devuelve 500. Se enseña
  lo que existe, como hizo el portal con la decisión ámbar.
  (Lo de listar las versiones de una plantilla se cerró el 31/08: existe
  `GET /plantillas-prueba/{id}/versiones` — ver más abajo.)
  (Lo de `POST /vacantes/{id}/cierre-prueba` en inglés se cerró: hoy contesta en castellano
  que esa vacante no rinde una prueba del puesto, y el panel ni ofrece el control ahí — ver
  «El plazo de la prueba se ve antes de cambiarlo».)
  (El hueco de «quiénes se inscribieron» se cerró: ver «Los inscritos de una sesión, y quién puede qué» en la [bitácora de agosto](BITACORA-2026-08.md).)

### La lista de vacantes: el anillo de postulantes (26/11)

`/admin` dejó de ser una tabla de cinco columnas. Arriba, cuatro cifras de todas las
vacantes (postulantes, esperan tu decisión, publicadas, en decisión); debajo, filtros por estado y
una búsqueda sin tildes; y una fila por vacante con un **anillo**: el total en el centro, un
tramo por cada etapa del panel, y por fuera un arco verde con
los que esperan al equipo. Al lado, las etapas de **su** recorrido, en su orden (V95), con su
número; pasar por una resalta su tramo, y los tramos del anillo van en ese mismo orden. Cada etapa
lleva su color en cualquier recorrido, y la leyenda solo nombra las etapas que alguna vacante de
la lista usa. En el teléfono las casillas parten en filas de tres sin desbordar. **Quien ya terminó (contratado, no continúa, cerrada) no cuenta**: el total es de la
gente que sigue en proceso. Vive en `src/panel/vacantes/ListaDeVacantes.tsx`; el reparto, en `repartoDelEmbudo.ts`.

- **Los números salen de `GET /vacantes/{id}/embudo`, uno por fila**: la lista no trae
  conteos. Con muchas vacantes son muchas llamadas; el arreglo es que la lista los mande.
  Sin el permiso `ver_embudo` la fila dice que no se pudo contar.
- **«Esperan tu decisión» no es «nuevo».** Son los estados `porRevisar` de `ETAPAS_PANEL` (el
  corte «Pendiente» del ranking): el candidato ya hizo su parte y falta que alguien del equipo
  lo mueva. Contar las no vistas pide que el backend registre quién abrió qué.
- **«En decisión» solo cuenta las vacantes que tienen Decisión** en su recorrido (V95), y si
  ninguna de la lista la tiene, la cifra no sale. Su rótulo, «llegaron a la última etapa», es
  exacto desde la V98 (04/12/2026): la Decisión, si está, va siempre la última (ver «Etapas de
  esta vacante»). No cuenta a quien espera en el «por confirmar» de la última etapa de una vacante
  sin Decisión.
- **Lo que se pulsa va en Onest** (filtros, «Ver postulantes», «Archivadas»), como los botones
  de `piezas`; Syne queda para las etiquetas que no se pulsan. La evaluación no tiene columna:
  va bajo la fecha de cada vacante, para que las etapas quepan sin cortarse.
- **Sigue siendo una tabla para el lector de pantalla**: rejilla con `role="table"`, `row`,
  `cell` y `columnheader`. Los e2e que buscan `getByRole('row')` por el título siguen valiendo,
  y el enlace conserva el nombre «Ver postulantes y gestionar».

### Publicar y cerrar desde la lista (07/12)

En un borrador o una publicada sin archivar, la etiqueta del estado se pulsa y abre un menú:
«Publicar en el portal», o «Cerrar vacante…» y «Ver en el portal ↗». Las dos acciones pasan por
un modal de un clic. Vive en `src/panel/vacantes/EstadoConAcciones.tsx`.

- **Lo que le falta a un borrador no se mira en la lista**: costaría varias consultas por fila.
  Si el backend rechaza publicar, el modal dice su motivo y lleva a la vacante a completarlo.
- **El cierre manda un motivo fijo**, «Cerrada desde la lista de vacantes»: el backend lo exige
  (`@NotBlank`) y se decidió no pedirlo aquí. **Reabrir no existe** en el backend.
- **El menú y el modal van en un portal al `body`**: la lista recorta (`overflow: hidden`) y las
  filas entran con `transform`, que encierra lo `fixed`.
- ⚠️ El rojo del botón de cerrar lleva la clase doblada: el bloque Northstar de `piezas` le gana a
  una clase sola. Por eso el «Eliminar» de su modal hoy sale azul.

### El ranking es por etapas (25/08)

Una pestaña por etapa del recorrido de la vacante, en su orden, sobre la misma tabla: con las
cinco etapas, las cuatro que puntúan y Decisión. **Desde el 25/11/2026 (V95) las pestañas salen
de `vacante.etapas`** (`etapasDelRanking` en `etapasDeLaVacante.ts`, que filtra y ordena
`ETAPAS_PANEL`): una vacante Perfil → Prueba → Decisión tiene tres, las flechas del teclado
recorren solo esas, y un enlace con `?etapa=` a una etapa que la vacante no tiene abre «Perfil
integral». La ficha enseña solo los bloques de las etapas del recorrido. La tabla
sigue siendo la mesa de decidir —casillas, motivo, avance en lote—; lo que cambia con la
pestaña es **de qué etapa es la nota** (`GET /vacantes/{id}/ranking?etapa=…`, hecho a
juego en el backend) y **qué enseña la ficha** al abrir una fila:

| Pestaña | La ficha muestra |
|---|---|
| Perfil integral y Decisión | **Dos tablas**: el CV criterio a criterio, y la evaluación del banco —cada respuesta abierta con la nota, el porqué y la evidencia citada por la IA (`GET /postulaciones/{id}/evaluacion`, nuevo)— |
| Prueba / Simulación | La rúbrica con nota, explicación y origen (IA o ajuste a mano). Comparten componente porque el backend les da la misma forma. **En una vacante nueva (01/10/2026), la pestaña Prueba enseña su prueba criterio a criterio**: ver «La prueba técnica de cada vacante nueva», al final |
| Validación | La cabecera del periodo y sus métricas. **El panel sí tiene ruta de validación**; la que falta es la del candidato |

Cada pestaña enseña **solo a quien está parado en esa etapa** — ver «La prueba por dentro, y la entrada de las
empresas» en la [bitácora de agosto](BITACORA-2026-08.md). Se deriva del prefijo del estado (`PRUEBA_*`, `SIMULACION_*`…).

**El Veredicto solo está en «Perfil integral» (29/09).** Es el grupo de prioridad
(`grupoPrioridad`), que se asigna una vez al calificar el currículum y nadie recalcula, así que en
las demás pestañas contradecía la nota de al lado —un 95 en la prueba junto a «No priorizado»—.
En «Prueba del puesto», «Simulación», «Validación» y «Decisión» no hay cabecera, celda, leyenda de
veredictos ni casilla «Veredicto» en «Columnas», aunque el backend siga mandando el dato en todas.
En «Prueba del puesto» la columna de resumen es **Ponderado**, tras «Nota» (ver «El ponderado de lo
ya rendido» en [06-FLUJO-COMPLETO](06-FLUJO-COMPLETO.md)). El riesgo crítico de alguien se consulta
abriéndolo en «Perfil integral».

⚠️ **La clave de DeepSeek del `application-secrets.yaml` local está muerta** (401 del
proveedor desde el 25/08; el 24/08 funcionaba). Sin ella la IA no califica: las abiertas
de la evaluación quedan «pendiente de calificar», que el panel enseña sin fingir. Hay una
evaluación entregada de verdad en la base local —sembrada con
`scripts/sembrar-evaluacion-local.py` del backend— esperando esa clave.

Verificarlo: `npx playwright test herramientas/e2e/13-etapas.spec.ts` (la entrada de desarrollo
y la ficha que cambia con la pestaña; solo lee), `18-ranking-contra-api.spec.ts` (las
pestañas del recorrido, los cortes y las cifras, contrastados con la API) y `44-veredicto-solo-en-el-perfil.spec.ts`
(el Veredicto y su casilla solo en «Perfil integral», el Ponderado tras «Nota» en la prueba, y el
menú «Columnas» a 360 px; solo lee).

### Descartar a un candidato, desde su ficha (11/09)

La ficha del ranking trae un botón **«Descartar»** con una ventana de un solo campo: el motivo,
**opcional desde el 12/12/2026**. Manda `NO_CONTINUA` a `POST /postulaciones/{id}/transiciones`. El
backend sigue exigiendo un motivo: si no se escribe, va «Sin motivo escrito» (`motivoDelDescarte.ts`),
y eso se lee en el historial. Vale igual para la ficha, la tanda y el visor de informes.

| Qué | Cómo se decide |
|---|---|
| Si el botón se ve | `puedeMoverPostulacion` de la ficha, no una lista de roles en el navegador. `GET /panel/sesion` sí trae los permisos, pero su alcance se decide vacante a vacante, y eso solo lo sabe el backend |
| Si la postulación ya terminó | `esFinal` del estado en `GET /panel/catalogos`. El botón no sale y una línea lo explica |
| Qué se manda | Solo `estadoDestino` y `motivo`; el `motivoCierre` lo rellena el backend |

⚠️ **Al confirmar sale un correo de rechazo al candidato**, al momento y sin vuelta atrás. La
ventana lo avisa con su nombre antes de pedir el motivo. **El motivo no viaja en ese correo**: lo
lee el equipo en el historial.

⚠️ **Un 404 al pulsar no es que la ficha no exista.** El alcance se guarda por permiso: quien
pueda abrir fichas de todos y mover solo las suyas verá el botón y recibirá un 404. Está
traducido como lo que es, un límite del alcance del rol.

**Reabrir a quien no marcó un requisito (diciembre de 2026).** Si alguien quedó en «no continúa»
por no marcar un requisito indispensable al postular, la ficha trae **«Reabrir»**, con una ventana
de un solo campo: el motivo, obligatorio. Manda `POST /postulaciones/{id}/reapertura`; la
postulación sigue como si hubiera marcado bien y al candidato le llega un correo. Si el botón se
ve lo decide `puedeReabrir` de la ficha (ese cierre, la vacante publicada, el permiso
`mover_postulacion` y su alcance), nunca el navegador. Un 409 enseña el porqué que manda el
servidor. Componente: `ReabrirPostulacion`.

**Y a varios a la vez (11/09).** Junto a «Avanzar a N personas» está «Descartar…»: las mismas
casillas, el mismo motivo. Desde el 23/09 los dos viven en la barra que aparece abajo al marcar a
alguien (ver «Filtrar la tanda y actuar sobre muchas a la vez»). Por eso el campo dejó de
llamarse «motivo del avance» —con el descarte al lado, ese nombre haría escribir un motivo de
avance para acabar cerrando a seis personas con él—.

⚠️ **El botón del lote NO actúa al pulsarlo**, al revés que el de avanzar: abre la ventana
«Descartar a N personas» con los nombres escritos. El error real no es equivocarse de botón, es llegar con alguien marcado de
una pestaña anterior, y la cifra sola no lo enseña. Va uno a uno; quien falle sale nombrado y no
frena a los demás, así que la ventana promete «hasta N» correos.

**También desde el visor de informes (12/12/2026)**, a la persona abierta y a varias marcadas en
su lista, con las mismas piezas: ver «Los informes por etapa», «Descartar desde el visor».

**La casilla «avisar por correo»**, en los dos sitios y encendida de salida, permite descartar
sin que le llegue nada al candidato — para cuando ya se habló con esa persona por otro lado. Se
manda como `avisar: false`; el backend calla solo el correo y **deja escrito que no se avisó**,
en el motivo del historial y en la auditoría.

### Filtrar la tanda y actuar sobre muchas a la vez (23/09)

Todas las pestañas del ranking comparten la misma barra y la misma forma de marcar. Todo pasa en
el navegador, sobre las filas que ya trajo el backend, y nada se guarda al recargar.

**La barra de encima**, de izquierda a derecha: buscar por nombre · **«Filtros»**, con una
insignia de cuántos hay puestos · «Columnas» · **«Borrar filtros»** (sustituye a «Ver a
todos») · calificar y «Descargar Excel». En el teléfono, «Columnas» y las acciones de la tanda
se recogen en «Más».

**«Columnas»** oculta y devuelve columnas de la tabla, cabecera y celdas a la vez; «Candidato» y
la casilla de avanzar no se pueden ocultar. El botón dice «1 oculta» o «N ocultas», contando solo
las que la tabla tiene en ese momento, y ofrece «Ver todas», que también enciende «Reseñas». Lo
ocultado no se guarda: al recargar o al cambiar de pestaña la tabla vuelve a como se abrió, **con
todas encendidas menos «Reseñas»**, que arranca apagada a propósito (ver «Reseñas de empresas»,
abajo). Por eso quien puede ver reseñas encuentra el botón diciendo «1 oculta» nada más entrar.
Un criterio ocultado sí se recuerda al apagar y volver a encender «Ver los criterios en la tabla». La casilla del ponderado dice «Ponderado» a secas: su
explicación —qué mezcla y que no es la nota final— sale al pasar el cursor por su cabecera. En el
teléfono, dentro de «Más», la lista se abre hacia la derecha para caber en la pantalla.

**El panel «Filtros»** flota sobre la tabla en escritorio, sin oscurecer ni mover nada, y la
tabla cambia detrás mientras se toca. En el teléfono es una hoja que sube desde abajo, con el
fondo apagado y el foco atrapado dentro. Los cambios se aplican al momento; el pie dice «Se ven X
de Y» y tiene «Borrar filtros» y «Listo».

| Sección | Qué hace |
|---|---|
| Fecha de postulación | Un día, o un rango con «Desde» y «Hasta» (los dos incluidos, cada uno opcional), y los atajos Hoy, Últimos 7 días y Últimos 30 días. El día es el del navegador de quien mira. Si «Desde» es posterior a «Hasta», avisa y no filtra. Quien no tiene fecha queda fuera, y la ayuda lo dice |
| Calificación con IA | Calificada, en curso o fallida, con cuántas hay de cada una. Es la de la cola del currículum, así que después de la primera etapa lo aclara: «Es la calificación del currículum» |
| Prueba (18/11/2026) | **Solo en la pestaña «Prueba del puesto»**, antes de «Ciudad»: «Calificada», «Pendiente de calificación», «No la completó», «En curso» y «Sin empezar», con cuántas hay de cada una **en el corte**. Se combina con el corte y no lo cambia: «No la completó» solo trae filas en «Toda la tanda». Al pasar a otra pestaña ni sale ni filtra. Ver «Las pruebas sin completar, en la tabla, y «Darle más tiempo»» |
| Ciudad, Nota de la etapa, Pretensión | Como antes. Si la vacante no publica su remuneración, la ayuda de Pretensión dice «La vacante no publicó pretensión» |

Cada filtro puesto sale como una **etiqueta con «×»** debajo de la barra. Los filtros **se
conservan al cambiar de etapa** y se reinician al cambiar de vacante. La búsqueda por nombre no
cuenta en la insignia ni lleva etiqueta, pero «Borrar filtros» también la limpia, y basta con
ella escrita para que el botón aparezca. Un rango de fechas al revés no cuenta como filtro puesto.
Si no queda ninguna fila, la tabla dice cuántas hay sin filtrar y ofrece «Borrar filtros».

**Marcar todo lo que se ve.** La casilla de la cabecera marca solo las filas visibles, las suelta
si ya estaban todas y queda a medias si hay algunas. ⚠️ **Una marca que un filtro esconde se
conserva pero no cuenta** en los botones: la barra dice «N marcadas · M fuera de vista por los
filtros» y ofrece «Soltar las ocultas». Si el filtro esconde a todas las marcadas, la barra no
sale. Mandar una carta de rechazo a quien no se ve es el error más caro de la pantalla.

**La barra de lo marcado** sustituye a la mesa de debajo de la tabla y va pegada abajo mientras
se recorre la tabla: motivo (obligatorio para avanzar, opcional para descartar), «Avanzar a N personas», «Descartar…» —sin permiso de
mover postulaciones no sale— y «Soltar selección». Es `position: sticky` y no `fixed`, así que no
tapa la última fila ni el pie. El resultado se queda en ella hasta cerrarlo con «×».

**El Excel** sigue bajando exactamente las filas que se ven, en su orden, filtros nuevos
incluidos. ⚠️ **En «Prueba del puesto» sus columnas de criterio no siempre son las de la tabla**
(26/09/2026): la hoja saca las de la prueba que la vacante tiene puesta hoy, y la tabla, al
marcar «Ver los criterios en la tabla», junta las de todas sus filas. En una vacante que cambió
de prueba con gente dentro —la 13— la tabla enseña además las de la prueba anterior y la hoja
no. Lo decide el backend; el panel no cambió. Ver [PENDIENTES.md](PENDIENTES.md).

**Foco y teclado.** Esc, «Listo» y un clic fuera sobre algo que no es un control devuelven el
foco a «Filtros». Un clic fuera sobre un control —una casilla, un botón— hace lo suyo y el foco
se queda ahí; uno sobre una fila cierra el panel y abre su ficha. Salir con Tab lo cierra. Los
«Borrar filtros» de la barra y de la tabla vacía llevan el foco a «Filtros»; el del pie se apaga
con `aria-disabled` y conserva el foco. En ventanas estrechas el panel se corre a la izquierda
para no desbordar.

Dónde está: `FiltrosDelRanking.tsx` (el botón, el panel y las etiquetas),
`BarraDeLaSeleccion.tsx` (la barra de abajo) y las reglas de filtrado en `ranking.ts`, todo en
`src/panel/vacantes/`. La fecha llega en `postuladoEn` de cada fila, nuevo en el backend.

Comprobarlo: `npx playwright test herramientas/e2e/34-filtros-y-seleccion-qa.spec.ts` es la
suite entera (fecha, IA, selección en lote, foco, Excel, permisos, avance real); el 33 quedó
reducido a dos pruebas que no escriben —el panel flota y los filtros se conservan al cambiar de
etapa— y las reglas de filtrado se prueban sin navegador en `ranking.test.ts` y
`ranking.escenario-e2e.test.ts` (ver [SUITE-E2E-CLASIFICACION-2026-09-25.md](SUITE-E2E-CLASIFICACION-2026-09-25.md)). El 34 y el 35
(`34-filtros-y-seleccion-qa`, `35-filtros-y-seleccion-qa-movil`) ⚠️ **escriben**: siembran su
propio terreno —32 postulaciones en 9 días, con la IA en sus cuatro estados— y lo retiran al
terminar. Lo que el 34 hace avanzar no se puede borrar, así que su vacante queda marcada
eliminada. Necesitan las variables de [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md). ⚠️ Los
números 33 a 35 están repetidos con los de «¿Olvidaste tu contraseña?»: ver
[PENDIENTES.md](PENDIENTES.md).

### Avanzar a Validación a quien ya tuvo un periodo (05/10)

A quien se retrocedía —por la API: el panel no tiene cómo— después de abrirle su periodo de
validación, «Avanzar» en la pestaña Simulación le respondía «No avanzaron: … (ya existe un
registro con postulacion_id X)», y ahí se quedaba. Ahora avanza: su periodo se reutiliza tal cual
y aparece en la pestaña Validación en el paso que le toca —por habilitar, su turno o por
confirmar—. El historial de su ficha lo explica detrás del motivo: «· su periodo de validación ya
estaba en curso», «… ya había vencido» o «… ya estaba cerrado». **El panel no cambió**: lo decide
el backend, y «Avanzaron: …» no nombra el destino. Las reglas están en `docs/03-ESTADOS-POSTULACION.md`
del backend, «Vuelve a una etapa por la que ya pasó».

Comprobarlo: `npx playwright test herramientas/e2e/51-volver-a-validacion.spec.ts` (una persona
con el periodo en curso, retrocedida por la API y avanzada desde el panel) y
`51-volver-a-validacion-qa.spec.ts` (los cinco estados del periodo en lote, dos «Avanzar» a la
vez, los movimientos a mano y el 409 al mover a la prueba de una vacante sin prueba lista). ⚠️ **Escriben** en el clon: siembran su
propia vacante y, como lo avanzado no se borra, retiran las cuentas y dejan la vacante marcada
eliminada. Necesitan las variables de [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md).

### Publicar una vacante exige tres cosas antes (25/08)

Era el atasco: el backend rechaza publicar y el panel no tenía dónde resolverlo. Ahora las
tres viven en el detalle de la vacante, bajo **«Qué responderá quien postule»**.

| Qué | Obligatorio |
|---|---|
| **Sus preguntas, según de dónde salgan** | Desde el 30/09 se elige en «De dónde salen sus preguntas» (ver «Las preguntas propias de cada vacante», al final). **Con «Preguntas propias de esta vacante» —con la que nace toda vacante nueva— hay que tenerlas publicadas**; con «El banco de la empresa para su nivel», que esté publicado en Configuración para el nivel del puesto (V44); con «Sin evaluación», nada |
| Su prueba técnica | **Solo si la vacante tiene «Prueba del puesto» en sus etapas** (desde el 25/11/2026, V95; ver «Etapas de esta vacante», al final): sin ella desaparecen el bloque «Prueba técnica», «Estado de la prueba técnica» y «Plazos de la prueba», y publicar no la pide (`leFalta`, `listaParaPublicar` y `loQueFaltaParaPublicar`). Con ella: **en una vacante nueva (desde el 01/10/2026), su prueba publicada** desde «Armar la prueba» — ver «La prueba técnica de cada vacante nueva», al final. En una de antes: la versión de plantilla de prueba si rinde la prueba del puesto, o el cuestionario técnico publicado si eligió ese — ver «La vacante elige qué prueba se rinde» en la [bitácora de agosto](BITACORA-2026-08.md) |
| Versión de pesos | No: sin elegir, rigen los generales |

⚠️ **La plantilla de evaluación ya NO se elige ni se exige** — ver «El tiempo viaja con el
banco» en la [bitácora de agosto](BITACORA-2026-08.md). La resuelve el nivel, cuando la vacante
rinde el banco.

Y antes que todo eso, la vacante misma exige **una solicitud de talento aprobada** que no haya
usado ninguna otra. **Escribir una solicitud se ofrece siempre, desde la cabecera** —puede haber
varias `ABIERTA` a la vez, ver «El desplegable se cerraba solo» en la [bitácora de agosto](BITACORA-2026-08.md)— y si no hay ninguna el panel ademas deja
aprobar un borrador ahi mismo; el backend le exige **entre 3 y 5 resultados esperados**, cada
uno con su indicador.

⚠️ **En una vacante de antes, la prueba del puesto sí se elige, y se filtra por el puesto de la
vacante.** A una nueva no se le ofrece ningún desplegable. La genérica
—`puestoId: null`— vale para cualquiera y sigue saliendo; la que la vacante ya tiene puesta no
se filtra nunca, porque el backend admite asignaciones cruzadas. **Desde el 16/10/2026 (`V74`) una
empresa cliente solo ve sus propias pruebas**: las de RENASER ya no se le listan ni se leen por id.
La que su vacante de antes ya tenía asignada sí sale, como una opción más, con el nombre que trae
`pruebaPrestada` del detalle (decisión del usuario); las demás de RENASER no se ofrecen.

**`listarVersionesPrueba` pide `GET /plantillas-prueba/{id}/versiones`** (desde el 31/08), que
devuelve **todas** las versiones, borradores incluidos: quien elige necesita distinguir «no hay
ninguna» de «hay una sin publicar», y el `estado` dice cuál se puede usar. Antes tanteaba ids de
ocho en ocho —ver «La prueba por dentro, y la entrada de las empresas» en la
[bitácora de agosto](BITACORA-2026-08.md)—: si vuelve a aparecer código que adivina ids, alguien
deshizo esto.

⚠️ **Un `<form>` dentro de otro `<form>` lo descarta el navegador**, y su botón de enviar acaba
enviando el de fuera. Pasó con el formulario de solicitud dentro del de alta: se veía bien y no
hacía nada. Va fuera, con un `return` temprano.

**El recorrido entero, los dos lados**, está en
[06-FLUJO-COMPLETO.md](06-FLUJO-COMPLETO.md), y se comprueba con
`npx playwright test herramientas/e2e/14-vacante.spec.ts`: abre un Chrome de verdad y va de la solicitud a la vacante
publicada en el portal. ⚠️ Escribe en la base local.

### Corregir una vacante con el lápiz (19/09)

Cada fila en **borrador o publicada** lleva un lápiz, con el nombre accesible «Editar la vacante
{título}»: con veinte filas, «Editar» a secas no dice cuál es cuál. En una cerrada no sale.
Tampoco sale si quien mira no tiene `editar_vacante` o su alcance no llega a esa vacante; lo
decide el backend fila a fila con `puedeEditar`: `GET /panel/sesion` trae los permisos, pero si el
alcance llega a una vacante concreta solo lo sabe el backend.

Al pulsarlo se abre **el mismo formulario del alta en un modal** (21/09), con el título «Editar
vacante» y los datos de ahora, sueldo incluido. Antes se insertaba encima de la tabla y empujaba
las filas: quien pulsaba el lápiz de la fila doce perdía de vista la fila doce. Ahora **la lista
se queda quieta detrás**. La solicitud y el puesto salen como texto fijo, con la frase «El puesto
decide el nivel y la familia de la evaluación; para cambiarlo, crea otra vacante». **Solo hay un
formulario abierto a la vez**: abrir la edición cierra el alta y la solicitud, y al revés.

Es el **modal compartido `src/ui/Modal.tsx`**, no una infraestructura propia: allí ya están el
Escape, el foco atrapado dentro, el fondo que no se opera y la vuelta del foco al botón que lo
abrió. En el pie, «Cancelar» y «Guardar cambios».

⚠️ **Cerrar con algo escrito no tira lo escrito.** Cancelar, el aspa, Escape y pulsar el fondo
hacen lo mismo: sin cambios cierran; con cambios preguntan, con «Descartar cambios» y «Seguir
editando». La pregunta se pinta **dentro del mismo modal** y no en otro encima, y eso no es
estética: el formulario sigue montado detrás, así que «Seguir editando» devuelve lo escrito tal
cual estaba. Cancelar nunca guarda, audita ni avisa. Mientras guarda no se puede cerrar ni
reenviar; al terminar o fallar, sí.

| Cuándo | Qué dice el panel |
|---|---|
| Antes de guardar, en una publicada con gente en carrera | Bajo el botón, sin pedir confirmación: «Al guardar, avisaremos en su portal a N postulantes en carrera de lo que cambies» |
| Guardó y avisó | «Cambios guardados. Avisamos a N postulantes en su portal». N son los avisos que de verdad se publicaron |
| Guardó y no había a quién avisar | «Cambios guardados» |
| No había nada distinto | «No había cambios que guardar». No se guarda, no se audita y no se avisa |
| Algo falla | El error, junto al formulario, y lo escrito se queda. Si la vacante se cerró mientras tanto, no se guarda nada y la lista se recarga |

En carrera es toda postulación que no esté contratada, cerrada ni en «no continúa». Lo interno
—responsable, forma de cierre y fecha de cierre— se guarda **sin avisar a nadie**.

**El sueldo también se corrige aquí.** En una publicada no se puede pasar de oculto a visible ni
al revés, y la opción bloqueada dice por qué; el monto sí, y entonces se pide «Por qué cambia el
sueldo». Si el mismo guardado cambia el sueldo y otra cosa, al candidato le llega **un solo
aviso** con todo. La tarjeta del sueldo del detalle sigue existiendo para cambiar solo eso.

⚠️ **Ni el formulario ni la tarjeta del sueldo mandan correo.** Lo que cambia en una vacante se
avisa solo en la campana del portal, y la tarjeta ya dice «Avisamos a N candidatos en su portal»
en vez de prometer un correo. El aviso del candidato dice «antes → ahora» en lo corto, nombra lo
largo («se actualizaron la descripción y los requisitos») y lo lleva a su proceso.

Comprobarlo: `npx playwright test herramientas/e2e/25-editar-vacante.spec.ts` **no escribe**
—guarda el formulario tal cual y el backend contesta que no había cambios—.
`herramientas/e2e/26-editar-vacante-avisos.spec.ts` ⚠️ **sí escribe**: siembra en el clon su
propia vacante, candidatos y cuentas de panel, y lo retira al terminar salvo la auditoría, que la
base no deja borrar. Necesita las variables de [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md).

### Cómo se cierra: Permanente o Fecha límite (10/11)

**«Cómo se cierra» ofrece dos opciones** en el alta y en el lápiz (`CamposDeLaVacante.tsx`):
**Permanente**, marcada por defecto, que no pide nada más, y **Fecha límite**, que enseña «Fecha
de cierre», un selector de día. **«Por plazas» y «Cuántas plazas» desaparecieron**: el desplegable
se queda con esas dos aunque un catálogo viejo traiga todavía la tercera, y el backend pasó a
Permanente las vacantes que la tenían (`V78`).

- **Sin día no se guarda**: «Elige el día en que cierra la vacante.». Un día pasado tampoco: «Esa
  fecha ya pasó: elige un día a partir de hoy.»; hoy vale, porque se cierra esta noche. El
  servidor dice lo mismo con las mismas palabras si el pedido no pasa por el formulario, y
  publicar una vacante cuya fecha ya pasó se rechaza igual.
- **El día es de Lima en las dos direcciones.** Se manda como las 23:59:59 de Lima del día elegido
  (`finDelDiaEnLima`), nunca con `new Date('AAAA-MM-DD')`, que es la medianoche UTC —las 19:00 del
  día anterior en Lima—; y lo guardado se vuelve a pintar con `diaDeLima`, porque las 23:59:59 de
  Lima ya son el día siguiente en UTC. Las dos viven en `src/dominio/horaDeLima.ts`.
- **La cabecera de la vacante lo dice con la hora**: «Publicada el … · se cierra el vie 31/10,
  23:59». Cerrada, ya no se enseña.
- Con la vacante publicada, la fecha se mueve o se pasa a Permanente (y al revés) como cualquier
  otro dato interno: sin avisar a nadie. Pasar a Permanente borra la fecha.

**Cerrar la vacante, a mano o por su fecha, cierra a quien no terminó el Perfil Integral.** El
botón «Cerrar vacante» y su motivo no cambiaron; con «Fecha límite» la cierra además el backend
ese día a las 23:59, como mucho un minuto después, con el sistema como autor. En los dos casos,
quien seguía con la evaluación sin entregar queda con la postulación cerrada (`PLAZO_VENCIDO`) y
recibe el correo y la campana de siempre; quien ya entregó o está en otra etapa sigue igual. El
panel no tiene textos nuevos para esto: las reglas enteras están en `docs/03-ESTADOS-POSTULACION.md`
del backend, «Se cierra la convocatoria». Lo que ve el candidato, en
[02-QUE-VE-EL-CANDIDATO](02-QUE-VE-EL-CANDIDATO.md), 2.8.

Comprobarlo: `npx playwright test herramientas/e2e/61-perfil-hasta-el-cierre.spec.ts
herramientas/e2e/62-perfil-hasta-el-cierre-qa.spec.ts`. ⚠️ **Escriben** en el clon y retiran lo
sembrado al terminar (marca `QA-PE-0067`); el cierre por fecha espera al sondeo del backend, que
corre cada minuto. Las unitarias, en `CamposDeLaVacante.test.tsx`, `Vacante.test.tsx` y
`src/dominio/horaDeLima.test.ts`; en el backend, `FlujoPerfilHastaElCierreIT` y
`MigracionPerfilHastaElCierreIT`.

### Archivar una vacante cerrada, y dónde va a parar (21/09)

`/admin` enseñaba **todas** las vacantes de la empresa, y las cerradas se acumulan para siempre.
Ahora una **`CERRADA`** lleva en sus acciones un **icono de caja** —«Archivar la vacante
{título}»— si quien mira tiene `cerrar_vacante` y el alcance llega: lo dice `puedeArchivar` de la
fila. Se conserva la regla de estados: las cerradas no tienen lápiz, y las de borrador o
publicadas no tienen archivo. Es una caja y no una papelera a propósito: archivar **no borra
nada** y se puede deshacer.

Al pulsarlo se abre el modal «Archivar vacante», que **no pregunta «¿estás seguro?»: cuenta lo
que va a pasar** —deja la lista habitual, se podrá consultar en «Vacantes archivadas» con todo su
proceso, se podrá desarchivar sin reabrirla— y deja decidir con eso puesto. «Cancelar» y el
cierre no cambian nada.

| Cuándo | Qué hace el panel |
|---|---|
| Sin nadie en carrera | «Archivar vacante» confirma, la fila sale de la lista y el aviso dice dónde está: «… está en Archivadas. Puedes desarchivarla cuando quieras». El foco va a «Archivadas (N)» —el icono que abrió el modal ya no existe, y devolvérselo dejaría a quien usa teclado en el `body`— |
| Con N en carrera | El icono **sale igual** y es el modal el que explica por qué no se puede: «Quedan N postulantes en carrera. Decide cada uno, o descártalos en lote, desde la vacante antes de archivarla», con enlace a la vacante y el botón apagado. Esconder el icono dejaría la pregunta sin respuesta |
| Algo falla | El modal se queda con el error. La fila no se retira como si hubiera ido bien |

⚠️ **El conteo del modal es el de la fila y puede tener un minuto.** El servidor vuelve a mirar
estado y conteo al confirmar y contesta **409** si cambió: el modal es una foto, la decisión se
toma sobre lo que hay.

⚠️ **`disabled` no protege del doble clic.** Solo llega al botón cuando React vuelve a pintar, y
las dos pulsaciones caben antes de ese render: salían dos peticiones. La guarda es un `ref`
escrito en el mismo turno del evento, aquí y en «Desarchivar». El backend tiene la suya —un
`UPDATE` condicional—, y hacen falta las dos.

**La cabecera lleva «Archivadas (N)»**, junto a «Escribir una solicitud» y «Crear vacante»; el
número sale de `GET /vacantes/archivadas/conteo` y se refresca al archivar y al desarchivar, para
que no diga (0) justo encima del aviso de que la vacante ya está allí. No hay selector «Activas /
Archivadas»: **son dos pantallas, no dos modos de una**, porque un selector deja dudando si lo
que se mira son todas las vacantes o la mitad.

**`/admin/archivadas`** es esa segunda pantalla, con «← Volver a vacantes», la fecha de archivo
de cada fila, el paso a su detalle, «Desarchivar» cuando se puede y «No hay vacantes archivadas.»
si está vacía. Tener **dirección propia** es lo que hace que la recarga y el botón Atrás acierten
y que el enlace se pueda mandar por chat.

⚠️ **El corte lo hace el servidor, no el navegador.** La lista habitual pide las no archivadas y
esta pide las archivadas (`GET /vacantes?archivadas=true`): por eso una archivada no reaparece al
buscar, filtrar por estado ni paginar en `/admin`. Recortar en el navegador una lista que ya vino
entera las dejaría al alcance de cualquier búsqueda.

**El detalle de una archivada se lee entero y no se toca.** La cabecera dice «Cerrada el … ·
Archivada el …» —después del estado, no en su lugar: archivar no es una forma de terminar— y
«Esta vacante está archivada: se consulta, no se cambia», con «Desarchivar» al lado si el permiso
llega. Sus postulantes, etapas, ranking, fichas, historial y descargas siguen ahí con los
permisos de siempre. Desarchivar la devuelve a la lista **cerrada como estaba**, sin reabrir
ninguna postulación: **el candidato no ve ningún cambio en su portal**.

Comprobarlo: `npx playwright test herramientas/e2e/27-archivar-vacante.spec.ts` y
`28-archivar-vacante-regresiones.spec.ts` ⚠️ **escriben**: siembran en el clon sus propias
vacantes, un candidato en carrera y una cuenta de panel sin permiso de archivo —no tocan las
vacantes sembradas de la base, porque archivar una las escondería del resto de pruebas— y lo
retiran al terminar. Necesitan las variables de [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md).

### Eliminar una vacante que no debió existir (21/09)

Archivar guarda lo que terminó bien; **eliminar es para la que se creó por error** —el puesto
equivocado, duplicada— y es excepcional. Si quien mira tiene `eliminar_vacante` y el alcance
llega —lo dice `puedeEliminar` de la fila—, cada fila lleva una **papelera**, «Eliminar la
vacante {título}», **esté en el estado que esté**, también en `/admin/archivadas`. Va en la misma
columna de acciones y **al final**: editar, archivar o desarchivar, eliminar. No hay botón de
eliminar en la cabecera, y no hace falta archivar antes.

La papelera no elimina: abre el modal «Eliminar vacante» (el modal compartido `src/ui/Modal.tsx`),
que nombra la vacante y cuenta lo que va a pasar: dejará de verse en el panel y en el portal
—tablón, detalle público y «Mis procesos»—; **«Se cerrarán sus N postulaciones y se les avisará
en su portal»**, solo si hay gente en carrera; y no se podrá deshacer desde el panel. Pide **«Por
qué se elimina»**, y el botón destructivo «Eliminar vacante» se enciende solo con un motivo que no
sea solo espacios —el backend aplica la misma regla y contesta 400—. «Cancelar», el aspa y Escape
no cambian nada. Mientras envía dice «Eliminando…» y no se cierra; si falla, se queda con el
error y **con el motivo escrito**, para reintentar.

| Cuándo | Qué dice el panel |
|---|---|
| No había nadie en carrera | «Vacante eliminada» |
| Se cerraron N y salieron los N avisos | «Vacante eliminada. Se cerraron N postulaciones y se les avisó en su portal» |
| Algún aviso no salió | «Vacante eliminada. Se cerraron N postulaciones y se avisó a M: los avisos que faltan no salieron». **No se redondea**: el equipo necesita saber a quién escribir a mano |
| Algo falla antes | El modal se queda con el error; la fila no se retira |

Los números son los que contesta el servidor (`postulacionesCerradas`, `postulantesAvisados`), no
los de la fila, que pueden tener un minuto. Al terminar se refrescan la lista, Archivadas y su
contador, y **el foco va al título de la página**, donde vive el aviso: la vacante no se fue a
Archivadas, se fue a ninguna parte. El doble clic lo frena el mismo `ref` que en archivar, y el
backend tiene su `UPDATE` condicional.

**Después, la vacante no existe para el panel**: su detalle responde 404 y no sale en ninguna
lista ni contador. Un formulario de edición que alguien tenía abierto no guarda: el modal se va
con la fila y queda, fuera de él, «No se guardó nada en «{título}»: …». En el portal, su detalle
público y los procesos de quienes postularon dicen **«Esta vacante ya no está disponible.»**
—también la prueba, la evaluación, el cuestionario técnico y las fechas de la simulación, y
también si el candidato las tenía abiertas al eliminarla: lo dice el primer botón que pulse (ver
[02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), §2.7)—, y a quienes seguían en carrera
les llega un aviso en la campana, sin enlace. No hay botón de restaurar: solo soporte, en la base.

**Sus postulaciones se leen pero ya no se escriben.** Una ficha abierta desde antes sigue
cargando —la ficha, la prueba y su plazo responden 200, por decisión del producto—, pero todo lo
que escribe sobre ella —el plazo de esa persona, las notas, calificar con IA, el currículum, el
contacto, el enlace de acceso, la simulación, la validación y la decisión— recibe un **404** del
backend. La lista completa está en `09-APIS.md` del backend.

Comprobarlo: `npx playwright test herramientas/e2e/29-eliminar-vacante.spec.ts`,
`30-eliminar-vacante-regresiones.spec.ts`, `31-eliminar-vacante-y-su-prueba.spec.ts` —el enlace
de la prueba en el portal y el plazo de la persona en el panel— y
`32-eliminar-vacante-con-la-pantalla-abierta.spec.ts` —las cuatro pantallas del candidato abiertas
mientras se elimina, por la API y sin salir de la página— ⚠️ **escriben**: siembran en el clon su propio terreno
(`herramientas/e2e/ayuda-eliminar-vacante.ts`) —nunca las vacantes sembradas de la base, que no
tienen vuelta— y lo retiran al terminar, salvo la auditoría y las transiciones, que la base no
deja borrar. Necesitan las variables de [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md).

### El plazo de la prueba se ve antes de cambiarlo (22/09)

Los dos controles —la fecha de toda la convocatoria y la de una sola persona, los dos en
`src/panel/vacantes/CierreDePrueba.tsx`— existían desde agosto. Lo que faltaba era **ver qué
plazo rige hoy**: los dos campos de fecha salían vacíos sobre vacantes que sí tenían fecha, y
quien entraba no sabía qué estaba cambiando.

**En la configuración de la vacante**, el desplegable «Plazos de la prueba» abre con una línea
que contesta «¿qué rige ahora mismo?». Son cuatro frases y no una con huecos, porque son cuatro
reglas distintas:

| La vacante | Qué dice la línea |
|---|---|
| Plazo abierto **con** fecha | «Cierra el domingo 21 sep 2026, 23:59 (hora de tu equipo, `America/Lima`)» |
| Plazo abierto **sin** fecha | «Sin fecha para todos: a cada persona le cierra N días después de que empieza» |
| Cronometrada **sin** fecha | «Cronometrada: N minutos desde que cada persona empieza, sin fecha límite para empezar» |
| Cronometrada **con** fecha | Los minutos **y** la fecha, y «Rige lo que caiga antes» |

Y tres casos en los que el control **no se ofrece**, con el motivo escrito en vez de un hueco
callado: la vacante **cerrada** («ya no admite una fecha nueva»), la que rinde el **cuestionario
técnico** —su tiempo son los minutos de la vacante, con el enlace «Ajustar los minutos →» al
ajuste que está unas líneas más arriba en la misma página— y la que **no ha elegido prueba**,
que manda a elegirla antes. El desplegable se abre igual: es donde quien busca la fecha mira.

**En una vacante nueva el desplegable no sale** (desde el 05/10/2026): su fecha límite se fija en
la configuración del editor de la prueba, también antes de publicarla (ver «Un editor de la prueba
más simple», más abajo). «Plazos de la prueba» queda para las vacantes de antes, y en las que rinden
una plantilla funciona igual que siempre.

⚠️ **Una prueba `CRONOMETRADA` sí admite fecha desde el 22/09/2026**, y la regla vieja del panel
la escondía junto a esos tres casos. El reloj y la fecha **conviven**: al empezar rige el que
caiga antes, así que la fecha es lo que impide abrir el examen después de que cierre la
convocatoria. Hasta esa fecha el backend lo rechazaba con un 400, «anularía el reloj».

El campo llega **precargado con la fecha vigente** —`pruebaCierraEn`, pasada a hora local con
`aCampoLocal`— y al escribir otra se dice a cuánta gente alcanza **antes** de guardar: «Se
moverá el cierre de 8 exámenes abiertos; 2 quedan como están porque tienen fecha propia». Las
dos cifras solo se conocían después, en la respuesta del `POST`, cuando a los ocho ya les había
llegado.

**En la ficha del candidato** (etapa Prueba del puesto), `GET /postulaciones/{id}/prueba/plazo`
dice en qué punto está esa persona y hasta cuándo tiene. Va con **`abrir_ficha_candidato`**, el
permiso de leer: quien no puede mover el plazo igualmente lo ve.

| Esa persona | Qué se ve, y si hay control |
|---|---|
| No llegó a la etapa | «Todavía no tiene prueba. El plazo se fija cuando llegue». Sin control |
| No ha abierto la prueba | Cuándo le cierra, o «su plazo empieza a contar cuando la abra» |
| En curso | «Le cierra el …» y **de dónde sale**: la de la vacante, la que calculó el reloj al abrirla, o una puesta a mano |
| Ya entregó | «Entregó el …. El plazo ya no cambia». Sin control: moverlo no cambiaría nada de lo que hizo |
| No la completó (18/11/2026) | Este bloque no se pinta: en su sitio va «No la completó · se le acabó el tiempo el …» con «Darle más tiempo» (ver «Las pruebas sin completar, en la tabla, y «Darle más tiempo»») |
| Su vacante rinde el cuestionario técnico | No hay fecha por persona; el tiempo son los minutos de la vacante |

Los tres casos sin control son los que el servidor rechazaba **después** de escribir el motivo,
con «Prueba del puesto no encontrada» o «ya se entregó». La fecha que se guarde aquí queda
**como suya**, y la pantalla lo dice antes de guardar: no se moverá aunque cambie la de la
vacante.

⚠️ **Los campos nuevos pueden faltar, y `undefined` no es «no hay fecha».** `modalidadPrueba`,
los minutos o días vigentes y las dos cifras de exámenes abiertos **solo viajan en el detalle**
(`GET /vacantes/{id}`), no en la lista, y un backend anterior no los manda: donde no se sabe se
dice «sin dato» en vez de afirmar que no hay plazo, que es lo contrario de lo que pasa.

Los errores del servidor se leen en castellano y pegados a lo que hay que corregir: lo que
rechaza la fecha —«Esa fecha ya pasó…»— va en el campo, y un 403 nombra el permiso que falta
(`elegir_plantilla_prueba` en la vacante, `mover_postulacion` en la persona). El motivo sigue
siendo obligatorio en las dos llamadas y queda en la auditoría. Desde el 18/11/2026 el de la
persona responde 409 con la vacante archivada, y ese motivo del servidor se lee tal cual.

Comprobarlo: `npx playwright test herramientas/e2e/29-plazo-de-la-prueba.spec.ts` ⚠️ **escribe**:
siembra en el clon sus propias vacantes, una plantilla de prueba, los candidatos de cada estado
y una cuenta de panel de solo lectura, y lo retira al terminar. Necesita las variables de
[TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md).

### ¿Olvidaste tu contraseña? (22/09)

Antes, quien olvidaba su contraseña del panel solo podía pedir que lo invitaran de nuevo. Ahora
`/admin/entrar` tiene **«¿Olvidaste tu contraseña?»** debajo del botón, y el recorrido es el
mismo que el del candidato (ver [02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), «Si
olvidó la contraseña»), con sus propias pantallas y sus propias llamadas:

| Paso | Pantalla | Llamada |
|---|---|---|
| Pedir el enlace con el correo | `/admin/clave` (`ClavePanel.tsx`) | `POST /panel/auth/recuperacion` |
| Elegir la contraseña nueva, **mínimo 12** | `/admin/restablecer?token=…` (`RestablecerPanel.tsx`) | `POST /panel/auth/restablecer` |
| Volver a entrar, con «✓ Contraseña cambiada exitosamente» encima | `/admin/entrar` | — |

El formulario, los textos y las reglas son **los mismos del portal** y viven en
`src/ui/recuperacion/`: el mensaje de enviado es idéntico exista o no la cuenta, «Reenviar
enlace» espera 60 segundos, el token sale de la barra al cargar y no se abre sesión al terminar.
Lo que cambia es el mínimo (12, como la invitación) y que aquí no hay línea de talento: quien no
recibe el correo o tiene la cuenta desactivada sigue pidiendo a su administrador que lo invite
de nuevo, y la caja «Si el correo no llega» de `/admin/clave` lo dice.

⚠️ **En `/admin/entrar` había una caja «¿No puedes entrar?» y se fue el 25/09/2026**, junto con
la bajada bajo el titular. Se quitaron por petición al convertir esa pantalla en una tarjeta
centrada: lo que explicaban sigue donde hace falta, en `/admin/clave`, que es la pantalla a la
que se llega buscándolo. El titular pasó a decir **«Panel de Empresa.»**.

⚠️ **El enlace del correo de equipo cae siempre en `/admin/restablecer`**, lleve o no `/admin`
la dirección del panel configurada en el backend: `/restablecer` a secas es la pantalla del
candidato. Si el mismo correo tiene cuenta en dos empresas, llegan dos correos, uno por cuenta,
y cada enlace cambia solo la contraseña de la suya.

Comprobarlo: `npx playwright test herramientas/e2e/33-recuperar-contrasena.spec.ts`, y del 34 al
36 (móvil, bordes y regresiones). ⚠️ **El 33, el 35 y el 36 escriben**: crean sus cuentas en el
clon, leen el enlace del correo guardado en la base (`correo_enviado`: el backend local no
envía correo) y las retiran al terminar. El 34 no escribe nada. Necesitan las variables de
[TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md).

### Modalidad y ciudad, de una lista (25/09)

El portal ya deja buscar y filtrar vacantes por ciudad y modalidad, y con texto libre «Lima» y
«LIMA» eran dos ciudades. Por eso el formulario de la vacante —el mismo para crear y para
corregir— cambió tres campos:

| Campo | Cómo es ahora |
|---|---|
| **Modalidad** | Un desplegable con Presencial, Híbrido y Remoto. **Obligatorio al crear** |
| **Ciudad** | El mismo catálogo del registro del candidato, agrupado por departamento y con «Fuera del Perú» al final. **Obligatoria al crear si la modalidad es Presencial o Híbrido**; con Remoto es opcional |
| **Zona o referencia (opcional)** | Lo que antes se llamaba «Ubicación»: barrio, distrito o dirección. Se ve en la ficha y no se filtra |

**Las vacantes viejas se corrigen sin obligar a decidir nada.** Si no tienen modalidad o ciudad,
el desplegable dice «Sin indicar» y se puede guardar así; si la modalidad guardada no se parece a
ninguna de las tres, sale como «test (valor anterior)», marcada. La ciudad solo se vuelve a pedir
si alguien **elige** Presencial o Híbrido en una vacante que no la tiene.

⚠️ **Si nadie toca un desplegable, se guarda lo que había, letra por letra.** Una modalidad
guardada como «PRESENCIAL» sigue siendo «PRESENCIAL» al corregir el horario: si se guardara como
«Presencial», el backend lo contaría como un cambio y avisaría en falso a cada postulante en
carrera.

Cambiar la ciudad de una publicada sí avisa, como cualquier dato que ve el candidato: «Ciudad: —
→ Arequipa». La zona aparece en el aviso como «Zona o referencia: antes → ahora». Un código de
ciudad que el backend no reconoce responde «Esa ciudad no está en el catálogo».

Comprobarlo: `npx playwright test herramientas/e2e/39-buscar-vacantes-panel.spec.ts` ⚠️
**escribe**: siembra su propia solicitud, vacantes y postulantes, y lo retira al terminar.
Necesita las variables de [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md).

### Reseñas de empresas: la columna, la ficha y la moderación (28/09)

La empresa que contrató a alguien por EX le deja, a partir del primer mes, de 1 a 5 estrellas y
una opinión. Las demás empresas donde esa persona postula las leen. **No puntúan**: ni la nota, ni
el orden por defecto de la tabla, ni el pase automático, ni el Excel cambian por ellas. Lo que ve
la persona está en [02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), 2.15.

Desde el 29/09/2026 se contrata con **«Contratar»** en la ficha del postulante (ver «Gestión de
personas»), y también sigue valiendo la API. La persona contratada se encuentra en la vista
«Toda la tanda» de su vacante; no hay lista de «contratados pendientes de reseña».

**La columna «Reseñas»**, en todas las pestañas y al final de la tabla:

| Qué | Cómo es |
|---|---|
| Al abrir la vacante | **Apagada.** Se enciende en «Columnas». Encendida por defecto se leería junto a la nota como si pesara en ella |
| Al recargar o cambiar de pestaña | **Vuelve apagada.** Como el resto de la elección de columnas, no se guarda: es la convención de la pantalla, no un fallo |
| La celda | «★ 4,5 (3)» —promedio con coma y cuántas—, o «—» sin reseñas visibles. Pulsarla abre la ficha de esa fila |
| Ordenar | Por promedio y, a igualdad, por cuántas; las «—» siempre al final. El tercer clic vuelve al orden del servidor |
| Quién la ve | Solo quien tiene `ver_resenas_candidato` con alcance en esa vacante: lo dice `puedeVerResenas` del ranking. Sin él la columna no existe y no cuenta como oculta |

**En la ficha del postulante**, al final y a lo ancho, en todas las pestañas, hay dos bloques:

- **«La reseña de [Empresa]»**, el de la empresa autora. Sale solo si la postulación es
  `CONTRATADO` de la propia empresa y quien mira tiene `resenar_contratado` (`puedeResenar`).
  Tiene cinco estados: «Podrás dejar una reseña desde el [fecha]» (aún no toca); el formulario con
  estrellas —se eligen también con las flechas—, opinión de 30 a 1000 caracteres con su contador,
  el aviso de quién la verá y «Publicar reseña»; la reseña con «Editar» y «Borrar» y «Puedes
  cambiarla hasta el [fecha]»; «Ya no se puede cambiar»; y la reseña atenuada con «La plataforma
  la ocultó: [nota]». Si la persona ya respondió, editar avisa antes de guardar que se le
  avisará. Debajo de la respuesta, «Reportar la respuesta», con el estado del reporte cuando lo
  hay. Su ventana, si se cierra con algo escrito en «Cuéntanos más», pregunta antes de tirarlo,
  igual que los pasos del perfil ([02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), 2.15);
  solo elegir el motivo no cuenta.
- **«Reseñas de empresas»**, el de lectura, para quien tiene `ver_resenas_candidato`: el resumen
  con el reparto, las dos más recientes y «Ver todas», con la misma ventana y los mismos filtros
  que el candidato, pero sin «Reportar» ni «Responder». Salen las de todas las empresas, la propia
  incluida, cada una con su autora y la respuesta de la persona debajo («Respuesta de [nombre]»).
  Sin ninguna, «Sin reseñas de empresas».

Si la carga falla, el bloque dice «No pudimos cargar las reseñas» con «Reintentar», y el resto de
la ficha sigue igual. Un 403 o un 404 aquí no pinta nada: es «no te toca verlo».

**Configuración › «Reseñas reportadas»** es de la plataforma y de nadie más: pide
`moderar_resenas` —solo el Administrador de la plataforma lo tiene, y el alta de empresas no lo
copia— **y** ser la plataforma. A cualquier otra empresa el backend le contesta 403 y la sección
ni se pinta. Tiene dos listas, «Pendientes (N)», de la más antigua a la más reciente, y
«Resueltas»; en las dos entran los reportes de reseñas —de la persona— y de respuestas —de la
empresa autora—. Cada tarjeta dice qué se reporta, empresa y persona, estrellas y textos —si se
juzga la respuesta, la reseña va encima de contexto—, motivo, comentario y fecha. «Mantener» y
«Ocultar» exigen las dos una «Nota de la revisión»; vacía o de más de 1000 caracteres, el error
sale junto al campo y no se abre nada. Ocultar es definitivo. Lo retirado antes de revisarse sale
como «Retirada por la empresa» o «Retirada por la persona».

⚠️ **Ninguna de las dos decisiones sale con un clic** (05/10/2026). Con la nota válida, el botón
abre una ventana titulada con la decisión y lo que se juzga —«Ocultar la reseña», «Mantener la
reseña», «Ocultar la respuesta» o «Mantener la respuesta»—, que dice de quién es, lo que va a
pasar —quién leerá la nota y a quién le llega aviso—, repite la nota entera para releerla y acaba en «No se podrá
deshacer.». Solo su botón envía:

| Qué | Cómo es |
|---|---|
| «Volver», Escape, el aspa o tocar fuera | Cierran sin enviar nada. La nota sigue escrita en la tarjeta y el foco vuelve al botón pulsado |
| Mientras guarda | Los dos botones apagados, «Guardando…», y la ventana no se cierra. Un doble clic envía una vez |
| Sale bien | Se cierra, el reporte sale de «Pendientes» y el foco va al título de la sección |
| Ya no estaba pendiente (409): otra persona lo resolvió o se retiró mientras se leía | Se cierra, la lista se refresca y el porqué del servidor queda **encima de la lista**, no en la tarjeta que desaparece. Se quita al cambiar de pestaña |
| Cualquier otro fallo | Se queda abierta con el error dentro, para reintentar sin perder la nota |

La confirmación es solo de esta pantalla: la API resuelve igual sin ella.

Dónde está: `ResenasDeLaFicha.tsx` y la columna en `ranking.ts` (`COLUMNAS_APAGADAS_AL_ABRIR`,
`comparadorDeResenas`), en `src/panel/vacantes/`; la moderación en
`src/panel/configuracion/ResenasReportadas.tsx`; y lo que comparten portal y panel —resumen,
tarjeta, ventana con filtros y selector de estrellas— en `src/ui/resenas/`.

Comprobarlo: `npx playwright test herramientas/e2e/41-resenas-de-empresas.spec.ts` (los
recorridos de punta a punta con una empresa), `42-resenas-entre-empresas.spec.ts` (la empresa B
leyendo, el reporte de una respuesta y, en sus pruebas «Confirmar ·», «QA-01» y «QA-02», la ventana de la
moderación y la pregunta antes de tirar un borrador) y `43-resenas-de-empresas-movil.spec.ts` (375 px, textos
de 1000 caracteres y nombres largos). ⚠️ **Los tres escriben**: siembran sus contrataciones
insertando la transición a `CONTRATADO` con fechas relativas a hoy, y lo retiran al terminar.
Necesitan las variables de [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md). ⚠️ El 41 y el 42 repiten
número con `41-logotipo` y `42-selector-de-columnas`: ver [PENDIENTES.md](PENDIENTES.md).

### Gestión de personas: el menú lateral, los colaboradores y contratar (29/09)

El primer apartado de la ampliación de RR.HH.: la ficha de cada persona que trabaja en la
empresa, el mapa de la empresa (sedes, áreas, cargos y jefes) y contratar sin salir del panel.
El backend trae la `V64` y la `V65`; sus rutas, sus permisos y sus reglas están en `docs/` del
backend (`09-APIS.md`, «Gestión de personas», y `04-ROLES-Y-PERMISOS.md`, «Personas»).

**El armazón.** La barra de pestañas se fue: arriba queda una barra fina con la marca —sigue
siendo el enlace a `/admin` con nombre accesible «Panel del equipo, inicio»—, el nombre de la
empresa y el de la persona con «Salir». A la izquierda, el menú:

| Qué | Cómo es |
|---|---|
| Familias | **Selección** (Vacantes, Pruebas, Simulación y, con `editar_presentacion_empresa`, Perfil de la empresa), **Personas** (Colaboradores) y, al pie y separada, **Configuración**. Una familia sin entradas no sale, y no hay entradas de módulos futuros. La «Pruebas» de plantillas se quitó el 05/10/2026; la de hoy, el índice, entró el 13/11/2026 con `ver_vacantes` y no sale en el menú de respaldo |
| Quién ve qué | Al entrar, el panel pide `GET /panel/sesion` (nombre, correo, empresa y permisos con su alcance) y pinta solo lo que cada uno puede usar, con los permisos que ya exigía cada pantalla. «Colaboradores» pide `ver_colaboradores` con alcance `TODO`. **El Administrador no ve «Vacantes»**, porque esas pantallas ya le daban 403. Si la sesión no carga, salen las tres entradas de siempre —Vacantes, Simulación y Configuración— y el panel sigue funcionando. Es solo para pintar: quien decide sigue siendo el backend |
| Entrada activa | También en las rutas hijas: `/admin/vacantes/:id` y `/admin/archivadas` marcan «Vacantes»; `/admin/colaboradores/:id`, «Colaboradores»; `/admin/empresa`, «Perfil de la empresa». `/admin/pruebas` marca «Pruebas», pero `/admin/pruebas/versiones/:id` no: es de la sección retirada y lleva a Vacantes |
| Plegar | «Plegar menú» deja una columna de iconos; cada uno conserva su nombre accesible y lo enseña como tooltip. Se recuerda en ese navegador (`renaser_panel_menu_plegado`); sin almacenamiento, sale desplegado |
| Menos de 1024 px | El menú se oculta y «Menú», en la barra, lo abre como un cajón. Se cierra al elegir una entrada, con Escape o al tocar fuera; el foco no sale de él mientras está abierto y vuelve a «Menú» al cerrarlo |

Ninguna dirección de página cambió, y el nombre de la barra sale de la sesión: el de la
invitación queda de respaldo.

**Colaboradores** (`/admin/colaboradores`). Una tabla por apellidos, en páginas de 50 servidas por
el backend: nombre, documento, cargo, área y sede vigentes, jefe, ingreso, fin de contrato y
estado —«Por ingresar», «Activo» o «Cesado», calculados en hora de Lima—. El fin de contrato
lleva «vence en N días» a 30 días o menos, y «vencido» si ya pasó y la persona sigue activa,
explicando que entonces su contrato pasa a indefinido. Filtros: estado (por defecto Activos y Por
ingresar), sede, área, cargo, **«Contratos por vencer», que incluye los ya vencidos de personas
activas**, y la búsqueda por nombre o documento, con el contador «N colaboradores». Con
`editar_colaboradores`, «Nuevo colaborador» y «Cargar Excel». Arriba, si los hay, **«N personas
contratadas por selección esperan su alta»**: cada una con «Dar de alta» y «No dar de alta», que
pide un motivo.

**La ficha** (`/admin/colaboradores/:id`) tiene tres pestañas: **Perfil** (identidad, contacto,
domicilio y formación; «Editar» corrige sin historial), **Puesto y contrato** (la situación
vigente hoy, el periodo, los cambios programados con «Anular», y «Registrar un cambio» y
«Registrar el cese», o «Reingresar» y «Anular el cese» si está cesada) e **Historial** (cada
cambio como «antes → después», con motivo, quién y cuándo; los anulados, tachados). Si vino de
selección, la cabecera dice «Contratado por la vacante {título}», con enlace mientras la vacante
exista. **Sin `ver_sueldos` el sueldo no aparece en ninguna parte**, y un ajuste que solo toca el
sueldo no sale ni en «Cambios programados», ni en el historial, ni en el aviso del cese.

**El alta** (`/admin/colaboradores/nuevo`) es un formulario en tres bloques. Un documento que ya
tiene ficha se rechaza con un aviso que toma el foco y enlaza a esa ficha; si está cesada, lleva a
reingresarla. **La carga por Excel** es un panel en tres pasos —descargar la plantilla, subir el
archivo, ver el resultado—: es todo o nada, y si algo falla **la pantalla enseña todos los errores
en una tabla** (fila, columna, valor y qué pasa) sin haber guardado nada.

**Contratar, desde la ficha del postulante.** En la ficha que se despliega en el ranking sale
**«Contratar»** si el backend dice `puedeContratar`: la postulación no está terminada y quien
mira puede decidir la contratación sobre ella (Dirección y el responsable del área; Talento no),
en cualquier etapa. El modal «Contratar a {nombre}» dice la vacante y la etapa; fuera de Decisión
avisa de que cierra el proceso sin pasar por las etapas que faltan —desde la V95 no lo dice
tampoco en el «por confirmar» de la última etapa del recorrido, porque ya no falta ninguna—; pide un motivo y dice «No se
le envía ningún correo». Confirmar registra la decisión en verde y la postulación pasa a
Contratado; un error conserva el motivo. Después ofrece **«Dar de alta como colaborador»** con
`editar_colaboradores`, que abre el alta precargada con lo que ya se sabe (`?postulacion=`). Una
postulación ya contratada enseña «Dar de alta como colaborador» o «Ver su ficha de colaborador».

**Configuración › «Sedes» y «Cargos»**, junto a «Áreas» y con su mismo patrón. Las ve todo el
equipo; las acciones —añadir, editar o renombrar, desactivar y reactivar— solo con
`editar_estructura`. Los cargos son los puestos de siempre: renombrar uno avisa antes de que el
nombre cambia en todas partes, vacantes incluidas.

**Un formulario abierto no se pierde si la sesión caduca.** Los formularios de esta entrega
retienen la sesión (`useRetenerLaSesion`, en `src/panel/Sesion.tsx`): un 401 al guardar no salta a
«Entrar», sino que el formulario dice «Tu sesión caducó y esto no se guardó. Lo que escribiste
sigue aquí», con un enlace para entrar en otra pestaña y volver a guardar. Si se cierra sin
haber vuelto a entrar, entonces sí se va a «Entrar». Junto a eso, `src/panel/ui/Envio.tsx` da a
esos formularios un solo envío por clic (`useUnaVez`) y un aviso de fallo que toma el foco
(`AvisoDeFallo`), porque un botón desactivado al enviar suelta el foco fuera del modal.

Dónde está: `src/panel/Armazon.tsx` y `src/panel/menu.ts` (las reglas del menú, sin pintar
nada); `src/panel/colaboradores/`; `src/panel/configuracion/Sedes.tsx` y `Cargos.tsx`;
`src/panel/vacantes/ContratarDesdeLaFicha.tsx`; y `src/panel/ui/Envio.tsx`.

Comprobarlo: `npx playwright test herramientas/e2e/44-gestion-de-personas.spec.ts` (los siete
recorridos de la spec: el menú por rol, plegado y en cajón; el alta y el documento duplicado;
contratar y dar de alta; la carga con errores y la válida; cambios programados y su anulación; el
cese y el reingreso; y el sueldo oculto en pantalla y en la API) y
`45-gestion-de-personas-regresiones.spec.ts` (lo que encontró QA en el navegador). ⚠️ **Los dos
escriben**: siembran estructura, cuentas, vacantes, postulaciones y colaboradores con la marca `QA-PERSONAS-3E62`
o un DNI al azar y fechas relativas a hoy en Lima, y lo retiran al terminar. ⚠️ El 44 repite
número con `44-veredicto-solo-en-el-perfil`: ver [PENDIENTES.md](PENDIENTES.md).

### El celular del colaborador, con su forma, y el campo con error a la vista (12/11)

**«Celular · opcional» es el mismo campo que el del portal**, en el alta, en el alta desde un
contratado y al editar el perfil: el «+51» delante, solo cifras agrupadas como «987 654 321», sin
décima cifra, lo pegado limpiado o rechazado con el mensaje de la regla, y con «+» o «00» delante,
un número de otro país (el detalle, en [02-QUE-VE-EL-CANDIDATO](02-QUE-VE-EL-CANDIDATO.md), 2.3).
Puede quedar vacío. Se guarda como el de la cuenta, «+51987654321», y la pestaña Perfil lo enseña
«+51 987 654 321»; uno de otro país, tal cual se guardó.

- **Alta desde un contratado.** Llega con el celular de su cuenta, aunque el CV diga otro. Si la
  cuenta no tiene, el que la IA leyó del CV, pero solo si cumple la regla; si no, vacío.
- **Un celular guardado antes de esta regla** que no la cumple («01-4567890») se ve tal cual en
  la ficha. Al editar, el campo lo enseña sin máscara ni «+51»; si RR.HH. no lo toca, el resto se
  guarda sin obligarle a corregirlo. En cuanto lo cambia, se aplica la máscara y ya no se guarda un
  valor que no cumpla la regla; también puede vaciarlo. Los guardados antes no se convirtieron.
- **La carga por Excel** comprueba la columna Celular con la misma regla: una celda que no vale es
  un error más de la tabla —fila, columna Celular, el valor y el mensaje— y el archivo entero se
  rechaza. Una celda vacía no toca el celular de quien ya tiene ficha; la que trae el mismo valor
  que ya estaba guardado no es error ni cambio; y un número que Excel guardó como cifra
  (987654321) vale igual que escrito como texto.
- Una petición directa con un celular que no vale responde 400 con el mismo mensaje y no guarda
  nada (`docs/09-APIS.md` del backend, «Gestión de personas»).

**Al guardar con algo que corregir, el campo con error se ve entero**, con su etiqueta y su
mensaje, por debajo de lo que va fijo arriba —la barra del panel, o la cabecera del portal en sus
puertas—, en el escritorio y a 390 × 844. Vale para entrar, la invitación, el alta y la edición del
colaborador, descartar, el plazo de la prueba de una persona y las reseñas de la ficha; en una
ventana se mueve su cuerpo. Antes lo de arriba tapaba la etiqueta.
Con Tab y Shift+Tab todavía no: ver [PENDIENTES.md](PENDIENTES.md). Cómo se hace, en
[MAPA-DEL-CODIGO](MAPA-DEL-CODIGO.md), «Dependencias».

Dónde está: `src/ui/campos/CampoCelular.tsx` y `mascaraCelular.ts`, `src/dominio/celular.ts`,
`src/panel/colaboradores/Campos.tsx` y `formulario.ts`, y `src/ui/campos/enfocarSinTapar.ts`.

Comprobarlo: `npx playwright test herramientas/e2e/61-celular-con-formato.spec.ts
herramientas/e2e/63-campo-con-error-a-la-vista.spec.ts`, y el FB-01 de
`29-plazo-de-la-prueba.spec.ts`. ⚠️ **Escriben**: cuentas con correo único (`qa.cel.999.*`,
`qa.campo.vista.*`), lo del panel con la marca de `ayuda-personas` y DNI al azar, y el 63 también
reseñas con la de `ayuda-resenas`; lo retiran al terminar. El 61 deja la beta de WhatsApp como
estaba. ⚠️ El 61 repite número con `61-perfil-hasta-el-cierre`: ver
[PENDIENTES.md](PENDIENTES.md). Las unitarias, en
`mascaraCelular.test.ts`, `CampoCelular.test.tsx`, `celular.test.ts` y `enfocarSinTapar.test.ts`;
en el backend, `CelularTest`.

### Las preguntas propias de cada vacante (30/09)

Hasta ahora, para que quien postula respondiera preguntas, alguien tenía que llenar un Excel con
los 15 formatos del método de RENASER. Desde el 30/09/2026 **cada empresa escribe, en el panel y
para cada vacante, las preguntas de su Perfil Integral**: cuatro tipos, agrupados en criterios con
nombre que suman 100 puntos. Es la **fase 1**; la fase 2 —la prueba técnica con el mismo
editor— llegó el 01/10/2026 y está en «La prueba técnica de cada vacante nueva», más abajo. El
backend trae la `V66`; sus rutas y reglas están
en `docs/` del backend (`09-APIS.md`, «Las preguntas propias de la vacante», y
`CALIFICACION-CON-IA.md`).

**De dónde salen las preguntas.** En el detalle de la vacante, dentro de «Qué responderá quien
postule», **«De dónde salen sus preguntas»** ofrece tres opciones:

| Opción | Cuándo sale |
|---|---|
| **Preguntas propias de esta vacante** | Siempre, y la primera. **Toda vacante nueva nace con ella marcada**, también en RENASER (decisión del usuario del 30/09/2026). Al lado, «Sus preguntas propias» dice cómo van —«Sin preguntas», «Borrador» o «Publicadas», con sus puntos— y «Escribir las preguntas →» lleva al editor |
| **El banco de la empresa para su nivel** | Solo si la empresa tiene uno **propio** publicado para ese nivel (`bancoDelNivelPropio`). A las demás no se les habla de un banco que no tienen |
| **El banco de RENASER para su nivel** | Solo en una vacante de antes que lo rinde prestado (`bancoPrestado`), con su nombre real. Si se elige otra opción, desaparece y no se puede volver a elegir. **Desde el 16/10/2026 (`V74`) esa versión está fijada en la vacante** y el nombre y los minutos salen de `bancoFijo`, del detalle: el banco de RENASER ya no sale en la lista de versiones de una empresa cliente, y buscarlo ahí diría «no hay ningún banco publicado» sobre una vacante que sí tiene examen |
| **Sin evaluación** | Siempre. Quien postule no responde preguntas: lo siguiente que rinde es la etapa técnica |

Cada elección se guarda al marcarla. **Desde la primera postulación no se puede cambiar**: el
servidor responde 409 con el motivo, y se enseña en el aviso común de la sección. Mientras se
guarda, las opciones no se apagan —con el teclado, cada flecha marca y guarda la siguiente, y un
radio desactivado soltaba el foco—: el cambio en vuelo simplemente se ignora. **Con preguntas
propias, la vacante no se publica hasta tenerlas publicadas**, y el cartel «Todo listo» y el botón
de publicar miran esa misma regla.

**El editor** (`/admin/vacantes/:id/preguntas`). Arriba, **la cabecera fija**: el estado, cuántos
puntos van de 100, cuántos criterios y preguntas, una barra hasta 100 con un tramo por criterio y,
si algo frena la publicación, la pastilla «⚠ N por arreglar →», que lleva de falta en falta (desde
el 07/10/2026; ver «Los puntos explicados donde se escriben», más abajo). Queda pegada justo debajo de
la cabecera del panel al bajar (ver `--alto-cabecera-panel`, más abajo). Es la misma del editor de
la prueba desde el 05/10/2026, y sus criterios también se pliegan: ver «Un editor de la prueba más
simple», más abajo. Debajo, un bloque por criterio —nombre, «qué evalúa» y sus puntos, que se suman
solos— con sus preguntas, cada una con su tipo y sus puntos:

- **Abierta**, con «Qué debe tener una buena respuesta», que solo lee la IA.
- **Opción única** y **opción múltiple**, con los puntos de cada opción; en la múltiple una opción
  puede restar.
- **Escala**, con sus niveles en orden, los puntos de cada uno y un rótulo opcional por nivel.

Quien no quiere pensar en criterios no está obligado: la primera pregunta sin criterio crea
«General». Se escriben además **la guía de calificación** para la IA y los **minutos estimados**, y
criterios y preguntas se ordenan con flechas. **El balance lo cuadra el servidor**: cada cambio
devuelve el editor entero y se pinta tal cual, con los avisos que frenan la publicación —la suma
no da 100, una pregunta sin criterio…— escritos cada uno en su sitio. **«Publicar las preguntas»
con algo pendiente no llama al servidor**: baja a la primera falta (desde el 07/10/2026).

- **«Copiar de otra vacante»** abre las vacantes de la misma empresa con preguntas publicadas,
  con búsqueda por nombre y filtro por nivel, deja ver sus preguntas antes y, si ya hay un
  borrador, pide confirmar que lo reemplaza.
- **«Recomendaciones por IA»** completa lo que falta, no empieza de cero: antes de pedirla dice
  cuántos puntos va a proponer, y con el borrador en 100 no llama a nadie. La propuesta llega por
  sondeo; con la IA apagada o sin cupo se dice como un estado, no como un error. **Nada se agrega
  solo**: cada criterio y cada pregunta tiene «Agregar», y hay «Agregar todo».
- **Las publicadas se leen, salvo dos cosas que alcanzan a todos a la vez.** Los puntos: al
  guardarlos pide confirmar y **se recalcula a todos al instante, sin IA**. Y las instrucciones de
  la IA —la guía, el «qué evalúa» y el «qué debe tener»—: con «Sí, volver a calificar» **se vuelve
  a calificar a quien ya tenía nota**, y el editor cuenta cómo va, con «Reintentar» para quien se quedó con la guía anterior.
  Si la IA está apagada, la empresa suspendida o sin saldo, no se guarda nada y una ventana dice el
  motivo, **con el texto que manda el servidor**. Mientras nadie haya postulado, lo que se hace es
  abrir un borrador. Sin `editar_vacante` —o con la vacante cerrada o archivada— todo se ve en
  lectura: lo dice `puedeEditar` del propio editor.

**En la ficha del candidato**, dentro del Perfil Integral, cada criterio sale con su nota y de
dónde viene —«Conocimiento contable 24/30 · Sistema 8/10 + IA 16/20»—; al abrirlo, sus preguntas
con lo que respondió o marcó, lo que sacó y, en las abiertas, la explicación y la cita de la IA.
**Un criterio con una abierta sin calificar se ve pendiente, no con una nota parcial.** Quien tiene
`ajustar_nota` (lo dice `puedeAjustar` del desglose) ajusta una abierta —o la califica si la IA no
pudo— con motivo obligatorio; la nota de la IA se sigue viendo al lado, y **ajustar no mueve a nadie
de etapa**.

**En el listado de vacantes, la columna se llama «Evaluación»** y dice, en corto, lo que responde
quien postule: «Preguntas propias · Sin preguntas», «· Borrador» o «· Publicadas», «Banco de la
empresa por nivel», «Banco de RENASER por nivel» o «Sin evaluación». Antes decía «Evaluación del
banco · Encendida», también con preguntas propias, y como toda vacante nueva nace con ellas
engañaba en casi todas. El estado de las propias va en una pieza que no se parte: la celda es
estrecha y «Preguntas propias · Sin» / «preguntas» se leía como otra cosa.

**El armazón publica su alto.** La cabecera del panel es fija arriba, y lo que una pantalla quiera
pegar debajo —el balance del editor— necesita saber cuánto mide. `src/panel/altoDeLaCabecera.ts` la
**mide** y deja el resultado en `--alto-cabecera-panel`, en el padre de la cabecera, así que lo
heredan todas las pantallas del panel; se vuelve a medir al girar el teléfono o cambiar el ancho.
**Se mide, no se escribe**: un número fijo se queda viejo al cambiar la barra, que es lo que le
pasó a `--alto-cabecera` del portal.

⚠️ **La IA no se puede probar en el preview del harness**: corre sin cola de mensajes y con la
calificación apagada, así que las recomendaciones, la calificación de las abiertas y la
recalificación se prueban en el backend con el agente simulado, y en los e2e sembrando las notas
por SQL. Mirarlo de verdad pide un backend local con la cola y la IA encendidas.

Dónde está: `src/panel/vacantes/preguntas/` —`OrigenDeLasPreguntas.tsx`, `EditorDePreguntas.tsx`,
`PreguntasPublicadas.tsx`, `CopiarDeOtraVacante.tsx`, `Recomendaciones.tsx` y
`DesglosePorPuntos.tsx`—, `src/panel/api/preguntasPropias.ts`, la columna en
`src/panel/vacantes/Vacantes.tsx` y `src/panel/altoDeLaCabecera.ts`. El portal responde los cuatro
tipos en `src/paginas/evaluacion/Formatos.tsx` (ver
[02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), «2.8 Evaluación»).

Comprobarlo: `npx playwright test herramientas/e2e/45-preguntas-propias.spec.ts
herramientas/e2e/46-preguntas-propias-qa.spec.ts
herramientas/e2e/47-preguntas-propias-calificacion.spec.ts`, junto con `14-vacante.spec.ts`. ⚠️
**Escriben**: siembran vacantes, cuentas y una segunda empresa con la marca `QA-PP-0553`, casi todo
por la API y por SQL solo lo que la API ya no deja crear —una vacante con el banco prestado— o lo
que la IA apagada no produce; al terminar retiran las cuentas y marcan eliminadas las vacantes.
Las unitarias, en `src/panel/vacantes/preguntas/*.test.*` y `Formatos.test.tsx`; en el backend,
`FlujoPreguntasPropiasIT`. ⚠️ El 45 repite número con `45-gestion-de-personas-regresiones`: ver
[PENDIENTES.md](PENDIENTES.md). Lo que QA dejó para decidir está en [PENDIENTES.md](PENDIENTES.md).

### La prueba técnica de cada vacante nueva (01/10)

Desde el 01/10/2026 **toda vacante nueva escribe su prueba técnica en el mismo editor** que sus
preguntas propias, también en RENASER. Las plantillas, el cuestionario CAZATALENTOS y la ficha ya
no se le ofrecen; **una vacante de antes sigue viendo lo de siempre**. Lo distingue
`instrumentoEtapaTecnica === 'PRUEBA_PROPIA'` (`rindeLaPruebaPropia`). El backend trae la `V67`; sus
rutas, en `docs/` del backend (`09-APIS.md`, «La prueba técnica escrita en el editor», y
`PRUEBA-DEL-PUESTO.md`).

**El bloque de la vacante.** En «Qué responderá quien postule», el bloque de la prueba **no tiene
nada que elegir**: ni «Qué rendirá en la etapa técnica», ni «Qué prueba del puesto rendirá», ni
«Cuánto tiempo tendrá», ni la tarjeta de la ficha, ni —desde el 05/10/2026— «Plazos de la prueba».
Enseña el estado —«Sin prueba», «Borrador · 70 de 100 puntos · 2 entregables», «Publicada · 5
criterios · 2 entregables · 90 min» o, sin entregables, «Publicada · 3 criterios · 12 preguntas ·
sin cronómetro»— y «Armar la prueba →». «Pesos de la decisión» va aparte: ver «Pesos de la
decisión, también con candidatos dentro».
**Publicar la vacante exige la prueba publicada**, y el cartel «Todo listo», el botón de publicar
y `loQueFaltaParaPublicar.ts` miran la misma regla (`usePruebaLista`).

**El editor** (`/admin/vacantes/:id/prueba`). Es el de las preguntas propias —bloques, balance,
publicadas, recomendaciones y copia— elegido con un modo (`preguntas/modo.tsx`: `MODO_PRUEBA`
cambia la ruta de la API, la clave de la consulta y los textos), más un caso opcional, los
archivos que se piden, la configuración con el tiempo y la fecha límite, y **la parte calificada de
cada criterio**: lo que no suman sus cerradas, que califica la IA o una persona (en pantalla,
«Abiertas y archivos» desde el 07/10/2026). **Las abiertas no
llevan puntos**, solo su «Qué debe tener una buena respuesta». Cómo es desde el 05/10/2026, en «Un
editor de la prueba más simple», más abajo.

«Publicar la prueba» con algo pendiente no llama al servidor: baja a la primera falta, que está
escrita en su sitio (desde el 07/10/2026). Hasta que alguien
empiece a rendirla se puede abrir un borrador desde la publicada; desde entonces solo se cambian
los puntos, las instrucciones de la IA y la fecha límite. Sin `editar_vacante`, todo en lectura.

**La pestaña «Prueba» de la ficha** (`PruebaDelCandidato.tsx`, sobre
`GET /postulaciones/{id}/prueba-propia`): cada criterio con su nota y de dónde sale —«Sistema 8/10
+ IA 16/20» o «Sistema 8/10 + persona pendiente»—; al abrirlo, sus cerradas con la opción marcada,
sus abiertas —con el archivo de la pregunta junto a su respuesta (`preguntaId`, desde el
05/10/2026)— y los entregables generales que mira; la explicación de la IA y quién ajustó, cuándo y
por qué.
Arriba, la nota de la etapa o qué falta para tenerla. Quien tiene `ajustar_nota` (lo dice
`puedeAjustar`) ajusta o pone **solo la parte calificada**, de 0 a sus puntos y con motivo; si era
lo último que faltaba, la persona pasa a «por confirmar». No se mezcla con la rúbrica de las
plantillas (`CriteriosDeEtapa`).

**El ranking y el Excel.** Las columnas de criterio se agrupan por la **`clave`** que manda el
servidor (`prueba:<id>`, `banco:<id>`; `claveDeLaNota` en `ranking.ts`), no por el nombre: dos
«Comunicación» de dos vacantes no se juntan. Un criterio pendiente dice «pendiente» y uno de
persona sin nota queda en blanco. En «Perfil Integral», una vacante con preguntas propias suma una
columna por criterio de su banco junto a las del currículum. Mientras dure una recalificación, la
fila dice «Recalificando con la guía nueva», en las dos pestañas. «Las notas de la prueba, para la
tanda entera» (`LaTandaDeLaPrueba`) es solo de las plantillas y no sale en una vacante nueva.

**Quien dejó vencer el tiempo con algo sin responder o sin subir** sale desde el 18/11/2026 en la
tabla como «No la completó», solo en «Toda la tanda», y en el Excel con la nota en blanco; desde su
ficha se le da más tiempo o se descarta. La lista plegada «No completaron la prueba (N)» que había
debajo del ranking se retiró. Ver «Las pruebas sin completar, en la tabla, y «Darle más tiempo»».

**La personalización de las pruebas ya no existe**, y desde el 05/10/2026 tampoco la pantalla de
pruebas que la ofrecía: las vacantes nuevas escriben la suya en «Armar la prueba». Ver «La sección
«Pruebas» se retiró», más abajo. La «Pruebas» que volvió al menú el 13/11/2026 solo lista y copia
lo escrito en este editor: ver ««Pruebas»: el índice de lo escrito en el editor».

⚠️ **Lo visual lo comprueba el usuario**: el editor, la ficha y los rankings van detrás del inicio
de sesión del panel. Y la IA, como en la fase 1, se prueba con el agente simulado y sembrando sus
notas, no en el preview.

Dónde está: `src/panel/vacantes/preguntas/` —`PruebaDeLaVacante.tsx`, `EditorDeLaPrueba.tsx`,
`CriterioDePrueba.tsx`, `modo.tsx`—, `src/panel/vacantes/PruebaDelCandidato.tsx`,
`src/panel/vacantes/MasTiempoDeLaPrueba.tsx`, `src/panel/api/pruebaPropia.ts` y la clave en
`src/panel/vacantes/ranking.ts`. El portal, en [02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md),
«2.9 Prueba del puesto».

Comprobarlo: `npx playwright test herramientas/e2e/48-prueba-del-puesto-con-el-editor.spec.ts
herramientas/e2e/49-prueba-del-puesto-con-el-editor-regresiones.spec.ts
herramientas/e2e/50-editores-de-la-vacante-rutas-comunes.spec.ts`. ⚠️ **Escriben** en el clon
y lo retiran al terminar (marca `QA-PE-0067`); el reloj se adelanta en la base y el barrido de 60 s
del backend cierra el intento, por eso «recorrido 6» de la 48 y «H-02» de la 49 se dan 3 minutos.
La 50 va solo por la API: recorre las rutas que comparten los dos editores —las preguntas propias y
la prueba— y las de la ficha con tres sesiones (quien edita, quien solo ve y otra empresa), para que
contesten igual en los dos. Las unitarias, en `src/panel/vacantes/preguntas/*.test.*`; en el
backend, `FlujoPruebaPropiaIT`.

### Un editor de la prueba más simple (05-06/10)

Pedir un archivo para una pregunta costaba cuatro pasos y el caso obligaba aunque la prueba no
girara en torno a uno. Desde el 05-06/10/2026 el editor de la prueba (`/admin/vacantes/:id/prueba`)
va en este orden: **cabecera fija → «Escenario o caso práctico (opcional)», plegado → «Criterios y
preguntas» → «Guía de calificación para la IA» → «Entregables generales (opcional)»**. No hay
selector de tipo ni la palabra «cuestionario», tampoco en la vacante ni en el portal. El backend
trae la `V68` y la `V69` (`docs/` del backend, `PRUEBA-DEL-PUESTO.md`, «El editor más simple»).

**La cabecera fija** (`CabeceraFija.tsx`) se queda arriba al bajar con el estado, el balance «80 de
100 pts», el resumen, el chip del tiempo —«90 min · hasta vie 10/10, 23:59» o «Sin cronómetro ·
hasta …», en el color de duda si faltan los minutos o la fecha, o si la fecha ya pasó—, «Configuración» y
«Publicar».

- **Desde 56rem de ancho de la cabecera** (no de la ventana: el menú lateral se pliega) todo va en
  una fila, con la barra por criterio debajo: un tramo por criterio en azules que se aclaran y lo
  que falta en gris; al pasar el cursor, cada tramo dice su criterio y sus puntos. Más estrecha, la
  pastilla de las faltas baja a su propia línea, y el chip y «Configuración» a la siguiente. Sin
  «Publicar» —publicada o en lectura— no queda
  una columna vacía.
- **Las faltas no se listan en la cabecera** (desde el 07/10/2026): cada una está escrita en su
  sitio y la pastilla «⚠ N por arreglar →» lleva de una en una. Los textos son los del servidor
  (`navegacion.ts` los reconoce). El detalle, en «Los puntos explicados donde se escriben», más
  abajo.
- **En el teléfono**: estado, balance y «Publicar» en una línea; debajo, la pastilla, el chip con
  «Configuración» y la barra. Su alto se mide en `--alto-cabecera-fija`, para que lo que se baja a
  ver desde una falta quede debajo de ella.

**Los criterios se pliegan.** Plegado, cada uno es una línea con puntos, desglose, preguntas y
archivos —«Análisis financiero · 30 pts (sistema 5 + IA 25) · 2 preguntas · 1 archivo»—, con borde
y punto de duda si le falta algo. Al entrar están plegados salvo el recién creado y los que tienen
una falta; encima, «Desplegar todo» y «Plegar todo». Desplegado: «Qué evalúa», sus faltas y sus
preguntas. Desde el 07/10/2026 ya no repite «Parte calificada» ni «Mira»: el reparto lo dice su
línea. Plegar funciona también en lectura.

**Los puntos del criterio** (`V69`). El lápiz pide nombre, «Qué evalúa», **«Puntos del criterio»**
—lo que vale entero, cerradas incluidas— y quién califica. Debajo dice en vivo el reparto (desde
el 07/10/2026): «Cerradas: 20 pts · Abiertas y archivos: 20 pts, los califica [La IA ▾]», o
«Cerradas: 40 pts · Todo lo puntúa el sistema» si las cerradas lo suman todo, y «Si luego cambian
sus cerradas, el criterio sigue valiendo lo mismo: lo que se ajusta son los puntos de abiertas y
archivos». Si lo pasan, la falta «Las cerradas de «X» suman N y el criterio vale T». Sin
calificador, la línea del criterio dice «N sin asignar», el selector «Elige quién» —nunca se da
por hecha la IA— y su falta lleva al lápiz. **Ya no tiene «Mira».**

**Los archivos se piden donde se usan** (`Entregables.tsx`):

- **Desde la pregunta**, «Pedir un archivo para esta pregunta»: nombre, formato (archivo, enlace o
  los dos), si es obligatorio y «Qué debe tener una buena entrega». Uno por pregunta, y se quita con
  ✕. Con «Enlace» en un criterio de IA avisa en el momento: «La IA no abre enlaces…».
- **Generales**, al final, con lo mismo más **«Cubre»**: «Toda la prueba» o «Estas preguntas», con
  una casilla por número. Sin ninguno: «Ninguno. Úsalo solo si un archivo reúne varias respuestas».
- **«Mira» lo deduce el servidor**: el archivo de cada pregunta del criterio y los generales que
  cubren toda la prueba o alguna de sus preguntas. Desde el 07/10/2026 el editor no lo enseña.

**El caso** (`CasoYGuia.tsx`) sale plegado, con «Agregar un caso»: enunciado y PDF o Word. «Quitar el
caso» con algo escrito pide confirmación y solo borra eso; uno abierto sin nada no se guarda. Bajo
el adjunto ya no dice «Va también en el correo…», que dejó de ser cierto el 03/10/2026. Bajo la
guía para la IA: «Vale para todo lo que califica la IA en esta prueba…».

**La configuración** (`ConfiguracionDeLaPrueba.tsx`) es un panel lateral que se abre desde
«Configuración» (en el teléfono ocupa la pantalla):

- **Tiempo**: «Cronometrada N min» (5 como mínimo) o «Sin cronómetro». Sin días.
- **Fecha límite para dar la prueba**, en hora de Lima: la de la vacante (`prueba_cierra_en`).
  Vacía, dice «Obligatoria para publicar la prueba». Se puede poner antes de publicar, no se copia
  con la prueba y, con la prueba publicada y alguien ya en la etapa técnica, pide un motivo, que
  queda en la auditoría. «Listo» guarda primero el tiempo y lo demás (`PUT …/borrador`) y luego la
  fecha (`PUT …/fecha-limite`); lo que el servidor rechazaría de la fecha se dice antes, para que no
  quede guardada la mitad. Con la prueba publicada y sin borrador solo se cambia la fecha.
- **Materiales y herramientas permitidas**, opcionales.
- **La guía «!»** (`Guia.tsx`), junto a «Tiempo» y a la fecha. Textos cortos (decisión del usuario):
  - Tiempo: «Cronometrada: N minutos desde que la abre, nunca después de la fecha límite. Sin
    cronómetro: hasta la fecha límite.»
  - Fecha: «Después de esta fecha nadie puede entregar. No se copia con la prueba. Para dar más
    plazo a una persona, hazlo desde su ficha.»

  Se abre al pasar el cursor, con el teclado o al tocar; se lee a 16 px en blanco sobre casi negro.
  En el escritorio sale fuera del panel, a su lado y a la altura de la etiqueta; si ahí no cabe
  —por debajo de unos 800 px—, en su propia línea bajo la etiqueta. **Nunca tapa los controles de
  su campo.** Se cierra al pulsar fuera, sobre ella, con una segunda pulsación del «!» y con Escape
  (que no cierra el panel), y se esconde si su etiqueta sale de la vista. El «!» mide 44 px. Funciona
  en lectura.

**El reloj** lo pone el servidor: al abrirla, una cronometrada vence a los N minutos o en la fecha,
lo que llegue antes, y una sin cronómetro en la fecha. Mover la fecha no alarga el reloj de quien
ya abrió una cronometrada. El plazo propio de una persona sigue en su ficha y sigue mandando.

**Publicar** ya no exige el enunciado ni los días; exige la fecha futura, los minutos si es
cronometrada, que todo entregable lo califique alguien («nadie lo califica») y que un general cubra
algo.

**«Cambiar los puntos»** de una publicada pide el total de cada criterio, que se ve en su línea
plegada, y bajo él dice el reparto como el lápiz pero sin selector: «Cerradas: 60 pts · Abiertas y
archivos: 40 pts, los califica la IA» (07/10/2026). Un total que no es un entero de 0 a 100 no se
envía: despliega su criterio y lleva al campo, debajo de la cabecera fija. Si el servidor responde
400, la falta de la suma dice lo que suma lo escrito, o ninguna suma si algo lleva decimales. En el
banco «Cambiar los puntos» abre con los criterios desplegados —sus únicos campos son los puntos de
sus preguntas— y un 400 lleva a esa pregunta con el aviso bajo su campo; desde el 07/10/2026 su 400
también da la suma de lo escrito, o ninguna si algo no es entero, y el formulario no envía puntos
fuera de 0..100 en una pregunta ni de −100..100 en una opción.

**El editor del banco** (`/admin/vacantes/:id/preguntas`) gana la misma cabecera fija —estado,
balance, barra por criterio, «Publicar las preguntas» y la pastilla de las faltas— y los criterios
plegables, con la misma línea sin archivos. **Solo cambia la interfaz**: sus reglas, sus datos, su
cálculo y su API son los de siempre, y su guía para la IA y sus minutos siguen donde estaban.

**El ancho** (decisión del usuario): los dos editores pasan al carril del panel, `--ancho-panel`
(120rem), centrado, como la tabla y la ficha de la vacante. Lo que es una fila —la cabecera, la
línea de cada criterio, las tarjetas de pregunta y los entregables— usa el carril entero; lo que se
lee o se escribe conserva su medida: `--ancho-bloque` (60rem) para formularios y carteles,
`--medida-bloque` para lo que se lee —enunciados, opciones o niveles, «Qué evalúa» y «Qué debe
tener»—, token local del editor (`EditorDePreguntas.module.css`) que pasó de 72ch a 100ch el
07/10/2026 sin pasar del ancho de su tarjeta; formularios, prosa (`--medida`) y móvil no cambiaron.
**Una línea de criterio sin botones** —publicada, vista previa, sin `editar_vacante` o en
«Cambiar los puntos» del banco— lleva sus puntos y su resumen al borde derecho
(`.cabeceraSinBotones`); con botones siguen tras el nombre.

**Una vacante con plantilla no cambia**: sigue con «Plazos de la prueba» en su configuración, que
funciona igual.

Dónde está: `src/panel/vacantes/preguntas/` —`EditorDeLaPrueba.tsx`, `CabeceraFija.tsx`,
`navegacion.ts`, `ConfiguracionDeLaPrueba.tsx`, `Guia.tsx`, `Entregables.tsx`, `CasoYGuia.tsx`,
`CriterioDePrueba.tsx`, `BloqueCriterio.tsx`, `VistaDeVersion.tsx` y `PreguntasPublicadas.tsx`—,
`src/panel/vacantes/PruebaDelCandidato.tsx` y `src/panel/api/pruebaPropia.ts`. El portal, en
[02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), «2.9 Prueba del puesto».

⚠️ **Lo visual lo comprueba el usuario**: el editor, la configuración y la guía van detrás del
inicio de sesión del panel.

Comprobarlo: `npx playwright test herramientas/e2e/52-editor-de-la-prueba-mas-simple.spec.ts
herramientas/e2e/53-editor-de-la-prueba-mas-simple-qa.spec.ts`, junto con
`46-preguntas-propias-qa.spec.ts` para el banco. ⚠️ **Escriben** en el clon y lo retiran al terminar
(marca `QA-PE-0067`); la IA va apagada. Las unitarias, en `src/panel/vacantes/preguntas/*.test.*`,
`src/panel/vacantes/Vacante.test.tsx` y `src/paginas/prueba/PruebaDelEditor.test.tsx`; en el
backend, `FlujoPruebaPropiaIT`.

### Los puntos explicados donde se escriben (07/10)

La cabecera listaba las faltas en botones con un «Ver N más», el lápiz decía «Sus cerradas suman…»
y una pregunta con los puntos mal no se distinguía de las demás. Desde el 07/10/2026, en los dos
editores, **cada falta se escribe en su sitio**. **No cambian** lo que exige publicar, la
calificación ni la API, y no hay migración: solo los textos y dónde se ven.

- **La cabecera fija** ya no tiene fila de faltas ni «Ver N más»: el total en el color de duda si no suma 100
  y la pastilla **«⚠ N por arreglar →»**, que cuenta las faltas. Cada clic lleva al siguiente sitio
  con falta en el orden de la página —el total, el tiempo, la fecha, cada criterio con sus
  preguntas, las preguntas sin criterio y los entregables generales—, abre el criterio plegado, la
  resalta y, tras la última, vuelve a la primera; dos faltas en el mismo sitio son una parada.
  **«Publicar» con faltas no llama al servidor**: baja a la primera, la resalta y le da el foco
  (`useIrALasFaltas`, en `navegacion.ts`).
- **Dónde se ve cada falta**: bajo el criterio desplegado; en la tarjeta de su pregunta; bajo el
  archivo de una pregunta; en la línea de un entregable general; las que no tienen sitio, encima de
  «Criterios y preguntas»; el tiempo y la fecha, en su chip —en el color de duda también si la fecha ya
  pasó— y bajo su campo en «Configuración». Se quitaron los avisos fijos «Sin preguntas: así no se
  publica.» y «Sin cerradas ni parte calificada…»: los dice el servidor bajo el criterio.
- **La tarjeta de una pregunta con falta** toma el borde y el punto de duda y escribe debajo sus
  faltas sin el prefijo «La pregunta N («…»): » —de puntos, de forma o «No está en ningún
  criterio.»—, en el orden del servidor; su criterio plegado también sale en el color de duda. Sin
  `editar_vacante` se ve igual, sin formulario. Una publicada no tiene faltas de publicar.
- **El formulario de la pregunta avisa en vivo** con los textos del servidor —«Ninguna opción
  puede pasar de los 5 puntos de la pregunta.», «Marcando todas las opciones buenas no se llega a
  sus 10 puntos.»…— en cuanto están escritos los puntos de la pregunta y de sus opciones
  (`avisosDeLosPuntos`, en `formulario.ts`). **Deja guardar**: es un borrador y la tarjeta queda en
  color de duda.
- **El aviso nuevo del servidor** para un criterio con puntos que nadie puede calificar: «El
  criterio «Excel» vale 20 y sus cerradas suman 5: nadie puede calificar los otros 15. Baja el total
  a 5, sube sus cerradas o agrégale una abierta o un archivo.», o, sin cerradas, «El criterio
  «Excel» vale 20 y no tiene nada que calificar: agrégale una abierta, un archivo o cerradas que
  sumen 20.». Empieza por «El criterio «X»» para que la navegación lleve al criterio y nunca a un
  entregable que se llame igual.
- **El reparto**, el lápiz y «Cambiar los puntos», y **el ancho**, en «Un editor de la prueba más
  simple», más arriba.

⚠️ **Quedan con el texto de antes, a sabiendas** (fuera de esta spec): la propuesta de
`Recomendaciones.tsx` («Sus cerradas suman N. Los otros M los califica…») y el error de «Cambiar
los puntos» de la prueba publicada «Sus cerradas suman N: no le queda nada que calificar…»
(`PreguntasPublicadas.tsx`).

Comprobarlo: `npx playwright test herramientas/e2e/54-reparto-y-avisos-de-los-puntos.spec.ts
herramientas/e2e/55-reparto-y-avisos-de-los-puntos-qa.spec.ts`. ⚠️ **Escriben** en el clon y lo
retiran al terminar (marca `QA-PE-0067`); la IA va apagada. Lo visual lo comprueba el usuario.

### La nota mínima del pase (12/10)

En la tuerca de la vacante, «Cómo avanza esta vacante» tiene debajo del interruptor «Calificar y
avanzar sola» un campo **«Nota mínima para pasar el perfil integral»**, de 0 a 100 y 60 por
defecto (`NotaMinimaDelPase.tsx`). Con el interruptor encendido, quien llega a esa nota en el
Perfil Integral pasa solo a la etapa que le sigue en el recorrido de la vacante —la prueba del
puesto con el predeterminado—; quien no llega espera en «por confirmar» a que alguien del equipo
decida, y nadie se descarta por nota. Las reglas del pase están en
`03-ESTADOS-POSTULACION.md` del backend, «La nota mínima».

- **El texto del interruptor encendido** dice: «Encendido: cada persona que postule se califica
  sola y, si llega a la nota mínima, pasa a la prueba del puesto sin que nadie intervenga. Tú
  decides el resto, cuando ya tienes sus notas». **Desde la V95 nombra la etapa que sigue al
  Perfil Integral en el recorrido** —«…pasa a la simulación de trabajo sin que nadie
  intervenga»— y, si no le sigue ninguna, «…queda lista para que la contrates o descartes desde su
  ficha» (`textoDelPase` en `etapasDeLaVacante.ts`). La ayuda de la nota mínima y la de «Sin
  evaluación» cambian igual.
- **Se guarda al salir del campo**, no al escribir, y solo si cambió y es un entero de 0 a 100.
  Si no, debajo sale «Escribe un número de 0 a 100» y no se manda nada. Un fallo del servidor
  sale en el mismo aviso que el interruptor, al pie de la configuración: «No se pudo guardar la
  nota mínima: …».
- **Desactivado y en gris** (`.notaMinimaApagada`) con el interruptor apagado, con la vacante
  cerrada o sin `puedeConfigurarElPase`. Mira ese dato y **no `puedeEditar`**: la mínima se fija
  con el permiso del interruptor (`elegir_plantilla_evaluacion`), y el responsable del área, que
  no edita la vacante, sí puede fijarla. Con el interruptor apagado la ayuda dice «Solo se usa con
  «Calificar y avanzar sola» encendido.». Mientras guarda también se desactiva, pero sin el gris.
- **Lo escrito sin guardar se descarta** en cuanto el campo deja de poder editarse: desactivado
  enseña siempre la mínima guardada, no un «101» que nadie llegó a guardar.
- **Un turno común para la tuerca** (`turnoDeLaVacante.ts`): los guardados del interruptor, la
  mínima, el origen de las preguntas, el instrumento con sus minutos, los pesos y la prueba salen
  de uno en uno, en el orden del gesto. Salir del campo es pulsar lo siguiente, así que escribir
  la mínima y pulsar el interruptor o «Sin evaluación» mandaba dos peticiones a la vez. Cada
  guardado relee la vacante al terminar, y lo que se ve al final es lo que guardó la base.
- **Cambiar la mínima no mueve a nadie que ya espera**: vale para las notas que terminen desde
  entonces y para los recálculos.

**En la ficha del candidato**, junto al estado, una línea explica por qué espera cuando la razón
es su nota: «Nota 58,20: no llega a la mínima de la vacante (60)» o «Sin nota completa: revisa el
Perfil Integral». La escribe el backend (`porQueEsperaElPase`) y no sale mientras la IA trabaja:
entonces manda la nota «en camino».

Comprobarlo: `npx playwright test herramientas/e2e/58-umbral-del-perfil-integral.spec.ts`.
⚠️ **Escribe** en el clon y lo retira al terminar (marca `QA-PE-0067`). La IA va apagada en el
preview: el cierre se siembra y la nota la pone una persona desde el panel, que es el camino del
recálculo. Las notas exactas al cerrar las recorre `FlujoNotaMinimaDelPerfilIT` en el backend.
Las unitarias, en `NotaMinimaDelPase.test.tsx` y `Vacante.test.tsx`.

### Pesos de la decisión, también con candidatos dentro (16/10)

En la tuerca de la vacante, **«Pesos de la decisión»** (`PesosDeLaDecision.tsx`) elige qué versión
de pesos rige. Hasta el 16/10/2026 el desplegable dejaba de servir con la primera postulación —el
backend contestaba 409—; ahora sigue activo mientras la vacante no esté cerrada ni archivada, y
cambiar la versión **recalcula a todos a la vez, sin IA y sin mover a nadie de etapa**. Las reglas,
en `docs/DECISION-UNA-VACANTE-UNA-VERSION.md` del backend.

- **Antes de guardar se pregunta qué pasaría** (`GET /vacantes/{id}/version-pesos/cambio`). Si es
  la misma versión, no se hace nada; si nadie tiene nota, se guarda sin preguntar; si alguien la
  tiene, sale **«¿Cambiar a «…»?»**: «Se recalcularán las notas de N personas con los pesos nuevos:
  currículum, Perfil Integral, simulación, validación y nota final. No se llama a la IA y nadie
  cambia de etapa. Las decisiones ya tomadas se mantienen.», y debajo una tabla con el peso de cada
  etapa antes y después, con lo que cambia resaltado y, en la fila del Perfil Integral, su reparto
  («Currículum 12 → 20 · Preguntas 28 → 20»).
- **«Cambiar y recalcular»** dice «Recalculando N personas…» mientras guarda, y un doble clic manda
  un solo cambio. Al terminar sale «Pesos cambiados: se recalcularon N personas.» y se releen la
  vacante, el ranking y la ficha. Si falla, el diálogo dice «No se cambió nada: la vacante sigue con
  sus pesos y sus notas.» con el motivo del servidor.
- **En el teléfono** (hasta 640 px) la tabla se apila, una etapa por línea.
- **Desde la V95 el diálogo nombra las etapas del recorrido**, no las cinco: con Perfil → Prueba →
  Decisión dice «…con los pesos nuevos: currículum, Perfil Integral y nota final», y la tabla
  «Qué cambia» lista solo las etapas que la vacante tiene. ⚠️ **Esa tabla enseña los pesos de cada
  versión tal cual, sin repartir**: lo que cada etapa pesa de verdad en esta vacante está en
  «Cómo pesa en esta vacante», debajo del selector. Lo anotó la QA de la entrega de las etapas y
  se dejó así.
- **«Cómo pesa en esta vacante»** (V95), bajo el selector de versión: una tabla con las columnas
  Etapa, En la versión y En esta vacante. Los pesos de la versión se reparten entre las etapas del
  recorrido que pesan —con la v4 y Perfil → Prueba → Decisión, 57,14 y 42,86—, siempre con dos
  decimales; las etapas de la versión que la vacante no tiene salen con «—» en la última columna.
  Lo calcula el backend (`pesosEnEstaVacante` del detalle) con la misma regla que la nota global.
- **Si la vacante busca algo en el CV** (13/11/2026), la tabla suma una fila «Qué buscar en el CV»
  con el porcentaje de antes y el de después: «25 % → 30 %». Es un porcentaje de la nota del CV, no
  de la nota final. Dos versiones que solo difieren en ese número también recalculan a todos. Ver
  «Qué buscar en el CV», abajo.
- **Cerrada o archivada**, el desplegable queda en solo lectura con el porqué. A «Los pesos
  generales» sigue sin poder volverse.
- **«Usar estos pesos», en la ficha del puesto**, pide el cambio por el mismo camino
  (`useCambioDePesos`) y saca la misma confirmación.

Comprobarlo: `npx playwright test herramientas/e2e/59-pesos-con-candidatos-y-fin-del-prestamo.spec.ts`
(12 casos, también los de las vacantes de antes de una empresa cliente: ver «Las preguntas propias
de cada vacante» y «Publicar una vacante exige tres cosas antes»). ⚠️ **Escribe** en el clon y
retira lo sembrado al terminar. Las unitarias, en `PesosDeLaDecision.test.tsx`, `Vacante.test.tsx` y
`prueba-tecnica/FichaDelPuesto.test.tsx`; en el backend, `FlujoPesosConCandidatosIT`.

### Qué buscar en el CV (13/11)

Cada vacante puede escribir hasta seis cosas concretas que busca en el CV —«Controla costos y
mermas»—, y la IA dice de cada persona si **lo tiene**, con la frase del CV que lo prueba, si **lo
menciona** sin detalle o si **no aparece**. Eso entra en la nota del CV con el peso de la versión
de pesos (25 % por defecto). Cómo busca y cómo se calcula la nota, en `docs/CALIFICACION-CON-IA.md`
del backend, «Qué buscar en el CV». **El candidato no ve nada de esto**: ni el portal, ni «Mis
procesos», ni los correos lo enseñan. Todo vive en `QueBuscarEnElCv.tsx`; las reglas y las cuentas,
en `reglasQueBuscar.ts`.

- **La casilla**, en «Nueva vacante» y «Editar vacante», debajo de «Lo que se busca»: «Qué buscar
  en el CV, uno por línea», con el chip «Solo lo ve tu equipo» y un candado. Debajo, «La IA buscará
  esto en cada CV que llegue», con «N de 6 como máximo», enseña lo que se guardará mientras se
  escribe: las vacías no cuentan, una repetida cuenta una vez, de la séptima en adelante salen
  tachadas con «No se buscará: el máximo es 6.», y sin líneas dice «Nada todavía. Sin líneas, la
  ficha no muestra el checklist.». Sin texto de ayuda. Con la vacante cerrada o archivada, en solo
  lectura.
- **Lo que no se puede buscar** —edad, sexo, estado civil, hijos, salud, religión u origen— sale
  en rojo con «No se puede buscar: la edad, el sexo, el estado civil, los hijos, la salud, la
  religión o el origen no sirven para elegir a nadie.», y el botón de guardar se apaga; una línea
  de más de 200 caracteres, igual. «Carné de salud vigente» sí se acepta. El backend aplica la
  misma regla. **Es una lista cerrada**: ver «Reglas que el código nuevo hereda» en
  [REGLAS-DEL-CODIGO](REGLAS-DEL-CODIGO.md).
- **Guardar líneas distintas con CV ya calificados pregunta antes**, dentro del mismo modal de
  edición: «¿Volver a buscar en N CV?», «Las notas del CV se recalculan al terminar. No cambia
  nadie de etapa.», con «Cancelar» —devuelve lo escrito tal cual— y «Guardar y volver a buscar»,
  a prueba de doble clic. Quitar todas pregunta «¿Quitar lo que se busca en N CV?». El número lo da
  `GET /vacantes/{id}/que-buscar-en-el-cv` justo antes; con 0 se guarda sin preguntar. Editar otro
  campo no toca las líneas ni avisa a nadie.
- **En el ranking, en todas las pestañas**, cada persona lleva bajo el nombre y el correo un punto
  por línea, en su orden: verde lo tiene, azul claro lo menciona, blanco con borde no aparece y punteado
  pendiente o buscando. En su lugar puede salir «CV sin texto» o «No se pudo buscar». Cada grupo
  lleva un texto para lectores de pantalla («3 de 4 requisitos»). Sobre la tabla, una línea con los
  recuentos —«5 de 7 listos · 1 buscando · 1 CV sin texto»— y el control **«Orden: De siempre |
  Por lo buscado»**, el mismo segmentado del corte. «Por lo buscado» ordena por cuántos «lo tiene»,
  luego por cuántos «lo menciona» y luego como siempre; quien no tiene resultado va al final. Se
  aplica después de los filtros, y vuelve a «De siempre» al cambiar de pestaña o al ordenar por
  una cabecera. Hasta 640 px el control pasa debajo de la línea de estado. Sin líneas en la vacante
  no sale nada de esto.
- **En la ficha, en cualquier pestaña**, lo primero es el bloque «Qué buscar en el CV» con el
  recuento («3 de 4»), la **nota del CV** con sus dos filas —«Criterios generales · pesan 75 %» y
  «Qué buscar en el CV · pesa 25 %», con los porcentajes de la versión de pesos; mientras busca,
  «por ahora, todo» y «aún no suma»— y una fila por línea: el icono, el texto, «Lo tiene», «Lo
  menciona, sin detalle» o «No aparece», la frase del CV entre comillas latinas, la nota breve y,
  si no lo tiene, «**Para la entrevista:**» con la pregunta. En lugar de la lista, «Buscando en su
  CV…», «CV sin texto: no se pudo buscar.» o «No se pudo buscar.», este último con **«Volver a
  buscar»** si quien mira tiene `ajustar_nota` (`puedeVolverABuscar`). Debajo sigue la ficha de
  siempre.
- **El Excel** de «Perfil integral» y «Prueba del puesto» lleva la columna «Qué buscar en el CV»
  tras «Teléfono» y sigue el orden de la pantalla. Con «Por lo buscado», el pie dice «Orden: por lo
  buscado» en lugar de «Orden del ranking (grupo de prioridad y nota)».

Comprobarlo: `npx playwright test herramientas/e2e/63-que-buscar-en-el-cv.spec.ts
herramientas/e2e/63-que-buscar-en-el-cv-qa.spec.ts
herramientas/e2e/63-que-buscar-en-el-cv-qa-regresiones.spec.ts`. ⚠️ **Escriben** en el clon —lo
que la IA habría encontrado se siembra con SQL, porque en el preview la IA va apagada— y lo retiran
al terminar. Las unitarias, en `QueBuscarEnElCv.test.tsx`, `reglasQueBuscar.test.ts` y
`Vacante.test.tsx`; en el backend, `FlujoQueBuscarEnElCvIT`.

### La nota del perfil «en camino» (07/10)

Del 07/10 al 12/10/2026, en una vacante con «calificar y avanzar sola» y prueba montada, el
candidato pasaba a la prueba **al entregar el banco** (o al postular, sin banco), sin esperar a la
IA, y la celda decía «en otra etapa»: verdad, pero parecía que nadie lo iba a calificar. Esa
prueba al instante se retiró el 12/10/2026 (ver «La nota mínima del pase», arriba); la nota «en
camino» se quedó, porque sirve igual mientras la IA trabaja.

- **En la pestaña «Perfil integral»**, una fila sin nota con la calificación en curso
  (`estadoCalificacion = EN_CURSO`) dice **«en camino»** en la celda, y la ficha escribe «Nota en
  camino: la IA la está calculando y aparecerá aquí cuando termine.» (`notaEnCamino` y
  `NOTA_EN_CAMINO`, en `ranking.ts`).
- **Solo con un trabajo vivo**: sin trabajo no hay nada en camino —la IA puede estar apagada— y
  con uno fallido se enseña el fallo de siempre. En las demás pestañas no sale, porque
  `estadoCalificacion` habla del retrato y no de las otras etapas.
- **El historial de la ficha** dice el motivo del pase, con la nota y la mínima: «Pase
  automático: nota del Perfil Integral 72,40 (mínima 60)», o «Pase automático tras recalcular:
  nota 63,10 (mínima 60)». Los motivos «al entregar» y «al postular» de la prueba al instante ya
  no se escriben.
- Cuando la IA termina, la nota y el veredicto aparecen como en cualquier otra fila, y entonces se
  decide el pase.

El resto de la entrega —la campana en cada etapa, los recordatorios y el correo de la prueba— no
tiene pantalla en el panel: ver «Cómo se entera el candidato de cada paso» en `docs/` del
backend, `03-ESTADOS-POSTULACION.md`. Los recordatorios se apagan o se ajustan por empresa en
Configuración, en la lista de parámetros, donde los tres nuevos (`recordatorios_activos`,
`recordatorio_horas_tras_el_turno` y `recordatorio_horas_antes_del_plazo`) salen sin cambiar la
pantalla. Sus dos textos de correo, `RECORDATORIO_EVALUACION` y `RECORDATORIO_PRUEBA`, son
editables como los demás textos de correo, que el panel no enseña: se leen con
`scripts/textos-de-correo.py` del backend.

**El interruptor de la beta de WhatsApp vive en la misma lista** (13/10/2026): en RENASER,
`whatsapp_novedades_activo`, que nace apagado. Encendido, las vacantes de RENASER enseñan al
candidato en espera la tarjeta «Recibe tus novedades por WhatsApp» ([02-QUE-VE-EL-CANDIDATO](02-QUE-VE-EL-CANDIDATO.md),
2.6b). **No se enciende hasta que el número del bot pase a NUEVO en el CRM** (ver
[PENDIENTES](PENDIENTES.md)). El panel no tiene otra pantalla de WhatsApp.

Comprobarlo: `npx playwright test herramientas/e2e/54-la-prueba-al-instante.spec.ts
herramientas/e2e/55-la-prueba-al-instante-qa.spec.ts`. ⚠️ **Escriben** en el clon y lo retiran
al terminar (marca `QA-PE-0067`); la IA va apagada. Desde el 12/10/2026 comprueban que al
entregar no hay prueba y sale el aviso nuevo. Las unitarias, en `ranking.test.ts` («la nota del
perfil en camino (V70)») y `Vacante.test.tsx`.

### «Pruebas»: el índice de lo escrito en el editor (13/11)

Un solo sitio para ver las preguntas del Perfil Integral y las pruebas del puesto que la empresa
escribió en sus vacantes, encontrar la que sirve y copiarla a otra vacante sin entrar en ellas una
por una. **Es de solo lectura**: para editar se entra en la vacante, con sus reglas de siempre.
Las rutas —`GET /pruebas`, `/pruebas/{vacanteId}` y `/pruebas/destinos`— y qué cuenta como escrito
en el editor están en `docs/` del backend, `09-APIS.md`, ««Pruebas»: el índice de lo escrito en el
editor». Todo vive en `src/panel/pruebas/`; las reglas sin pintar, en `indice.ts`, y la API, en
`src/panel/api/pruebas.ts`.

- **La entrada y la dirección.** «Pruebas» sale en Selección, detrás de Vacantes, con
  `ver_vacantes`; sin él, la dirección enseña el aviso de permiso. Dos pestañas, «Preguntas del
  Perfil Integral» y «Prueba del puesto», y **todo vive en la dirección**:
  `/admin/pruebas?tipo=prueba&buscar=caj&nivel=EJECUCION&estado=PUBLICADA,EN_USO&situacion=CERRADA&vacante=12`.
  Recargar o enlazar conserva la pestaña, lo buscado, los filtros y la fila abierta.
- **Qué sale.** Las vacantes al alcance de quien mira con su versión escrita en el editor,
  publicada o en borrador; nada del sistema antiguo ni versiones que quedaron en una vacante que
  ya no las usa. El panel pide la pestaña entera y **filtra en el navegador** con la misma regla
  que el servidor (`FiltrosDelIndice`), para tener el recuento de cada casilla sin otra petición.
- **La lista** es la tabla de `panel/ui/Tabla`, agrupada en «Publicadas» y «Borradores sin
  publicar». Cada fila: el título (dos líneas como mucho, entero en el `title`) con la sede en
  gris —«zona, ciudad» o «Remoto», que distingue dos títulos iguales y no se busca—; el nivel, o
  «—»; la situación de la vacante; las marcas de Colaboradores «Publicada», «Borrador» y «La rinde
  alguien», y «Hay un borrador abierto» en ámbar menor; el resumen, «N criterios · N preguntas» y,
  en la prueba, «· N entregables · 90 min», «Sin cronómetro» o «N días» (`tiempoDeLaPrueba` de
  `vacantes/preguntas/formulario.ts`, el mismo del chip del editor); y «Versión del 18 sep 2026» o
  «Sin publicar». **Sin fecha límite**: es de cada vacante y no se copia. Acciones: «Abrir en la
  vacante», al editor de esa pestaña, y «Usar en otra vacante», solo con `puedeUsarEnOtra`. Las
  columnas siguen al ancho de la lista, no al de la pantalla: ancha, media con columnas apiladas,
  y tarjeta en la estrecha y en el teléfono.
- **Buscar y filtrar.** Una sola línea a todo el ancho busca por título, sin tildes ni mayúsculas.
  Si lo escrito casa con un valor de filtro («tác», «publi», «nivel:»), lo ofrece como sugerencia
  y queda como etiqueta dentro de la línea, que se quita con su aspa o con dos Retroceso en la
  línea vacía; Enter abre la primera fila. Al lado, «Filtros» («Filtrar (n)» en el teléfono) abre
  Nivel, Estado de la prueba y Situación de la vacante, y «Quitar filtros» sale cuando hay alguno.
  Desde 1440 px y sin ninguna prueba abierta, además, la columna de filtros a la izquierda, con
  recuentos y «Limpiar». Teclado: «/» o Ctrl/⌘+K enfocan la línea, ↓ baja a las filas, ↑/↓ las
  recorren y Escape cierra lo de arriba.
- **La vista previa** es `VistaDeVersion`, con `enColumnas`: si la vista mide 52rem o más (≈1920
  px de pantalla), los criterios van en dos columnas. Desde 1280 px, una columna a la derecha,
  fija bajo la barra y sin velo, con la lista compacta al lado (25rem; 28rem desde 1700 px), y
  ↑/↓ cambian la fila abierta. De 641 a 1279 px, una hoja que sube desde abajo, modal. En el
  teléfono, a pantalla completa; se cierra arrastrando hacia abajo y deslizando de lado se cambia
  de prueba. Enseña la publicada; si solo hay borrador, «Borrador: todavía puede cambiar», sin
  avisos ni «N por arreglar». Un 404 dice «Esta vacante ya no existe» y refresca la lista.
- **«Usar en otra vacante»** despliega un bloque dentro de la vista previa, sin otra ventana;
  desde la fila, abre la vista previa con el bloque ya desplegado. Los destinos los da el servidor,
  sin la vacante de origen; los que ya rinde alguien salen deshabilitados con su motivo. Con
  borrador en la destino pide confirmar: «Ya hay un borrador en esta vacante: la copia lo reemplaza
  entero.». «Copiar y abrir» se apaga mientras copia y termina en el editor de la destino. Si la
  destino empezó a rendirse mientras tanto, el bloque dice el rechazo del servidor, la deshabilita y
  vuelve a pedir la lista. «Cancelar», Escape y el botón que lo despliega lo pliegan igual y
  devuelven el foco a «Usar en otra vacante». La copia es el `POST …/copia` de siempre.
- **Estados**: vacío por pestaña, con «Ir a Vacantes» y sin buscador ni filtros; «Ninguna coincide
  con los filtros» con «Quitar filtros»; esqueleto al cargar; y un fallo con «Reintentar» que
  conserva lo que ya estaba en pantalla, en la lista, la vista previa y la copia.
- **Tres trampas que costó la QA.** **Lo buscado vive en el estado de la pantalla y se copia a la
  dirección**: si el campo leyera la dirección, la navegación —que react-router pinta en una
  transición— lo repintaría con el valor de antes y se perderían letras al teclear rápido. **El
  foco se pone después de pintar la dirección nueva**: antes, la hoja sigue `inert` y el foco cae
  en el `body`. Y **lo que la pantalla escribe en la dirección lleva una marca en su `state`**,
  para distinguirlo de un enlace del menú, que llega de fuera con su propia búsqueda.
- **`Pestanas` es común desde esta entrega**: salió de `FichaColaborador.tsx` a
  `src/panel/ui/Pestanas.tsx`. No guarda cuál está elegida: la ficha del colaborador la lleva en su
  estado, y «Pruebas» y, desde el 18/11, «Perfil de la empresa», en la dirección.

**Limitaciones conocidas**, anotadas por la QA sin contarlas como defecto: abrir o cerrar la vista
previa **reemplaza** la entrada del historial, así que Atrás vuelve a la página anterior a
«Pruebas», no a la lista sin vista previa; y si Atrás devuelve una dirección con `?vacante=` entre
641 y 1279 px, la hoja se abre con el foco en el `body`. «Copiar de otra vacante», dentro del
editor, no cambia: sigue cortando solo por empresa, sin el alcance (decisión del 12/10/2026).

Comprobarlo: `npx playwright test herramientas/e2e/64-pruebas-de-la-empresa.spec.ts
herramientas/e2e/65-pruebas-de-la-empresa-qa.spec.ts
herramientas/e2e/66-pruebas-de-la-empresa-qa-regresiones.spec.ts
herramientas/e2e/51-sin-la-seccion-pruebas.spec.ts`. ⚠️ **Escriben** en el clon —vacantes con la
marca `QA-PE-0067`, cuentas y un rol de prueba y una segunda empresa— y lo retiran al terminar. Las
unitarias, en `Pruebas.test.tsx`, `indice.test.ts`, `menu.test.ts` y `Armazon.test.tsx`; en el
backend, `FlujoIndiceDePruebasIT`, `FiltrosDelIndiceTest`, `IndiceDePreguntasPropiasTest` e
`IndiceDeLaPruebaPropiaTest`.

#### Cómo se ve

Sale de la maqueta aprobada el 13/11/2026, la propuesta «Emil». Va en **CSS Modules con los tokens
de `mundo.css`, sin Tailwind ni shadcn**: el piloto de `/vacantes` no se extendió aquí. Todo está en
`src/panel/pruebas/Pruebas.module.css`, y reutiliza la `.pagina` del panel (`--ancho-panel`), los
botones `acentoMenor` y `secundario` de `piezas.module.css`, la tabla de `panel/ui/Tabla`, las
marcas de estado de Colaboradores, las casillas y etiquetas de `FiltrosDelRanking`, el aviso de
error de Vacantes, la superficie de `Modal` y `ui/Estados`. Tres piezas son nuevas, con esos mismos
tokens:

- **La línea de búsqueda con etiquetas**: el campo `.entrada`, de 44 px de alto como mínimo, en
  `nube` con `borde-control` y radio de control, con dentro las etiquetas de `FiltrosDelRanking` a 34
  px en `nube-hundida`. Al enfocarse, la línea entera toma el borde `--activo` y su halo. En el
  teléfono ocupa su propia fila, y la ventanita de filtros sube como hoja desde abajo, con asa y
  velo.
- **La vista previa**: al lado, una superficie en `nube` con filete `regla` y `sombra-nube`, pegada
  bajo la barra; en hoja, radio solo arriba y `sombra-aviso`, alineada con el área de contenido
  —también con el menú plegado— y sobre el `--velo`. El modo lo decide `useModoDeLectura` en el
  componente, como `useCorte` en `/vacantes`, porque cambia qué se pinta y no solo dónde.
- **El bloque de copia**: una caja en `nube-hundida` con radio de control, que entra con un fundido
  corto. No es una segunda ventana, porque solo hay un `Modal` a la vez. En el teléfono, «Copiar y
  abrir» queda fijo abajo y la lista de destinos no se desplaza aparte.

**La única curva nueva es la del cajón**, `--curva-cajon` (`cubic-bezier(0.32, 0.72, 0, 1)`), de la
familia de `--salida` y local a esa hoja de estilos, no a `mundo.css`: la hoja sube en 340 ms y baja
en 200. Lo que se abre con el teclado no se anima, y con `prefers-reduced-motion` solo quedan
fundidos.

### Los informes por etapa: la barra de la ficha y el visor (16/11)

De cada persona, tres informes cortos —el del CV, el de la evaluación y el de la prueba del
puesto— para leer antes de una entrevista o mandar a quien decide: qué se evaluó, qué nota tuvo,
en qué es fuerte, qué debilidades tiene y qué queda **por verificar**, que pasa de un informe al
siguiente hasta «Por verificar en la entrevista». El backend los arma en el momento con lo que ya
está guardado y los da de dos formas con los mismos datos: como página para el visor y como PDF.
Las rutas, los permisos y qué lleva cada informe están en `docs/` del backend, `09-APIS.md`, «Los
informes por etapa»; quién escribe sus textos, en `CALIFICACION-CON-IA.md`, «El redactor del
informe». Todo vive en `src/panel/vacantes/informes/` (`BarraDeInformes`, `VisorDeInformes` y
`CuerpoDelInforme`), y la API, en `src/panel/api/informes.ts`.

- **Sin «Prueba del puesto» en el recorrido de la vacante (V95) no hay informe de la prueba**:
  ni pestaña en el visor, ni en el `.zip`, y el visor ordena por **la nota del Perfil Integral**
  («ordenados por la nota del Perfil Integral») en vez de por la nota ponderada, salvo que alguien
  ya tenga nota de Simulación o de Validación. Lo que deja por
  verificar el Perfil Integral se nombra por la etapa que le sigue en el recorrido —«Por verificar
  en la simulación de trabajo», «… en la decisión»— o por la entrevista si no le sigue ninguna; lo
  decide el backend.
- **En la ficha, junto al nombre**, una barra con un botón por informe de la pestaña: «CV» y
  «Evaluación» en «Perfil integral», «Prueba» en «Prueba del puesto»; en las demás pestañas no
  sale. Botones de 44 px en mayúsculas con su icono, en tres estados: **listo**, azul macizo con
  la flecha, que baja el PDF al pulsarlo —«Informe CV - Nombre Apellido - Vacante.pdf»—;
  **generando**, contorno con halo, un círculo que gira y «Generando…», sin poder pulsarse otra
  vez; y **sin informe**, gris con un reloj y el motivo en el `title` y en el `aria-label`:
  «Todavía no tiene calificación», «La IA está calificando» o «La calificación falló». Mientras
  la IA califica, la barra vuelve a preguntar cada 15 s y el botón se enciende solo. Debajo, una
  leyenda con los tres estados. **Sin permiso para una etapa, su botón no sale**: el backend no la
  devuelve. Al lado, «Ver informes» abre el visor en esa persona.
- **«Ver informes» encima de la tabla del ranking** abre el visor de la vacante en el primero de
  la lista, en `/admin/vacantes/{id}/informes`. La persona y la pestaña van en la dirección
  (`?postulante=12&etapa=cv`): recargar o enlazar las conserva.
- **El visor** tiene a la izquierda la lista de postulantes, **«ordenados por nota ponderada»**
  (17/11): arriba quienes tienen las tres notas —CV, evaluación y prueba calificada—, de mayor a
  menor por el ponderado de lo ya rendido; debajo los demás, en el orden del ranking. **Desde el
  31/12/2026, si alguien de la vacante ya tiene nota de Simulación o de Validación, va primero quien
  tiene más etapas calificadas** y, a igual número, la nota ponderada más alta: es el mismo orden del
  informe general. El orden lo manda el backend y es el mismo para todos, aunque quien mira no pueda
  ver alguna nota. Con un buscador encima, cada fila lleva su número en esta lista (de 1 en adelante), su grupo y sus tres
  notas en pequeño, redondeadas («—» si falta, o si quien mira no puede ver esa etapa); la ponderada
  va junto al grupo («Pond. 83»), solo para quien puede ver las tres. A la derecha, el informe del
  elegido, con «Puesto N de M» en la cabecera. «← Anterior» y «Siguiente →», con
  «3 de 13», cambian de persona sin recargar. La cabecera de la persona lleva el nombre, el grupo,
  los enlaces —«Currículum», **su celular** y sus redes— y tres acciones: «✎ Abrir ficha», «Descargar PDF» (el de
  la pestaña abierta) y «Descargar sus 3 informes» (un `.zip`; si falta alguno, la línea de estado
  dice cuál y por qué). Las tres etapas van como pestañas con su nota; una sin informe sale
  apagada, con su motivo en el `title`. En la cabecera de la página, **«Descargar los de toda la
  vacante»** baja un `.zip` con una carpeta por postulante, numerada en el mismo orden que la
  lista, y un aviso con lo que falta: mientras
  se prepara dice «Preparando…» y no se puede pulsar otra vez, la pantalla sigue usable, y al
  terminar la línea de estado dice «Listo: se descargaron los informes de toda la vacante.».
- **El cuerpo del informe** es el del PDF, organizado para leer rápido: arriba el resumen; «Qué se
  evaluó» con barras, y al pulsar un criterio se despliega su texto; los bloques en tarjetas con su
  icono; lo pendiente con chips de origen (CV, Evaluación o Prueba); y el anexo en acordeón
  cerrado, con el título y la línea «lo que demostró» de cada pregunta y la respuesta completa al
  abrirla. En el de la prueba, «Por verificar en la entrevista» va en tres grupos: «De la prueba»
  y «De la evaluación» abiertos, y «Del CV (N)» plegado, que suele ser el más largo. **Nada se
  recorta: lo largo se despliega.** Mientras el redactor escribe los textos, el visor enseña las
  explicaciones completas de la IA y vuelve a pedir el informe cada 20 s, así que los textos
  llegan sin recargar.
- **El celular** (17/11), en la fila de enlaces de la cabecera, después de «Currículum» y antes de
  las redes, con su mismo estilo: «☎ 987 654 321» llama al pulsarlo (`tel:`) y, a su lado,
  «WhatsApp» abre la conversación en otra pestaña (`wa.me/51…`). Es el de la cuenta de la persona
  o, si no tiene, el de su CV; WhatsApp sale solo si es un celular peruano de 9 cifras que empieza
  por 9, y si no, solo el número para llamar. Sin ninguno, o si la persona pidió borrar sus datos,
  no sale nada. El backend lo manda ya escrito (`celular` de cada postulante); nunca va en un PDF.
- **Los entregables se abren desde el informe de la prueba** (17/11), solo con «Descargar
  entregables». En «Entregables pedidos», el nombre de cada uno entregado pasa a ser un enlace con
  el icono de abrir afuera; la pastilla «Entregado» no cambia. Un archivo se abre en una pestaña
  nueva con su enlace firmado (`abrirArchivoEntregado`, en `informes/abrirEntregable.ts`: la
  pestaña se pide antes de esperar al backend, o el navegador la bloquea; y si el enlace no es
  `http`/`https`, como en local, cae a la descarga); uno de tipo enlace abre la dirección que pegó
  el candidato. Si no se puede abrir, la línea lo dice. Sin el permiso, o sin entregar, se ve como
  antes. El PDF lleva el mismo enlace en el nombre, con el plazo de 8 horas del currículum.
- **Descartar desde el visor (12/12/2026).** Ya no solo lee: además se puede descartar, y solo
  eso; avanzar, contratar, ajustar notas, calificar con IA, los plazos de la prueba y el historial
  siguen en la ficha. Bajo los enlaces, la cabecera de la persona dice su **pretensión salarial**
  («Pretensión salarial: S/ 3 800 al mes», o `porQueSinPretension`; el PDF no la lleva), y debajo,
  en una franja con filete, **su estado** y **por qué espera** (`porQueEsperaElPase`), los mismos
  textos de la ficha. A la derecha, «Descartar» es `DescartarPostulacion`: motivo opcional, la
  casilla de avisar por correo y el aviso de la carta de rechazo. La regla de la ficha de ponerlo
  al final no aplica aquí: el informe ya está leído.

  Tras descartar, el visor **pasa a la siguiente que siga en proceso**, dentro de lo que deja ver el
  buscador, sube hasta el aviso si no se ve, y la línea de estado dice qué pasó («Descartada. A …
  ya le salió el correo.»).

  **Y a varias a la vez**: cada fila de la lista lleva su casilla, y al marcar aparece abajo la
  barra del ranking (`BarraDeLaSeleccion`, pegada con `position: sticky`) sin «Avanzar»: «N
  marcadas», motivo opcional, «Descartar…» —que abre la ventana de `DescartarEnLote` con los
  nombres— y «Soltar selección». Una marca que el buscador esconde se conserva pero no cuenta, y la
  barra lo dice, igual que con los filtros del ranking.

  **De dónde sale lo que el visor no trae.** `PostulanteDelVisor` no lleva estado ni permisos: la
  persona abierta los toma de su ficha (`panel-ficha`) y la lista, de la tanda del Perfil Integral
  (`panel-ranking`, la consulta de la pantalla de la vacante, que trae a todos); el final de cada
  estado, de `esFinal` del catálogo. Sin permiso de mover (`puedeMoverPostulacion`) no hay botones
  ni casillas; **sin catálogo tampoco** —no se sabe quién terminó, y no se ofrece nada—. Quien ya
  terminó no lleva casilla ni acciones: en la lista dice cómo acabó («No continúa», «Contratado»)
  y en la cabecera «Ya terminó su recorrido». Si el backend deja de devolverlo en el visor, sale de
  la lista. Al decidir se invalida lo mismo que en la ficha (`panel-ficha`, `panel-historial`,
  `panel-ranking`) más la lista del visor, sus informes y el embudo de la vacante.

  «✎ Abrir ficha» lleva al ranking con `?etapa=…&postulante=…`: abre la
  pestaña de ese informe, elige el corte donde se ve a la persona —«Pendiente», «Le toca al
  candidato» o «Toda la tanda» (`corteDondeSeVe` de `ranking.ts`)— aunque no sea el de por defecto,
  abre su ficha y la deja arriba, con la fila y la barra de informes a la vista (`scrollIntoView`
  con `block: 'start'` y el `scroll-margin-top` de la fila, que salva la barra fija del panel).
  Desde el 18/11/2026 el corte mira también su prueba: a quien no la completó lo abre en «Toda la
  tanda», que es donde está.
  Quien ajusta una nota en la ficha y vuelve al visor ve la nota nueva con ✎ y su motivo.
- **En el teléfono (390 px)** la lista pasa a ser un selector arriba con anterior y siguiente, las
  pestañas se desplazan en horizontal y «✎ Abrir ficha» es un enlace junto a Currículum y las
  redes. Las acciones de la persona abierta siguen en su franja; no hay casillas ni barra del lote.

⚠️ **«Descargar los de toda la vacante» puede gastar IA.** A cada persona y etapa a la que le
falten textos le encarga los suyos al redactor —una llamada por cada una—, aunque el `.zip` sale
en el momento con las explicaciones completas donde falten. Lo mismo, de uno en uno, al abrir un
informe sin textos.

**Lo que quedó por verificar, seguido de una etapa a la siguiente** (V94 del backend, 27/11). Lo
decide el backend con su agente de seguimiento de pendientes, y **el panel no cambió de código**:
llegan otras etiquetas y otros detalles en puntos que ya existían, y un bloque más, que el visor y el
PDF pintan como cualquier otro, con el estado en el chip de siempre junto al origen (sin colores por
estado ni recuentos). Con el seguimiento al día:

- en el informe de la evaluación, «Lo que pidió el CV» lleva cada duda con «Resuelto», «Sigue
  pendiente» o «Empeoró» en vez de «Por contrastar», con la cita y su explicación o la pregunta de
  validación; y «Por verificar en la prueba del puesto» suma delante, con chip «CV», lo que empeoró
  y lo que sigue pendiente, nunca lo resuelto;
- en el de la prueba aparece «Lo que aclaró la prueba» justo antes de «Por verificar en la
  entrevista», cuyos grupos «Del CV» y «De la evaluación» pierden lo ya aclarado.

Sin seguimiento al día —no ha llegado, falló o cambiaron los datos— el informe sale como antes, con
«Por contrastar». Mientras viene en camino, el visor vuelve a pedir el informe cada 20 s, igual que
con los textos del redactor, y «Descargar los de toda la vacante» también lo encarga para cada
persona y etapa a la que le falte. El detalle, en `docs/09-APIS.md` del backend, «Los informes por
etapa».

**Limitaciones conocidas.** El enlace «Perfil en EX» de la maqueta no existe: la ficha no tiene
dirección propia. Y `DESIGN.md` todavía no describe la barra ni el visor (ver
[PENDIENTES](PENDIENTES.md)).

Comprobarlo: `npx playwright test herramientas/e2e/43-informes-por-etapa.spec.ts
herramientas/e2e/60-informes-por-etapa-qa.spec.ts`. El primero solo lee: el botón gris con su
motivo y el que no sale sin permiso. El segundo **escribe** en el clon —siembra su vacante con
candidatos calificados, con la marca `QA-INF-84`— y la retira al terminar; baja los tres PDF desde
la ficha y comprueba el nombre, la persona, la nota y que «Por verificar en la entrevista» solo
sale en el de la prueba. Para dejar una vacante a la vista de una revisión a mano,
`npx vite-node herramientas/e2e/sembrar-informes-qa.ts` (marca `REV-INF-84`, y `-- --retirar` con
los correos que imprime para quitarla). Las unitarias, en `BarraDeInformes.test.tsx`,
`VisorDeInformes.test.tsx`, `VisorDescartar.test.tsx` (descartar desde el visor) y `Vacante.test.tsx`; en el backend, `FlujoInformesPorEtapaIT`,
`PdfDelInformeTest`, `RedaccionDelInformeTest` y `AgenteRedactorInformeTest`.

El seguimiento de pendientes lo comprueba `herramientas/e2e/73-seguimiento-de-pendientes-qa.spec.ts`,
que también **escribe** en el clon —siembra su vacante con la marca `QA-SEG-94` y la retira al
terminar—, con la IA apagada: siembra el seguimiento por el mismo camino que la plataforma y mira
cuándo vale, qué se pide y cómo cambian los cuatro bloques en el informe y en el PDF. No juzga si la
IA acierta. En el backend, `PendientesEntreEtapasTest`, `LoQueSigueAbiertoTest`,
`SeguimientosDelInformeTest`, `AgenteSeguimientoPendientesTest` y `ColaSeguimientoPendientesTest`.

### El informe general de la vacante: comparar a los primeros (31/12/2026)

Los informes por etapa hablan de una persona. El **informe general** pone frente a frente a **los 5
primeros de la vacante**, o a las 2 a 5 personas que se elijan, para decidir a quién seguir. **Está
construido y sin desplegar, y falta probarlo con la IA de verdad antes de usarlo en casos reales** (ver
`docs/ESTADO-DEL-PROYECTO.md` del backend, «Lo que falta y no es código»).

**Cómo se usa:**

1. **Se entra** con «Informe general», junto a «Ver informes» encima de la tabla del ranking —en todas
   las pestañas— y en la cabecera del visor de informes. Con menos de dos postulantes calificados el
   botón sale apagado y dice «Hacen falta al menos dos postulantes calificados». A quien le falta
   alguno de los cuatro permisos no le sale; lo decide el backend.
2. **La comparación ya está hecha al abrir**, y no usa la IA:
   - «Para decidir»: cada persona en su columna, con su lugar, su nota ponderada y una barra por
     etapa. La etapa que le falta sale rayada, nunca como un 0. Su nombre abre sus informes;
   - «Lado a lado»: notas, experiencia, formación, lo más fuerte, lo más riesgoso y los requisitos que
     no cumple, con lo mejor de cada fila en azul;
   - «Criterio por criterio»: arriba, donde más se diferencian; al abrir una fila se lee el porqué de
     cada nota;
   - «La misma pregunta, distintas respuestas»: hasta tres preguntas, con las respuestas enteras.
3. **«Generar informe» pide los textos a la IA**: por qué va primero el primero, «Uno frente al
   siguiente», «Según lo que más te importe» y «Guía de entrevista». Mientras se escriben se puede salir:
   la página pregunta cada 4 segundos si terminó, y el informe se guarda solo.
4. **«Cambiar personas»** deja quitar a una y poner a otra. No usa la IA: solo cambia la comparación. Los
   elegidos van en la dirección (`?personas=11,12`), así que se puede recargar o pasar a otra persona del
   equipo. «Volver a los 5 primeros» lo deshace.
5. **«Descargar PDF»**, cuando ya hay textos, ofrece «Completo» —la comparación, un capítulo por persona y
   sus informes con preguntas y respuestas— y «Solo la comparación». Los dos se recorren con enlaces.

**Si algo cambia después**, sale «Desactualizado» con lo que cambió («La prueba de Ana pasó de 84 a 79») y
los textos siguen siendo los de antes hasta pulsar «Volver a generar». **Si la IA falla**, sale el motivo
con «Reintentar» y la comparación se queda entera.

**Qué no sale.** La pretensión salarial la ve en la página solo quien ya la ve en el ranking, con la nota
«No sale en el PDF». En los PDF de este informe tampoco van el celular ni el correo, y donde alguien
respondió cuánto pide ganar dice «Lo que pide ganar no se muestra en este archivo.». El visor y los
informes por etapa sueltos siguen como estaban.

**En el teléfono (hasta 760 px)** no caben cinco columnas en las tablas: se comparan dos personas, las que
se elijan en «Comparar a … con …».

**Limitaciones conocidas.** El filtro del sueldo no reconoce todas las formas de preguntarlo; un usuario de
LinkedIn o de GitHub que lleve el celular deja su enlace en el PDF; y la IA puede dejar pasar una frase
indirecta. Son los n.º 23 a 25 de `docs/DEFECTOS-CONOCIDOS.md` del backend. En el entorno de prueba la
página tardaba unos 2 segundos en abrir: falta medirlo con vacantes reales.

Todo vive en `src/panel/vacantes/informe-general/` y la API, en `src/panel/api/informeGeneral.ts`. **La página
no calcula notas ni puestos**: el orden, las ventajas y los avisos llegan hechos, y son los mismos que lee el PDF. Las
rutas y los permisos están en `docs/09-APIS.md` del backend, y quién escribe y revisa los textos, en
`docs/CALIFICACION-CON-IA.md`, los dos en «El informe general de la vacante».

Comprobarlo: `npx playwright test herramientas/e2e/77-informe-general.spec.ts` y los de QA, `78-…-qa`,
`78-…-qa-movil`, `79-…-qa-regresiones` y `80-…-qa-segunda-vuelta`. **Escriben** en el clon —siembran sus
vacantes y las retiran— y **simulan la IA**, así que no juzgan lo que escribe la de verdad. Las unitarias, en
`InformeGeneral.test.tsx`.

### El perfil de la empresa, su brochure y el video del puesto (16/11 y 18/11)

La empresa cuenta quién es, y el candidato lo lee en el portal junto a cada vacante y en su perfil
público (ver [02-QUE-VE-EL-CANDIDATO](02-QUE-VE-EL-CANDIDATO.md), 2.2 y 2.2b); desde el 18/11
(`V86`) también lo descarga en un brochure en PDF. Las rutas y las reglas están en `docs/` del
backend, `09-APIS.md`, «El perfil de la empresa». El módulo vive en `src/panel/empresa/`
(`PerfilDeLaEmpresa`, `formulario.ts`, `imagenes.ts` y, para el brochure, `PestanaBrochure`,
`brochure.ts` y `MiniaturaDelBrochure`), la API en `src/panel/api/presentacion.ts` y la regla de los
enlaces en `src/dominio/presentacionEmpresa.ts`.

- **Dónde está.** Una entrada propia del menú, «Perfil de la empresa» (`/admin/empresa`), en
  Selección detrás de Simulación. Solo la ve quien tiene `editar_presentacion_empresa` —Talento,
  Dirección y Administrador—; sin él, la API responde 403 y no se guarda nada. No está en
  Configuración. Siempre es la empresa de quien ha entrado.
- **Dos pestañas** (18/11): **«Perfil»**, la de por defecto, y **«Brochure»**, que se recuerda en
  la dirección (`/admin/empresa?pestana=brochure`). Cambiar de pestaña no pierde lo escrito ni una
  descarga a medias. Ningún campo ni título dice «opcional».
- **La pestaña «Perfil».** El editor a la izquierda y, a la derecha, una **vista previa en vivo del
  perfil público** que cambia al escribir. Por debajo de 1280 px la vista previa se abre con el
  botón «Vista previa». Un solo «Guardar», «Dejarlo» para descartar y «Ver perfil público ↗».
- **Los campos, todos opcionales**, en tres bloques. Identidad: logo y portada (JPG o PNG de hasta
  2 MB; se recortan en el navegador a 512 × 512 y a 1600 × 400, y el servidor las vuelve a
  codificar sin metadatos), el nombre y las sedes de solo lectura —con «Gestionar sedes»—, sector,
  tamaño y año de fundación. Presentación: «Quiénes somos» y «Nuestro propósito», con contador
  «N / 1500»; desde el 18/11, «Misión» y «Visión», con contador «N / 400», que no dejan escribir
  más y, vacías, no salen en la vista previa, ni en el perfil público, ni en el PDF; y los
  beneficios como chips, hasta 12 de 40. Video y enlaces: el video de YouTube o Vimeo, la web y las
  cinco redes.
- **Al guardar.** Se quitan los espacios de los bordes y a un enlace sin `https://` se le pone
  delante. Si algo no vale, «No se guardó nada. Corrige los campos marcados.» y cada campo dice
  su error: «Escribe una dirección web que empiece por https://», «Pega el enlace de un video de
  YouTube o de Vimeo» o «Este enlace no es de Instagram». Si sale bien, «Guardado. Tu perfil y tus
  vacantes publicadas ya lo muestran.»: el cambio llega a todas sus vacantes publicadas sin volver
  a publicarlas. Si falla la red, se conserva lo escrito y dice «No se pudo guardar.».
- **A 390 px** (18/11). El campo de añadir un beneficio encoge para que «Añadir» quepa —con barra
  de desplazamiento clásica se salía 9 px y la página se desplazaba de lado—, y un beneficio largo
  sin espacios se parte dentro de su chip.
- **La pestaña «Brochure»** (18/11). «Plantilla del brochure», con tres tarjetas —«Clásica», la de
  por defecto, «Portada» y «Columnas»—, cada una con un dibujo de su primera hoja; «Color», con seis
  círculos —Azul, Verde, Rojo, Noche, Petróleo y Ciruela, Azul por defecto— que dicen su nombre al
  lector de pantalla; y «Descargar brochure (PDF)». A la derecha, la miniatura de la primera hoja
  con lo elegido y la portada guardada: es un dibujo que copia la maqueta, no el PDF. Las tarjetas
  y los círculos se eligen también con las flechas del teclado.
- **La plantilla y el color se guardan solos al elegirlos**, sin «Guardar»
  (`PUT /organizacion/presentacion/brochure`). Si no se guarda, vuelve la elección anterior y dice
  «No se guardó la elección.». El «Guardar» de «Perfil» ya no los manda, y «Dejarlo» no los
  descarta. Es una decisión del usuario tras la QA del 18/11, que cambió lo que pedía la spec: una
  cuarta sección «Brochure» dentro del formulario, guardada con lo demás.
- **Descargar.** El PDF se arma en el backend con lo **guardado**. Sin «Quiénes somos» guardado,
  el botón sale desactivado con el chip «Falta «Quiénes somos»»; con cambios sin guardar en
  «Perfil», sale el chip «Usa lo último guardado». Mientras se arma dice «Generando…» y no se puede
  volver a pulsar; si falla, «No se pudo armar el brochure.» y se puede repetir. Se abre en otra
  pestaña, donde el navegador deja verlo, guardarlo o imprimirlo, con el nombre
  «Brochure - {empresa}.pdf». Si se acaba de elegir una plantilla o un color, espera a que se
  guarden.
- **Por qué la pestaña va a la dirección pública.** El botón pide primero el PDF al panel
  (`GET /organizacion/presentacion/brochure`: comprueba el permiso y que haya «Quiénes somos», y lo
  deja recordado en el backend) y luego lleva la pestaña a `/api/v1/portal/empresas/{código}/brochure`,
  el mismo PDF ya armado. Con un `blob:` el visor proponía un nombre aleatorio y, al soltar la
  dirección, ya no dejaba guardarlo ni volver a él tras pulsar un enlace del PDF. ⚠️ **La pestaña se
  pide antes de esperar al backend**, como en los informes; si el navegador la bloquea igual, el PDF
  que trajo el panel se guarda como archivo con su nombre.
- **«Video del puesto»**, en el formulario de crear y editar vacante (`CamposDeLaVacante`): un
  video propio de esa vacante, con las mismas reglas y errores. Vacío y con la empresa con video,
  el campo enseña el chip «Se usará el video de la empresa» (lo pregunta a
  `GET /organizacion/presentacion/video`, que basta con `ver_vacantes`). Cambiarlo con la vacante
  publicada **no avisa a los candidatos**: es una corrección normal, y queda en la auditoría.

**Limitaciones conocidas.** EX no sabe si un video es privado, se borró o no se deja incrustar: lo
dice el propio reproductor al pulsarlo, y debajo sigue «Ver en YouTube» o «Ver en Vimeo». Dentro de
la app de Android el reproductor puede fallar porque YouTube rechaza algunos orígenes; la salida es
el mismo enlace. Si dos personas editan a la vez, gana el último guardado, también con la plantilla
y el color. Del brochure, la QA del 18/11 dejó fuera tres detalles: en las pestañas «Perfil» y
«Brochure» el anillo de foco sale recortado (viene del componente común
`src/panel/ui/Pestanas.tsx`, que usan también la ficha del colaborador y «Pruebas»); la pestaña del PDF pide `/favicon.ico` al
backend y recibe un 404, sin efecto visible; y **no se comprobó** abrir el brochure dentro de la app
de Android ni el diálogo de impresión del sistema.

Comprobarlo: `npx playwright test herramientas/e2e/67-proposito-de-la-empresa-qa.spec.ts
herramientas/e2e/67-proposito-de-la-empresa-qa-movil.spec.ts
herramientas/e2e/68-proposito-de-la-empresa-qa-regresiones.spec.ts`. **Escriben** en el clon:
empresas `QA-PROP-8029-*` con sus vacantes y cuentas `qa-prop-8029-*`; la presentación de la
plataforma se fotografía antes y se devuelve al terminar. Las unitarias, en
`PerfilDeLaEmpresa.test.tsx`, `formulario.test.ts`, `VideoDelPuesto.test.tsx` y
`presentacionEmpresa.test.ts`. El brochure, con `herramientas/e2e/70-brochure-de-la-empresa-qa.spec.ts`,
`70-brochure-de-la-empresa-qa-movil.spec.ts` y `71-brochure-de-la-empresa-qa-regresiones.spec.ts`,
que leen el PDF con `pdftotext`, `pdfinfo`, `pdfimages` y `pdftoppm` (de poppler) y **escriben** en
el clon: empresas `QA-BROCH-08DB-*`, sedes `QA-BROCH-08DB …` y cuentas `qa-broch-08db-*`; la
presentación de la plataforma, con sus cuatro columnas de la `V86`, se fotografía antes y se
devuelve al terminar, pero la auditoría de lo guardado se queda. Sus unitarias, en `brochure.test.ts`
y `PerfilDeEmpresa.test.tsx`, además de las de arriba.

### Las pruebas sin completar, en la tabla, y «Darle más tiempo» (18/11)

Hasta ahora, a quien se le acababa el tiempo de la prueba del puesto con algo sin responder se le
sacaba de la tabla y se le veía en una lista aparte, desde donde solo se podía cerrar su proceso; y
a quien seguía haciéndola, la tabla le decía «Prueba incompleta». Ahora la tabla cuenta en qué va
cada prueba, y quien no la completó se puede consultar y recibir más tiempo. El backend trae la
`V89`; las reglas, en su `docs/PRUEBA-DEL-PUESTO.md`, «Darle más tiempo a quien no la completó».

**La tabla.** En «Prueba del puesto», la celda de la nota dice la nota o, si no la hay, «—» con
uno de estos rótulos debajo, en este orden de prioridad (lo decide el backend en `estadoPrueba`):

| Rótulo | Qué le pasó | Al pasar el ratón |
|---|---|---|
| «Pendiente de calificación» | La entregó —a mano, o sola al vencer con todo respondido— y falta la nota | «… la entregó el 18 nov y su rúbrica todavía no tiene nota» |
| **«No la completó»**, en tinta | Se le acabó el tiempo con algo sin responder o sin subir, o se le pasó la fecha sin abrirla | «Se le acabó el tiempo el 18 nov: le faltaron 4 preguntas y «Tablero.xlsx»», o «… sin abrirla» |
| «En curso» | La abrió y su tiempo sigue corriendo | Cuándo la abrió |
| «Sin empezar» | La tiene y no la ha abierto, con plazo vigente o sin fecha | «Sin empezar: tiene hasta el …» |

«Prueba incompleta» ya no sale en ninguna parte. Quienes no la completaron van al final, como toda
fila sin nota, y cuentan en el total, en «Se ven X de Y» y en la línea de cifras, que añade «· N no
la completaron» («1 no la completó») cuando hay alguna.

**Solo en «Toda la tanda»** (decisión del 23/10/2026). Quien no la completó no sale en «Pendiente»
ni en «Le toca al candidato», tenga el proceso abierto o cerrado: el equipo lo consulta cuando hace
falta, por ejemplo si el candidato escribe, y no tiene que gestionar cada prueba que se quedó sin
completar. Lo deciden `filtrar` y `corteDondeSeVe` (`ranking.ts`), que miran también la prueba;
por eso «✎ Abrir ficha» del visor de informes lo abre en «Toda la tanda».

**El filtro «Prueba»** del panel «Filtros» (ver «Filtrar la tanda y actuar sobre muchas a la
vez») lo aísla: en «Toda la tanda», «No la completó», «Marcar todas las que se ven» y
«Descartar…» cierran a varias a la vez con la ventana y el motivo de siempre. La etiqueta se lee
«Prueba: No la completó ×».

**«Avanzar» no lo mueve**, ni en lote ni desde la ficha. La barra dice «No avanzaron: Beto Gil (no
completó la prueba)» y avanza a los demás marcados; el backend también lo rechaza con un 409.

**La ficha.** En la pestaña «Prueba del puesto» de quien no la completó se lee arriba «No la
completó · se le acabó el tiempo el 18 nov, 16:40» y, debajo, lo que le faltó o «No la abrió». La
ficha es la de siempre —sus respuestas, lo que subió con «Descargar entregables», sus informes—, y
abrirla no la califica. Debajo va **«Darle más tiempo»**, en el sitio de «El plazo de esta
persona», que mientras tanto no se pinta. El botón abre una ventana con:

- **«Hasta»**: fecha y hora en la hora de Lima, vacía y futura.
- **«Motivo»**, obligatorio.
- **«Avisar a {nombre}»**, marcada: correo, campana y WhatsApp.
- «Darle más tiempo» y «Cancelar». El botón se bloquea mientras guarda.

Lo que se escribe mal se dice junto al campo («Esa fecha ya pasó: elige una futura», «Escribe por
qué se le da más tiempo») y no se manda nada. Al guardar, la prueba vuelve a «En curso» con lo que
tenía —o a «Sin empezar» si no la había abierto— y la fila cambia sin recargar: vuelve a «Le toca
al candidato», y con el filtro «No la completó» puesto deja de verse. La ficha dice «Volvió a «Le
toca al candidato»» y por dónde se le avisó, y luego «En curso · le cierra el jue 20 nov, 18:00» con
«Más tiempo dado el 18 nov por Ana: {motivo}». El informe de la prueba vuelve a «sin calificar»
hasta que entregue.

| Situación | El botón |
|---|---|
| Sin `mover_postulacion` | No sale; la API respondería 403. Con `ver_embudo` se ven la tabla y el filtro |
| Vacante **cerrada** | Se puede: la prueba tiene su propia fecha |
| Vacante **archivada** | Apagado, con el chip «Vacante archivada» al lado (y 409 si se llega por otro lado) |
| Proceso cerrado | Apagado, con el chip «Proceso cerrado»: un proceso cerrado no se reabre |

**La ventana va fuera de la tabla**: se pinta en `<body>` (`enElCuerpo` de `Modal`), porque dentro
de la envoltura de la fila la barra del panel le tapaba el título y la «×» en el teléfono.

**En el portal**, quien recibe más tiempo deja de ver «Tu tiempo terminó…» y sigue con lo que tenía
hasta la fecha nueva; si nunca la abrió, su cronómetro arranca al pulsar «Empezar», con la fecha
nueva como tope. Ver [02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), 2.9.

**El Excel** de esa pestaña los incluye, con la nota en blanco.

**Queda fuera**: darle más tiempo a varias personas a la vez, empezar de cero y reabrir un proceso
cerrado. En las vacantes con plantilla solo cambian los rótulos, y «No la completó» es solo quien
no la abrió a tiempo. ⚠️ **El aviso por WhatsApp espera al bot**: hasta que el bot del CRM acepte
el tipo nuevo, solo salen el correo y la campana (ver [PENDIENTES.md](PENDIENTES.md)).

Dónde está: `src/panel/vacantes/MasTiempoDeLaPrueba.tsx` (el bloque de la ficha y la ventana),
`ranking.ts` (`noLaCompleto`, los cortes, las cifras, el rótulo y el filtro «Prueba»),
`FiltrosDelRanking.tsx`, `Vacante.tsx` (la barra de «Avanzar») y `horaDeLima.ts`; la ruta, en
`darMasTiempoDePrueba` de `src/panel/api/panel.ts`. `NoCompletaron.tsx` se retiró.

Comprobarlo: `npx playwright test herramientas/e2e/72-incompletas-y-mas-tiempo-qa.spec.ts`
(siete candidatas en una vacante cronometrada y cerrada: la tabla, el filtro, el Excel, «Avanzar»,
el descarte en lote, los rechazos y darle más tiempo a quien la empezó y a quien nunca la abrió) y
la 48, puesta al día. ⚠️ **Escriben** en el clon y retiran lo sembrado al terminar (marca
`QA-MT-0089`); esperan al barrido de 60 s del backend. Las unitarias, en
`MasTiempoDeLaPrueba.test.tsx`, `ranking.test.ts`, `Vacante.test.tsx` y `Modal.test.tsx`.

### Etapas de esta vacante (25/11)

Cada vacante tiene **su recorrido** (V95): el Perfil Integral, fijo y primero, y las etapas que
encienda —Prueba del puesto, Simulación de trabajo, Validación práctica y Decisión—, en el orden que
elija, salvo la Decisión, que si está va siempre la última (V98, 04/12/2026). Una vacante nueva nace con Perfil Integral → Prueba del puesto → Decisión, y las de antes
tienen las cinco. Las reglas del lado del backend, en `docs/03-ESTADOS-POSTULACION.md`, «Cada
vacante con sus etapas»; la API, en `09-APIS.md`, «Las etapas de la vacante».

**En la tuerca, el bloque «Etapas de esta vacante» va primero**, dentro de «Qué responderá quien
postule» y antes de «Cómo avanza esta vacante» (`EtapasDeLaVacante.tsx`):

- **Arriba, la barra del recorrido** con las etapas encendidas, en su orden. **Debajo, una fila
  por etapa del catálogo**: su casilla (el patrón `.interruptor`), su nombre, su **ⓘ** y, si se
  puede mover, las flechas **Subir** y **Bajar** (`BotonIcono`). El Perfil Integral va marcado y
  desactivado, con la marca **«Siempre primera»** y sin flechas. Las apagadas salen en su sitio
  del catálogo (`filasDeLaLista`); moverlas no cambia el recorrido, solo dónde quedarían al
  encenderlas, y por eso no se guarda.
- **La Decisión va abajo del todo, sin flechas y con la marca «Siempre última»** (V98). Su casilla
  sigue activa: se apaga y se vuelve a encender. Al encenderla, o al encender cualquier otra etapa,
  la Decisión queda la última (`conLaUltimaAlFinal`), y la flecha **Bajar** de la fila justo encima
  queda desactivada. Qué etapa va siempre última lo dice `fijaUltima`, del catálogo y del recorrido
  (`etapaQueVaUltima`); si el backend no la manda en el recorrido, el panel la toma del catálogo
  (`etapasOfrecidas`). El backend rechaza con 400 un recorrido con la Decisión en medio: «El
  recorrido tiene que terminar en Decisión: va siempre última.».
- **La ⓘ** abre la explicación de la etapa al pasar el cursor, al enfocarla o al tocarla, y se
  cierra con Escape o al salir. Es `Guia`, que pasó a `src/panel/ui/` como pieza general con un
  ícono de información; los textos vienen del catálogo (`etapa.descripcion`). Es una excepción
  pedida a «sin textos de ayuda en pantallas»: no se suma ninguna línea fija bajo los campos.
- **Cada cambio se guarda en el acto** con `PUT /vacantes/{id}/etapas`, en el mismo turno que los
  demás ajustes de la tuerca (`turnoDeLaVacante`), así que dos cambios seguidos se aplican en orden.
  Se pinta en el momento y, si el servidor dice que no —llegó un postulante entretanto—, vuelve a lo
  guardado y el error sale al pie de la configuración.
- **Lo que depende del recorrido se redibuja**: sin Prueba del puesto desaparecen «Prueba
  técnica», «Estado de la prueba técnica» y «Plazos de la prueba», y publicar ya no la pide (ver
  «Publicar una vacante exige tres cosas antes»); el texto de «Calificar y avanzar sola» y la ayuda
  de la nota mínima nombran la etapa que sigue al Perfil (ver «La nota mínima del pase»); y «Pesos
  de la decisión» suma «Cómo pesa en esta vacante» (ver «Pesos de la decisión…»).
- **Con el primer postulante**, de cualquier estado, casillas y flechas se desactivan con la marca
  **«Fijo desde el primer postulante»** (`etapasEditables` en falso). Sin `puedeConfigurarElPase`
  —el permiso `elegir_plantilla_evaluacion`, o la vacante cerrada o archivada— el bloque se ve en
  lectura. La versión de pesos se sigue pudiendo cambiar, como siempre.
- **En el teléfono** la fila no desborda: el nombre se ajusta y la ⓘ y las flechas no se salen.

**Lo que sigue el recorrido en el resto del panel** (las piezas leen `vacante.etapas` por
`etapasDeLaVacante.ts`; una vacante que llega sin ellas, de un backend anterior, recorre las cinco):

- La lista de vacantes, con las casillas y el anillo de cada una en su orden (ver «La lista de
  vacantes: el anillo de postulantes»).
- Las pestañas del ranking y los bloques de la ficha (ver «El ranking es por etapas»). El Excel se
  ofrece en «Perfil integral» y «Prueba del puesto», solo si la vacante las tiene.
- **Una vacante sin Decisión** deja a la persona, al terminar su última etapa, en su «por
  confirmar» con su nota en el ranking: no se ofrece «Avanzar», porque no hay etapa siguiente, y sí
  **Contratar** y **Descartar**. «Contratar» no avisa de etapas que falten en el «por confirmar»
  de la última (ver «Gestión de personas…»).
- Los informes: sin Prueba no hay informe de la prueba y el visor ordena por la nota del Perfil
  Integral (ver «Los informes por etapa…»).

Comprobarlo: `npx playwright test herramientas/e2e/73-etapas-por-vacante.spec.ts
herramientas/e2e/73-etapas-por-vacante-qa.spec.ts` (apagar, encender, reordenar y publicar sin
prueba; la Decisión siempre la última, sin flechas, y la etapa de encima sin poder pasarla; el
bloqueo con postulantes; Perfil → Decisión con «Calificar y avanzar sola»; el portal con
tres tramos; las pestañas del ranking según el recorrido). ⚠️ **Escriben** en el clon y retiran lo
sembrado al terminar. Las
unitarias, en `EtapasDeLaVacante.test.tsx`, `etapasDeLaVacante.test.ts`, `PesosDeLaDecision.test.tsx`,
`ListaDeVacantes.test.tsx` y `Vacante.test.tsx`.

### La sección «Pruebas» se retiró (05/10)

Al abrir una versión, esa sección pedía el catálogo de preguntas de toda la plataforma, así que
cualquier empresa leía el examen de las demás. Como las vacantes nuevas ya escriben su prueba en
su propio editor, la sección se fue entera, para todas las empresas y también en RENASER. El
backend, además, cerró el catálogo: solo la plataforma lo lista, le añade preguntas o las elige, y
a cualquier otra empresa le responde 404 (`docs/` del backend, `PRUEBA-DEL-PUESTO.md`).

- **El menú no la ofrece a nadie**, aunque tenga los permisos de pruebas. La entrada «Pruebas»
  de hoy es el índice de la sección de arriba, y la da `ver_vacantes`.
- **Una dirección guardada de una versión** —`/admin/pruebas/versiones/:id`— lleva a la lista de
  vacantes, sin pantalla de error. `/admin/pruebas` ya no redirige: desde el 13/11/2026 abre el
  índice.
- **Una vacante de antes no cambia**: en su configuración sigue eligiendo la versión publicada
  que rinde. Cuando no hay ninguna que ofrecer, el aviso conserva su explicación —no se pudieron
  cargar, no hay ninguna escrita, ninguna está publicada o ninguna es de este puesto—, pero ya no
  enlaza a «Ir a las pruebas del puesto», porque esa pantalla no existe.
- Se borró la `src/panel/pruebas/` de entonces y las funciones de `src/panel/api/panel.ts` que
  solo usaba esa carpeta; queda lo que lee la configuración de una vacante antigua para elegir su
  versión. La carpeta de hoy con ese nombre es la del índice.

Comprobarlo: `npx playwright test herramientas/e2e/51-sin-la-seccion-pruebas.spec.ts`, con una
sesión de RENASER y otra de una segunda empresa. Desde el 13/11/2026 mira que el menú ofrezca el
índice, que la segunda empresa vea su estado vacío y nada de RENASER, que la dirección de una
versión siga llevando a Vacantes y que el navegador no pida el catálogo. ⚠️ **Escribe** en el
clon la segunda empresa, y la retira al terminar.
`15-componer-prueba` se borró con la pantalla, y `41-logotipo` mira la cabecera en
`/admin/archivadas`. Las unitarias, en `src/panel/menu.test.ts` y `src/panel/Armazon.test.tsx`; en
el backend, `CatalogoDePreguntasSoloPlataformaIT`.

---
