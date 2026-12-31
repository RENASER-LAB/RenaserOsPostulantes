# De la solicitud a la decisión: el proceso entero

Última actualización: 2026-12-31

**Los pasos 1 a 5 están corridos** contra el backend local con
`herramientas/e2e/14-vacante.spec.ts`. Del 6 en adelante —y del paso 0—, lo
que hay aquí está leído del código y de los tests, no de una ejecución.

Los dos lados a la vez: qué hace el equipo en el panel y qué ve quien postula.
Cada paso dice **dónde** se hace y **qué lo desbloquea**, porque casi todos los
atascos del sistema son un requisito que el backend exige y nadie había dicho.

---

## Antes de que exista la vacante

### 0 · Lo que ya tiene que existir

Las áreas no son parte del proceso, pero lo paran en seco si faltan. Hasta el
31/08 se creaban por fuera del panel y por eso no estaban aquí. Las pruebas del
puesto, en cambio, ya no hace falta tenerlas escritas antes: ver más abajo.

**Las áreas** · *Panel · Configuración → Áreas*

Un área es dónde trabaja alguien, y **el paso 1 la pide como obligatoria**: sin
ninguna no se registra una solicitud de talento, y sin solicitud no hay vacante.
Se crean, se renombran, se retiran y se reactivan desde ahí.

⚠️ **Retirar y borrar no son lo mismo.** Retirar deja todo donde está y se
deshace: el área sale de los desplegables y quien la tuviera asignada la
conserva. Borrar exige mover antes a otra área lo que colgaba de ella, y ese
movimiento no se deshace. Antes de confirmar, la pantalla enseña cuántas
solicitudes y cuántas personas cuelgan del área —los recuentos de verdad, no un
«¿seguro?»—, y si no puede traerlos no ofrece el botón.

**Las pruebas del puesto** · *se escriben en cada vacante*

Una vacante nueva escribe su prueba técnica en su propio editor (paso 3e), así
que no hace falta tener ninguna escrita antes de crearla. La sección «Pruebas»
del panel donde se escribían las plantillas que eligen las vacantes de antes
**se retiró el 05/10/2026** para todas las empresas, RENASER incluida: al abrir
una versión pedía el catálogo de preguntas de toda la plataforma, es decir, el
examen de las demás empresas. La dirección de una de sus versiones lleva a la
lista de vacantes.

**Desde el 13/11/2026, «Pruebas» (`/admin/pruebas`) es otra cosa**: el índice,
en solo lectura, de las preguntas del Perfil Integral y las pruebas del puesto
que la empresa ya escribió en sus vacantes, publicadas o en borrador. Sirve para
encontrar una que valga y, con permiso para corregir vacantes, copiarla a otra
vacante que use el editor, que se abre con el borrador copiado. No se escribe
nada ahí: para editar se entra en la vacante. Ver ««Pruebas»: el índice de lo
escrito en el editor» en [PANEL](PANEL.md).

Una vacante de antes sigue eligiendo la versión publicada que rinde (paso 3a).
Una plantilla nueva solo la escribe RENASER, con sus guiones: el catálogo de
preguntas es solo de la plataforma, y a cualquier otra empresa el backend le
responde 404.

### 1 · La solicitud de contratación

**Panel · Vacantes → Crear vacante**

El backend no deja abrir una vacante suelta: tiene que respaldarla una
solicitud aprobada que todavía no haya usado ninguna otra. Si no hay ninguna
`ABIERTA`, el panel lo dice y ofrece las dos salidas: aprobar una que esté en
borrador, o escribir una nueva.

Lo que pide, y todo es obligatorio: área, urgencia, el resultado principal, por
qué hace falta, qué pasa si no se contrata, por qué el equipo actual no puede
asumirlo, y **entre tres y cinco resultados esperados** con su indicador.
Menos de tres o más de cinco lo rechaza el backend.

Al crearla queda en `BORRADOR` y el mismo botón la aprueba: pasa a `ABIERTA`.

### 2 · La vacante, en borrador

**Panel · Vacantes → Crear vacante**

Se elige la solicitud que la respalda, el puesto del catálogo y el responsable.
El **puesto manda más de lo que parece**: su nivel decide qué evaluaciones
valen después.

Título y descripción son lo mínimo que ve quien postula. **Desde el 25/09/2026
la modalidad es obligatoria al crear** —Presencial, Híbrido o Remoto, de un
desplegable— y **la ciudad también, si es Presencial o Híbrido**: se elige del
mismo catálogo que usa el registro del candidato, y es lo que deja filtrar por
ciudad en el portal. Horario y «Zona o referencia» (lo que antes era
«Ubicación») no son obligatorios, pero sin ellos la ficha sale coja. Lo que
falta de modalidad, ciudad, horario, resumen y sueldo publicado hace además que
la vacante baje en el orden de «Relevantes». El detalle está en
[PANEL.md](PANEL.md).

**«Cómo se cierra»** (10/11/2026): **Permanente**, la de por defecto, la cierra alguien del equipo;
**Fecha límite** pide el día y la vacante se cierra sola ese día a las 23:59 de Lima. Un día pasado
no se guarda ni se publica. «Por plazas» ya no existe.

Queda en `BORRADOR`: **todavía no aparece en el portal**.

### 3 · Qué responderá quien postule

**Panel · la vacante → «Qué responderá quien postule»**

⚠️ **Este es el paso que bloquea la publicación**, y el que faltaba.

**Lo primero de la sección, desde el 25/11/2026 (V95), es «Etapas de esta vacante»**: qué
etapas recorrerá quien postule y en qué orden. El Perfil Integral va siempre primero; la prueba del
puesto, la simulación, la validación y la decisión se encienden, se apagan y se ordenan, salvo la
decisión, que si está va siempre la última (V98, 04/12/2026), y cada cambio se guarda al momento. Una vacante nueva nace con Perfil Integral → Prueba del puesto →
Decisión. **Con el primer postulante las etapas quedan fijas.** Lo que viene después —la prueba
técnica, el pase automático, los pesos— cambia según lo que se elija aquí, y quien postule solo
recorre y ve esas etapas. El detalle, en [PANEL.md](PANEL.md) › «Etapas de esta vacante».

| Qué se elige | Es obligatorio |
|---|---|
| Sus etapas y su orden | Siempre hay un recorrido: el Perfil Integral no se quita |
| De dónde salen sus preguntas: preguntas propias, el banco de la empresa para su nivel o sin evaluación | Siempre hay una marcada: **toda vacante nueva nace con «Preguntas propias de esta vacante»** (30/09/2026) |
| Sus preguntas propias, publicadas | **Sí, si la vacante rinde preguntas propias** (paso 3c) |
| Su prueba técnica, publicada | **Sí, si la vacante tiene la prueba del puesto en sus etapas**: en toda vacante nueva desde el 01/10/2026 (paso 3e), y desde el 25/11/2026 solo si no se la quitó. Sin ella, el bloque de la prueba desaparece y publicar no la pide |
| Qué prueba del puesto rendirá | Solo en una vacante de antes, **salvo si rinde el cuestionario técnico** (paso 3a) |
| Qué pesos rigen la decisión | No: sin elegir, rigen los generales |

⚠️ **Desde el 01/10/2026 una vacante nueva no elige nada para su etapa técnica**: no tiene los
desplegables del paso 3a ni la tarjeta del 3b, y escribe su prueba en el editor (paso 3e). Los
pasos 3a, 3b y el cuestionario del candidato que sigue son de las vacantes de antes.

«El banco de la empresa para su nivel» solo se ofrece si la empresa tiene uno
**propio** publicado para el nivel del puesto: el de RENASER ya no se presta a
las vacantes nuevas de otras empresas, y **en RENASER hay que elegirlo a mano**
si la vacante tiene que rendir los 15 formatos. Desde la primera postulación, de
dónde salen las preguntas ya no se cambia.

Con las pruebas del puesto, la misma idea: **solo se ofrecen las versiones
publicadas**, porque asignar un borrador lo rechaza el backend. Si no hay
ninguna que valga, el cartel dice cuál es el motivo —no se pudieron cargar, no
hay ninguna prueba escrita, ninguna está publicada o ninguna es de este puesto—.
Desde el 05/10/2026 ya no enlaza a ninguna pantalla, porque la sección «Pruebas»
se retiró (paso 0).

Mientras falte algo, el botón de publicar está apagado y dice qué falta.

En la misma sección, arriba del todo, **«Cómo avanza esta vacante»** (no
bloquea publicar): el interruptor
**«Calificar y avanzar sola»**, apagado de fábrica, y debajo la **«Nota mínima
para pasar el perfil integral»**, 60 por defecto (12/10/2026). Encendido, quien
llega a esa nota pasa solo a la etapa que sigue al Perfil Integral en el
recorrido de la vacante —la prueba del puesto con el predeterminado— y quien no
llega espera a que alguien del equipo decida. Si al Perfil no le sigue ninguna
etapa, queda lista para contratarla o descartarla desde su ficha. Apagado, la mínima se ve desactivada y no hace nada.
Cambiarla no mueve a nadie que ya espera. El detalle, en
[PANEL.md](PANEL.md) › «La nota mínima del pase».

Debajo de los desplegables hay una tarjeta más, **«La prueba técnica del
puesto»**, con el estado de su ficha y de su cuestionario y el enlace para
prepararla.

⚠️ **Desde el 30/08 esa tarjeta SÍ puede cerrar la puerta de publicar.** Si la
vacante eligió rendir el cuestionario técnico, publicar exige tenerlo publicado
—y entonces la versión de plantilla de prueba deja de exigirse—. Cuál de las
dos se pide lo decide el paso 3a.

### 3c · Las preguntas propias de la vacante (30/09/2026)

**Panel · la vacante → «Escribir las preguntas →»** (`/admin/vacantes/:id/preguntas`)

Con «Preguntas propias de esta vacante», el equipo escribe ahí las preguntas del
Perfil Integral: criterios con nombre y, dentro, preguntas abiertas, de opción
única, de opción múltiple o de escala, cada una con sus puntos, hasta sumar 100.
Puede copiarlas de otra vacante suya o pedir a la IA que complete lo que falta,
y publicarlas; **hasta que estén publicadas, la vacante no se publica**. Quien
postula las responde en la misma pantalla de evaluación de siempre; lo cerrado
lo puntúa el sistema y lo abierto la IA, y la ficha enseña la nota criterio por
criterio. El detalle, en [PANEL.md](PANEL.md) › Las preguntas propias de cada
vacante.

### 3e · La prueba técnica de una vacante nueva (01/10/2026)

**Panel · la vacante → «Armar la prueba →»** (`/admin/vacantes/:id/prueba`)

En el mismo editor, el equipo escribe los criterios y sus preguntas: cada
criterio vale unos puntos, que reparten sus cerradas y una parte que califica la
IA o una persona, hasta sumar 100. Los archivos se piden dentro de una pregunta
o como entregables generales, y el sistema deduce qué mira cada criterio. El
caso es opcional. En «Configuración» van el tiempo (cronometrada o sin
cronómetro, sin cambio inesperado), los materiales, las herramientas y **la
fecha límite, sin la que la prueba no se publica**; se puede poner antes de
publicar y no se copia. Puede copiarla de otra vacante suya o pedir a la IA que
la complete; **hasta que esté publicada, la vacante no se publica**. Quien
postula ve antes de empezar la fecha límite, el tiempo y cuántas preguntas y
archivos hay; la rinde con los cuatro tipos de pregunta, sube cada archivo en su
pregunta, y **solo puede entregar con todo respondido**: si el tiempo vence con algo pendiente,
queda sin completar y no se califica. Desde el 18/11/2026 el equipo la ve en
el ranking como «No la completó», solo en «Toda la tanda», y desde su ficha le
**da más tiempo** —una fecha nueva con su motivo; la persona sigue con lo que
tenía y recibe el aviso— o cierra su proceso. Lo mismo con quien no la abrió
antes de su fecha. El detalle, en [PANEL.md](PANEL.md) › La prueba técnica de
cada vacante nueva, Un editor de la prueba más simple y Las pruebas sin
completar, en la tabla, y «Darle más tiempo», y en
[02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md) › 2.9.

### 3b · La prueba técnica del puesto

**Panel · la vacante → «Preparar la prueba técnica →»** (`/admin/vacantes/:id/prueba-tecnica`)

Es el método CAZATALENTOS: la prueba técnica no se escribe a mano, la escribe
la IA a partir de lo que cuenta el dueño del puesto, y el dueño la corrige y la
publica. Dos pasos en la misma página, en ese orden:

| Paso | Qué hace | Quién decide |
|---|---|---|
| **1 · La ficha del puesto** | Diez preguntas con las palabras del dueño (resultado, riesgo, día real, época dorada, estructura, autonomía, jefe directo, lo incómodo, requerimientos y —opcional— espejo), las dos cifras de gente, los **cuatro riesgos en orden de velocidad de daño**, hasta dos eliminatorias, hasta tres requerimientos y las familias F1–F7 | Se guarda con un botón, a medias las veces que haga falta. **COMPLETA lo decide el servidor**; el panel dice qué falta |
| **2 · El cuestionario técnico** | «Pedirle el cuestionario a la IA» (solo con la ficha completa). El servidor contesta 202 y el agente REDACTOR tarda uno o dos minutos: la página refresca sola unas cuantas veces y para. Llega un borrador por bloques —experiencia, riesgo 1, 2 y 3, requerimiento, dilema y, solo en DIR, la muestra de trabajo **presencial**— con la guía de calificación de cada pregunta | Se corrige pregunta a pregunta y se **publica**: hasta entonces ningún candidato lo ve. Publicar vuelve a pasar la aduana del servidor, y si no pasa se enseña la lista de lo que hay que corregir |

⚠️ **La pregunta presencial nunca se envía al candidato.** Se enseña marcada
para que el dueño la use en su entrevista.

⚠️ **Cada generación cuenta contra el tope de IA de la empresa.** Con una
generación ya en curso, o con la IA apagada, el servidor contesta
`encolada=false` y el panel lo dice sin pintarlo como avería.

La ficha, al guardarse con la cifra de gente, deriva el **tamaño** (MICRO ·
MEDIA · GRANDE) y sugiere la versión de pesos de la etapa 1 que le corresponde,
con un botón que la asigna a la vacante: es el mismo endpoint que el
desplegable de pesos del paso 3, y con candidatos con nota pide la misma
confirmación antes de recalcularlos (`V74`).

**Cuándo se hace:** el momento natural es con la vacante en borrador, antes de
publicarla. El backend no lo ata: se puede preparar con la vacante ya
publicada, porque nadie rinde el cuestionario hasta que se publique aquí.

### 3a · Qué se rinde en la etapa técnica, y en cuánto tiempo

**Panel · la vacante → «Qué responderá quien postule»**

La etapa **Prueba del puesto** se cumple de **dos formas, y cada vacante elige
una**. No conviven: lo decidió la clienta, y el cuestionario CAZATALENTOS no es
un añadido a la prueba de siempre sino su alternativa.

| Si elige… | El candidato rinde | Y para publicar hace falta |
|---|---|---|
| **La prueba del puesto** (por defecto) | El enunciado con sus entregables y su reloj | Una versión de plantilla de prueba elegida |
| **El cuestionario técnico** | Preguntas escritas para esa vacante, que se contestan escribiendo | El cuestionario publicado en el paso 3b |

Al elegir el cuestionario, **el desplegable de la prueba del puesto
desaparece**: dejarlo visible invita a configurar las dos y sugiere que
conviven. Y aparece la línea de **cuánto tiempo tendrá la etapa**, que se
guarda con su propio botón —solo sale cuando el número cambió—. En blanco rige
el tiempo que traiga el instrumento elegido.

⚠️ **Por defecto es la prueba del puesto, y no es una preferencia:** es lo que
hacían todas las vacantes que ya existían, y la migración se lo puso a todas
para que ninguna cambiara de comportamiento.

⚠️ **Se cambia mientras nadie haya rendido todavía, y ni un minuto más.** En
cuanto alguien está dentro, el instrumento y los minutos quedan quietos: el
backend lo frena y los minutos cuentan como parte de esa quietud. Mover el reloj
con gente contestando sería cambiarles el examen por debajo.

⚠️ **Escrito, ese número manda sobre el reloj del instrumento**, y hasta
convierte en cronometrada una prueba de plazo abierto. El mínimo son **cinco
minutos**: con uno, el servidor entregaría la prueba solo sesenta segundos
después de que el candidato la abra. Lo valida el backend y el panel lo dice
antes de intentarlo.

⚠️ **Con el cuestionario no se sube ningún archivo.** Es la diferencia que más
se nota para quien postula, y la pantalla se lo dice antes de empezar.

### 3c · El candidato rinde el cuestionario

**Portal · «Mis procesos» → «Abrir prueba técnica»**
(`/procesos/:uuid/prueba-tecnica`)

Cuando el equipo le avanza la etapa, quien postula ve **«Tu prueba técnica está
lista»** y, antes de abrirla, cuántas preguntas son, cuánto tiempo tiene y que
no hay nada que subir. **El reloj arranca al abrirla**, no al avanzarle la
etapa.

Una pregunta por pantalla, con «Anterior» y «Siguiente». Lo escrito se guarda
solo, y **no se da por guardado hasta que el servidor lo confirma**: hasta
entonces dice «Guardando lo que escribiste…». No deja entregar dejando alguna en
blanco, y entregar pregunta antes porque después ya no se toca.

Al entregar, el portal **lleva al detalle del proceso**, que pasa a decir
«Estamos calificando tu prueba · No tienes que hacer nada».

⚠️ **La pregunta presencial no está.** Para DIRECCION el REDACTOR escribe doce y
el candidato rinde once: la muestra de trabajo se hace en persona.

⚠️ **Los dos instrumentos comparten los mismos estados**, así que el estado por
sí solo no dice a qué pantalla llevarlo: hace falta saber qué rinde esa vacante.
Si ese dato no llega, se trata como la prueba de siempre.

### 3d · El equipo lo lee y le pone nota

**Panel · el ranking → pestaña «Prueba del puesto» → la fila de la persona**

Se abre su ficha y ahí está **«Lo que escribió en la prueba»**, pregunta por
pregunta, con la nota de cada respuesta y el porqué. Debajo, «Pedirle a la IA
que califique la prueba».

⚠️ **Aquí NO hay que ponderar, y con la prueba del puesto sí.** Con la prueba de
siempre alguien pulsa «Calcular la nota de la prueba» para que la nota de la
etapa nazca de la rúbrica. Con el cuestionario la calcula el propio método
—índice = puntos ÷ (4 × preguntas) × 100— y **llega hecha** a la columna del
ranking. Por eso ese botón no aparece: no hay rúbrica que ponderar.

⚠️ **Una respuesta sin un episodio concreto vale cero**, aunque cumpla los otros
criterios. Es la regla del método, no un fallo: si una nota baja sorprende, es lo
primero que hay que mirar.

⚠️ **El corte por índice sigue siendo manual.** Quién avanza lo decide el equipo,
como en las demás etapas.

### 4 · Requisitos indispensables

**Panel · la vacante → «Requisitos indispensables»**

Lo único que descarta sin que intervenga nadie. Se escriben como frases que se
responden con sí o no, no como casillas: una casilla se marca sin leer.

Quien postule y no confirme uno queda fuera en el acto, y no puede volver a
postular a esa vacante. Por eso conviene dejarlos en lo que de verdad es
indispensable.

### 5 · Publicar

**Panel · la vacante → «Publicar en el portal»**

Pasa a `PUBLICADA` y sale en `/vacantes` el mismo instante; en la portada, si
está entre las 3 más recientes.

### 5b · Corregirla después (19/09/2026)

**Panel · Vacantes → el lápiz de la fila**

Mientras no esté cerrada, la vacante se corrige con el mismo formulario del
alta. La solicitud y el puesto ya no se cambian: para eso se crea otra.

Si está publicada y cambió algo que ve quien postula —título, textos,
modalidad, ciudad, zona, horario o sueldo—, **a cada postulante en carrera le
llega un solo aviso en la campana del portal**, sin correo, con lo que
cambió. Al pulsarlo va a su proceso y ve la vacante con los datos nuevos. Lo
interno —responsable, forma de cierre, fecha de cierre— se guarda sin
avisar. El detalle está en [PANEL.md](PANEL.md).

### 5c · Retirarla si no debió existir (21/09/2026)

**Panel · Vacantes → la papelera de la fila**

La vacante creada por error se elimina en cualquier estado, con un motivo
escrito y después de leer las consecuencias. Quien seguía en carrera queda con
su postulación cerrada y **un aviso en la campana, sin correo y sin enlace**:
«La empresa retiró esta vacante y tu postulación quedó cerrada. No tienes que
hacer nada». La vacante sale del tablón, y el proceso sale de «Mis procesos» de
todos los que postularon; si alguien abre un enlace viejo, lee «Esta vacante ya
no está disponible», y lo mismo si tenía abierta la prueba, la evaluación, el
cuestionario técnico o las fechas de la simulación: nada de lo que haga ahí se
guarda. Desde el panel ya no se escribe nada sobre sus postulaciones. La
solicitud que la respaldaba **vuelve a estar libre**
para crear la vacante correcta. No se deshace desde el panel. El detalle está
en [PANEL.md](PANEL.md).

### 5d · Cerrarla (10/11/2026)

**Panel · la vacante → «Cerrar vacante»**, o sola, en su fecha límite

Cerrar no es eliminar: deja de recibir postulaciones y sale del tablón. Quien
ya entregó el Perfil Integral o está en otra etapa sigue, y el equipo decide.
**Quien seguía sin entregarlo queda con su postulación cerrada**, con el correo
y la campana de siempre, y si tenía la evaluación abierta lee «La vacante se
cerró y esta evaluación ya no se puede responder.». Con «Fecha límite» lo hace
el sistema ese día a las 23:59 de Lima. El detalle está en
[PANEL.md](PANEL.md).

---

## Lo que hace quien postula

Los pasos 7 a 11 son el recorrido completo. **Desde el 25/11/2026 cada persona
recorre solo las etapas de su vacante, en su orden** (paso 3): en «Mis procesos»
y en el detalle, «Tu recorrido» tiene un tramo por etapa, y cada pantalla de
etapa lleva el número de su lugar en ese recorrido («Etapa 3 / Prueba del
puesto» en Perfil → Simulación → Prueba). «Sigue de cerca tu postulación» en Inicio muestra un ejemplo.
Las tareas y fechas de cada persona están en [Mis procesos](02-QUE-VE-EL-CANDIDATO.md).

### 6 · Encontrar la vacante y postular

**Portal · portada o «Vacantes» → `/vacantes` → ficha → postular**

Se ve sin cuenta. Postular sí la exige: entrar o crearla.

Inicio permite buscar por texto y ciudad y muestra las tres vacantes más
recientes. «Buscar vacantes» pasa la selección a `/vacantes`. Allí se puede
filtrar por ciudad, modalidad, fecha y empresa, y ordenar por relevancia o
fecha. La dirección conserva los filtros. Desde 1280 px, seleccionar un puesto
abre el panel de lectura y «Ver ficha completa» lleva a la ficha.

La ficha identifica quién ofrece el puesto. Si se publicaron, muestra el
propósito y las redes de la empresa, además del video del puesto o de la
empresa. El perfil público `/empresas/:codigo` reúne sus vacantes, misión,
visión, presentación y brochure disponibles. Se edita en el [panel](PANEL.md).

⚠️ **Crear la cuenta pide la ciudad, desde el 01/09/2026.** Un desplegable
obligatorio con las 196 provincias del Perú agrupadas por departamento, y «Fuera
del Perú» suelto al final. Se pregunta ahí y en ningún otro sitio: a quien ya
tenía cuenta no se le pide nunca, ni al postular ni después, y quien la tenga sin
ciudad sigue entrando y postulando como siempre. Por eso las postulaciones
anteriores a esa fecha no traen ciudad, y el ranking cuenta con ello en vez de
fingir que la tiene.

⚠️ **Y desde el 17/09/2026 se dice antes de pulsar, no al rebotar.** El campo se
llama **«Ciudad»** —se llamó «Dónde vives» y luego «Ubicación»— y lleva un
asterisco, igual que los otros siete datos que el formulario exige; una línea
sobre los campos explica qué significa. Sin elegir ciudad no se crea la cuenta:
sale «Selecciona tu ciudad» junto al campo y se conserva todo lo demás escrito,
y el texto de ayuda del desplegable no cuenta como elección. Si la lista de
ciudades no carga se dice con palabras y un botón la vuelve a pedir, también sin
perder lo escrito.

⚠️ **Y desde el 13/10/2026 pide el celular.** «Celular (WhatsApp)», obligatorio,
va justo después del correo con el +51 dibujado delante: nueve cifras que
empiezan por 9, o el número entero con su prefijo. Desde el 12/11/2026 el campo
no deja escribirlo mal: solo cifras, agrupadas solas como «987 654 321», sin
una décima; y si empieza por «+» o «00», un número de otro país sin el +51 (el
detalle, en [02-QUE-VE-EL-CANDIDATO](02-QUE-VE-EL-CANDIDATO.md), 2.3). Es el número desde el que
podrá escribir al bot de WhatsApp de RENASER, y se cambia en «Mi cuenta». A quien
ya tenía cuenta no se le exige: se le pide solo si quiere recibir sus novedades
por WhatsApp. **Desde el 24/11/2026 (V92) un número es de una sola cuenta**: si ya
lo usa otra, el campo dice «Ese número ya está en otra cuenta. Usa otro o entra
con esa cuenta.».

La casilla «Acepto la política de privacidad» es obligatoria.
«política de privacidad» abre el texto en otra pestaña sin alterar la casilla.
El permiso de contacto futuro es independiente y opcional.

En el formulario van los requisitos indispensables como preguntas de sí o no.
Responder «no» **no impide enviar**: la pantalla nombra los requisitos que dijo
no cumplir, avisa de que la postulación se cerrará de inmediato, y deja
elegir. La opción por defecto del aviso es volver y revisar.

Aquí vive **el único descarte automático de todo el sistema**. Pero no es lo
único que se mueve sin que intervenga una persona: también se cierra el proceso
de quien deja pasar su plazo —en la evaluación, que la vacante se cierre antes
de terminarla—, y avanzan solas las vacantes configuradas para
ello, si la nota del Perfil Integral llega a su mínima. Las tres están
enumeradas en el texto que el candidato acepta.

En la postulación, el nombre de la empresa abre la política de esa vacante.
El botón de envío identifica al destinatario si tiene nombre. El servidor
registra la aceptación del proceso aparte de la de registro. La revisión
pendiente de estos textos figura en [PENDIENTES.md](PENDIENTES.md).

«Mis procesos» confirma el envío y muestra la próxima acción o el resultado.
Solo ofrece el enlace al detalle cuando identifica la postulación recibida.
La guía de avisos se ofrece sin ocultar el mensaje de confirmación.

### 7 · La evaluación

**Portal · Mis procesos → la postulación → «Responder la evaluación»**

Se abre cuando el estado es `EVALUACION_TURNO_CANDIDATO`. Una pregunta por
pantalla, con el mapa lateral de todas y su estado para poder saltarse una y
volver.

Ocho formas de responder: `PC`, abierta/`V`, `EF-4`, `SJT-R`, `SEC`, `INV`,
`DE` y `CD`.

Lo escrito **no sale de la cola hasta que el servidor lo confirma**, se
reintenta solo cada cinco segundos, y no se deja entregar mientras quede algo
sin guardar.

**No tiene plazo** (10/11/2026): se responde mientras la vacante esté abierta,
y ni la portada ni la barra enseñan días, «Se entrega hoy» ni cuenta atrás.
Hasta entonces eran catorce días desde que postulaba, a la vista también
mientras se respondía. Si la vacante se cierra antes de que la entregue, su
proceso se cierra con ella (paso 5d).

**Si no la entrega, se le recuerda** (07/10/2026): por correo y en la campana, a
las 24 horas de que le tocara; nunca de noche (solo de 8:00 a 21:00, hora de
Lima), una sola vez, y la empresa lo puede apagar en sus parámetros. El de «24
horas antes de que venza» ya no sale, porque no hay fecha.

**Al entregar** vuelve a su proceso con «Evaluación entregada. Te avisaremos por
correo y en la campana cuando haya novedades.». La IA califica la evaluación y,
mientras tanto, el panel enseña su nota «en camino». Si la vacante avanza sola
(12/10/2026), al terminar la nota del Perfil Integral:

- **Llega a la nota mínima de la vacante** (60 por defecto): pasa sola a la
  prueba, con el correo y el aviso de la campana.
- **No llega, o no hay nota completa**: se queda en «Tu perfil está en
  revisión» y alguien del equipo decide con «Avanzar». Nadie se descarta por
  nota. Si después una persona ajusta o recalifica y ahora llega, pasa sola.

En una vacante sin evaluación pasa lo mismo con la nota del currículum, después
de postular. La prueba ya no se abre al entregar: eso duró del 07/10 al
12/10/2026, cuando el pase no miraba la nota.

### 8 · La prueba del puesto

**Portal · Mis procesos → la postulación → «Hacer la prueba»** —en las vacantes
que avanzan solas, en cuanto su nota del Perfil Integral llega a la mínima—

**La hora la manda el servidor**: el cronómetro recalcula cuánto falta hasta la
hora de vencimiento del backend descontando el desfase entre relojes, así que
cambiar la hora del equipo no lo mueve.

⚠️ **Hay dos plazos y pueden regir A LA VEZ.** Los minutos los trae el
instrumento y empiezan a contar cuando el candidato abre la prueba; la fecha de
cierre la pone la convocatoria y es la misma para todos. Manda **el que caiga
antes**. Antes de empezar, la pantalla dice los dos y cuál acorta a cuál: decir
solo los minutos dejaba a quien abriera a las 17:40 con un cierre a las 18:00
leyendo noventa minutos cuando tenía veinte.

**El correo «tu prueba está disponible» dice lo mismo** (07/10/2026): el tiempo
y la fecha límite de esa persona, en hora de Lima —«90 minutos desde que la
empieces, hasta el vie 10/10 a las 23:59»—, y ya no «desde este correo». El
aviso llega también a la campana. **Si no la empieza, se le recuerda**: a las
24 horas y 24 horas antes de su plazo. Quien ya la empezó no recibe nada.

**Y por WhatsApp, si lo encendió** (beta solo de RENASER y apagada). Desde el
24/11/2026 (V92) se enciende una vez para toda la cuenta en «Ajustes de avisos» —la
tuerca del panel de la campana— y vale para todos sus procesos, también los que
vengan: postular con WhatsApp encendido vincula la postulación sola. Desde el
09/12/2026 (V100) se activa siempre con un clic, sin escribir antes al bot
—también tras escribir BAJA—: el bot le manda un WhatsApp para confirmarlo y,
con WhatsApp encendido, «¿Tienes dudas?» le abre el chat del bot. Hasta ese
día, con un número que nunca había escrito, se le abría el chat y quedaba activo
solo cuando escribía desde él. Cuando le toca algo
—la prueba disponible, elegir fecha, empezar la validación— se lo dice también
por ahí, además del correo y la campana. Nunca recordatorios ni cierres.

**Y puede apagar el correo y la campana** en la misma ventana: entonces no le
llegan los de sus procesos (los de la cuenta, como recuperar la clave, sí). La
primera vez que entra en «Mis procesos» con alguna postulación, una guía de tres
pasos sobre la campana le enseña dónde están sus avisos y la tuerca, y en el
último le invita a activar WhatsApp; sale una vez por cuenta (V93). Ver
[02-QUE-VE-EL-CANDIDATO](02-QUE-VE-EL-CANDIDATO.md), 2.6b.

### 9 · La simulación

**Panel · Simulación** para crear las fechas · **Portal** para elegir una

El equipo crea sesiones con su fecha, duración, modalidad y cupo. Quien llega a
esa etapa elige la que le convenga.

El panel enseña también **quiénes** se inscribieron: `Inscritos.tsx` pide
`GET /panel/sesiones-simulacion/{id}/inscritos`. El detalle, en [PANEL.md](PANEL.md).

### 10 · La validación

El periodo trabajando. La pantalla del portal existe y **no se enlaza desde
ningún sitio**: el backend no expone ni los días, ni el responsable, ni las
métricas, y enseñar «Día 6 de 15» inventado a quien de verdad está trabajando
esos días es peor que no enseñar nada.

### 11 · La decisión

Si sale ámbar —hay una duda que resolver antes de decidir—, el portal enseña el
formulario **entero y apagado**, y dice por qué antes de que nadie escriba: no
hay ruta para leer qué evidencia se pide ni para enviarla. Lo que sí funciona
es escribirle al equipo, y es lo que lleva el acento.

La decisión favorable confirmada genera un aviso de contratación en el portal
cuando corresponde avisar y el canal está activo. El aviso enlaza a la
postulación. El resultado `CONTRATADO` muestra la bienvenida. En `NO_CONTINUA`
se ofrecen hasta tres vacantes recientes distintas de las ya postuladas.
La lista de procesos y su historial también están disponibles sin avisos.

### 12 · Después de contratar: la reseña (28/09/2026)

Desde el 29/09/2026 se contrata con «Contratar» en la ficha del postulante, y
después se le puede dar de alta como colaborador ([PANEL.md](PANEL.md) ›
Gestión de personas). A partir del mes, la empresa abre la
ficha de esa persona —en «Toda la tanda» de su vacante— y le deja de 1 a 5
estrellas y una opinión, que puede cambiar durante 30 días. A la persona le
llega un aviso en la campana; la lee en su perfil y puede responderla o
reportarla. Cuando se postule a otra empresa, esa empresa la lee en la ficha y
en la columna «Reseñas» de la tabla. **No cambia ninguna nota ni el orden de
nadie.** El detalle: [PANEL.md](PANEL.md) › Reseñas de empresas y
[02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md), 2.15.

---

## Cómo el equipo mueve a la gente de etapa

**Panel · la vacante → «El ranking, etapa por etapa»**

El ranking **es la mesa donde se decide**, no un informe que se mira. Tiene
**una pestaña por etapa del recorrido de la vacante**, en su orden —con las
cinco, las cuatro etapas que puntúan y Decisión; desde el 25/11/2026 una vacante
Perfil → Prueba → Decisión tiene tres— y cada fila trae la nota de la etapa
elegida, adecuación, potencial, alertas y riesgos críticos. Al terminar la
última etapa no hay «Avanzar»: se contrata o se descarta.

A quién se mira lo eligen **tres cortes** con su cifra al lado, y desde el
07/09/2026 los tres contestan **una sola pregunta: de quién es la pelota**.

- **«Pendiente»**, que es con lo que abre la pantalla. Trae a quien espera una
  decisión de la empresa: el candidato ya hizo lo suyo y falta que alguien de
  dentro —el equipo de Talento, o el responsable del área— lo mire y lo mueva. Es
  la bandeja de trabajo: lo que se puede cerrar hoy. (Se llamó «Por revisar»
  hasta el 18/09/2026: cambió el rótulo y nada más, las mismas filas y la misma
  cifra.)
- **«Le toca al candidato»**. Tiene la evaluación o la prueba pendiente, y hasta
  que no la haga no hay nada que decidir. Es el otro trabajo, el de perseguir.
- **«Toda la tanda»**, sin filtrar y con los que ya terminaron dentro.

Los dos primeros **son disjuntos**: un estado espera a la empresa o al candidato,
nunca a los dos, así que nadie sale en los dos botones.

⚠️ **Quien no completó la prueba del puesto sale solo en «Toda la tanda»**
(18/11/2026). Su estado sigue siendo «le toca al candidato», pero no tiene nada
que hacer hasta que alguien le dé más tiempo: si saliera en «Le toca al
candidato», el equipo tendría que perseguir cada prueba que se quedó sin
completar. Se le consulta en «Toda la tanda», con el filtro «Prueba».

⚠️ **Sumados NO dan la tanda entera, y se aceptó a propósito.** Quien está siendo
calificado por la IA y quien acaba de postular no esperan a ninguna persona:
esperan al sistema. No salen en ninguno de los dos primeros y se les encuentra en
«Toda la tanda», que por eso es el escape que nombran los dos vacíos. La
alternativa era un cuarto botón para un grupo sobre el que nadie puede hacer nada.

⚠️ **Hasta el 07/09 el corte por defecto era «Con nota de esta etapa», y filtraba
por la nota sin mirar el estado.** Como la nota no se borra al avanzar, en la
pestaña de Perfil integral salían los que ya estaban rindiendo la prueba del
puesto: gente calificada, con su nota puesta, y sobre la que no había ninguna
decisión que tomar. La lista que se abre para decidir traía sobre todo a quien ya
estaba decidido, y ese fue el motivo del cambio. Quien quiera ver a todo el que
sacó nota alguna vez no ha perdido nada: está en «Toda la tanda» ordenando por la
columna Nota, o con el filtro de nota del botón «Filtros».

Encima de la tabla, una línea reparte a los que **todavía no tienen nota** en
tres: los que ya la hicieron y esperan la calificación, los que no la han hecho
todavía y los que están parados en otra etapa. Hasta el 07/09/2026 quien acababa
de postular caía en el primer grupo —se anunciaba que «ya la hicieron» sin que
nadie hubiera contestado una sola pregunta—; ahora cuenta donde le corresponde,
entre los que no la han hecho. En la pestaña de la prueba la línea añade, desde
el 18/11/2026, «· N no la completaron» cuando hay alguno, y esos no cuentan
además entre los que no la han hecho.

Al abrir una fila, la ficha es de la etapa: en Perfil integral (y en Decisión)
salen **las dos tablas** —el CV criterio a criterio y la evaluación del banco
con la nota, el porqué y la evidencia citada por la IA en cada respuesta
abierta—; en Prueba y Simulación, su rúbrica; en Validación, el periodo y sus
métricas.

En Perfil integral y Decisión va además **«Hallazgos»** (04/09/2026): lo que el
agente marcó del candidato, cada uno con su frase y con en qué se basa. Agrupados
por tipo, que es el orden en que se leen: **fortaleza, riesgo crítico, riesgo
desarrollable y falta de evidencia**. Una falta de evidencia no es un riesgo —un
riesgo es algo que la persona hace mal, un hueco es algo que no sabemos— y suele
ser lo que decide qué preguntar en la entrevista.

⚠️ **No sale en la ficha de la prueba del puesto, y la columna de Veredicto
tampoco.** Ese veredicto lo escribe la etapa 1 y no se recalcula por etapa, así
que desde el 29/09/2026 solo existe en la pestaña de Perfil integral: en las otras
cuatro contradecía la nota de al lado. Para saber cuál es el riesgo de un «Con
riesgo» hay que abrir a esa misma persona en Perfil integral. Se probó a enseñar
los hallazgos también en la prueba y se quitó: ahí «¿Por qué contratarlo?» y «Lectura de la prueba» salen
enteros de la rúbrica de esa prueba, y una segunda lista de fortalezas sacada del
currículum invita a confundir las dos fuentes.

⚠️ **«Con riesgo» no significa que haya un riesgo crítico.** Caen en ese grupo
dos poblaciones: quien llega a la nota alta arrastrando un riesgo crítico, y quien
se queda entre los dos cortes de nota sin arrastrar ninguno.

⚠️ **Las alertas —`CONTRADICCION`, `DEMASIADO_IDEAL`— no se pintan en ninguna
pantalla**, aunque el ranking las cuente en su columna. Una alerta no descarta a
nadie (RF-64): es una pregunta para la conversación final. Hoy ese contador no se
puede abrir.

1. Se marca la casilla de quienes avanzan.
2. Se escribe **un motivo**, obligatorio, que vale para toda la tanda.
3. «Marca a quienes avanzan» lo confirma uno por uno; si alguno falla, se
   cuenta y se dice.

Al pulsar una fila se abre su ficha **debajo de la propia fila**, no en otra
página: comparar es la razón de estar ahí, y perder la tabla para ver un
detalle rompe la comparación. Dentro va el perfil integral, con lo que la
calificación tuvo en cuenta y por qué.

### Y ahora también se puede decir que no (11/09/2026)

Al final de esa ficha —después del nombre, del recorrido y de lo que entregó, que
es el orden en que se decide— hay un botón **«Descartar»**. Hasta hoy la mesa
podía calificar, mover fechas y hacer avanzar a alguien, pero **no tenía forma de
cerrar el otro lado**: para decir que una persona no sigue había que salirse del
panel.

Pide **una sola cosa**: por qué no continúa, escrito a mano. Con eso la
postulación pasa a «no continúa» y el motivo queda en su recorrido, que es lo que
contesta dentro de seis meses a «¿por qué se cerró esto?».

⚠️ **Al confirmar le llega un correo al candidato**, al momento y sin vuelta
atrás: es la carta de rechazo, no un cambio de estado que alguien vaya a revisar
después. La ventana lo dice con su nombre delante y **antes** de pedir el motivo,
porque decirlo después sería decirlo cuando ya salió.

⚠️ **Lo que se escribe no se lo mandamos a él.** El correo que recibe es siempre
el mismo; el motivo lo lee el equipo. Sin avisarlo, alguien redactaría una
devolución personal creyendo que la lee quien la merece.

El botón solo lo ve quien puede mover postulaciones —Talento y Dirección—, y
sobre alguien que ya terminó su recorrido no sale: en su lugar va una línea que lo
dice, porque un botón que desaparece sin explicación deja pensando si lo que falta
es un permiso.

**Y a varios de golpe, sin abrir sus fichas.** En la barra que aparece abajo al
marcar a alguien, al lado de «Avanzar», está «Descartar…»: se marcan las casillas, se
escribe un motivo que vale para todas y se elige qué hacer con ellas. Ese botón no
actúa al pulsarlo — abre una ventana **con los nombres escritos**, que es donde se
ve si quedó marcada alguien de una pestaña anterior. Va una a una: quien no se
pueda descartar sale nombrada al final y no frena a las demás.

**Y se puede descartar sin avisar.** Una casilla, encendida de salida, en los dos
sitios. Quitarla cierra la postulación sin que al candidato le llegue nada. Es para
cuando ya se habló con esa persona: una carta automática detrás de esa conversación
dice lo mismo pero peor.

⚠️ **Callar el correo no borra el rastro.** Que no se le avisó queda escrito en su
recorrido, para que quien lo lea dentro de seis meses no dé por hecho que se le
dijo — y sepa qué contestar si esa persona llama preguntando.

### El ponderado de lo ya rendido (04/09/2026)

En la pestaña **Prueba del puesto**, y solo en ella, la tabla trae una columna
más: **Ponderado**. Es lo que el candidato lleva sacado sobre 100 contando las
dos etapas que ya ocurrieron —el perfil integral, que por dentro es el currículum
y el banco de preguntas, y la prueba—, reescaladas sobre la suma de sus pesos.

Existe porque hasta que las cuatro etapas terminan **no hay ninguna cifra que
compare la tanda**, y a quién seguir se decide mucho antes. Solo sale en esa
pestaña: en la del perfil la mitad de la cuenta todavía no puede existir para
nadie, y en simulación y validación ya hay notas posteriores que una cifra que
las ignora invitaría a pasar por alto.

Ocupa lo mínimo —una columna de cifra, que se puede apagar como cualquier otra— y
**el desglose vive en el título**: al pasar el ratón se leen las tres notas con
las que hay detrás de la cifra, currículum, perfil integral y prueba. Cuando
no hay cifra, el guion dice **cuál de las dos notas falta**, que es lo accionable.

Se puede ordenar por ella, y va también al Excel del ranking.

⚠️ **No es la nota final.** La final la calcula la Decisión con las cuatro etapas
y es la que se compara con los umbrales del semáforo. Esta mezcla dos, y por eso
el título emergente de su cabecera lo dice con todas las letras: una columna llamada
«Ponderado» al lado de una llamada «Nota» se leería como el resultado del proceso.
Solo ahí: en el menú «Columnas» la casilla dice «Ponderado» a secas, y el botón de
ordenar, «Ordenar por Ponderado».

### Por qué esa prueba no tiene nota (18/09/2026)

En la pestaña **Prueba del puesto**, una celda sin cifra decía «sin cerrar»
pasara lo que pasara. Detrás había cosas distintas, y solo una era trabajo del
equipo. Desde el 18/11/2026 son estas, y «Prueba incompleta», que se le decía
también a quien aún tenía tiempo, desapareció:

| Lo que pasó con su prueba | Lo que dice la celda |
|---|---|
| Ya tiene nota | La nota. **Un cero es una nota** y se pinta como número |
| La entregó —a mano, o sola al vencer con todo respondido— y su rúbrica todavía no tiene nota | **«Pendiente de calificación»** |
| Se le acabó el tiempo con algo sin responder o sin subir, o se le pasó la fecha sin abrirla | **«No la completó»**, y sale solo en «Toda la tanda» |
| La abrió y su tiempo sigue corriendo | **«En curso»** |
| La tiene y no la ha abierto | **«Sin empezar»** |
| No hay prueba suya de la que hablar | El motivo de siempre, que dice dónde está parada: «sin cerrar» a quien está justo ahí |

Al pasar el ratón por encima, la frase entera explica el porqué: cuándo la
entregó, cuándo se le acabó el tiempo y qué le faltó, o hasta cuándo tiene.

«Pendiente de calificación» es el único caso en que **la pelota es del
equipo**: esa persona ya hizo lo suyo y falta poner las notas que la IA no puede
poner —un video, un enlace, un criterio de los que mira alguien—. Antes se leía
igual que «no la ha hecho», y se salía a perseguir a quien ya había entregado.
A quien no la completó se le puede **dar más tiempo** desde su ficha: ver
[PANEL.md](PANEL.md) › Las pruebas sin completar, en la tabla, y «Darle más
tiempo».

**Se calcula al abrir el ranking**, con lo que hay en ese momento: no se guarda
nada, y quien entregue, califique o vea pasar su fecha hoy ve el texto nuevo al
recargar.

⚠️ **Quién decide esto es el backend**, mirando el intento de esa persona: si
la abrió, si hubo entrega, si se cerró sin completar y si su fecha ya pasó.
Desde el navegador esos casos se ven igual —una nota que no está— y el estado de
la postulación no los separa.

⚠️ **Sin intento no se dice nada nuevo, y se decidió así.** Ahí caen quien
todavía no llegó a la etapa técnica **y las vacantes que rinden el cuestionario
técnico**, que no crean intentos: todas sus filas sin nota siguen diciendo «sin
cerrar», también las de quien ya entregó. Es un pendiente conocido, no un fallo
abierto.

⚠️ **El Excel lo hereda solo a medias.** En la hoja, quien no la completó va
con la nota en blanco (18/11/2026); cualquier otra nota de la prueba que falta
sigue diciendo «rúbrica incompleta». La descripción del recorte dice «Pendiente».

### Ordenar la mesa (01/09/2026)

Cuatro cabeceras se pulsan: **Candidato**, **Ciudad**, la **nota** de la etapa y
**Pretensión**. Cada una tiene tres estados y se recorren pulsándola: primero el
sentido natural de la columna —la nota abre por la **mayor**, porque un ranking
es eso y recibir los ceros arriba obligaría a un segundo clic siempre; los
textos van de la A a la Z, y la pretensión de la más baja, que es la que cabe en
presupuesto—, luego el inverso, y al tercero **se vuelve al orden que mandó el
backend**, que es el que agrupa por prioridad y ordena la nota dentro de cada
grupo. Sin ese tercer estado habría que recargar la página para recuperarlo.

Todo esto pasa **en el navegador**: ordenar o filtrar no le vuelve a pedir nada
al servidor.

⚠️ **Cuando se ordena por una columna, manda esa columna y nada más.** El orden
es plano. Hubo una versión que ordenaba la nota **dentro** de cada grupo de
prioridad y se quitó: con cuatro filas saliendo 55, 74, 61, 95 la mesa se lee
como rota, y la etiqueta del grupo dentro de la celda del candidato no bastaba
para explicarlo. Un orden que hay que explicar no está ordenando. Y agrupar casi
nunca cambiaba nada, porque los grupos que la IA escribe cuelgan de la propia
nota.

**El grupo de prioridad se sigue pintando en cada fila.** Ya no mueve a nadie,
pero que alguien llegue a un 95 arrastrando un riesgo crítico es justo lo que hay
que ver antes de llamarlo, y el número solo no lo dice. Es del panel: **al
candidato no se le enseña nunca**, ni ahí ni en ningún sitio.

**Los vacíos van al final, suba o baje el orden.** La ausencia se decide antes de
aplicar el sentido; invertir la comparación entera llenaría la primera pantalla
de filas sin dato justo al pulsar «de mayor a menor».

### Filtrar sin perder el corte (01/09/2026)

La búsqueda por nombre va encima de la tabla; el resto, dentro del botón **«Filtros»**
(desde el 23/09/2026), y todo convive con los tres cortes de la botonera. Los filtros
se conservan al cambiar de etapa. Cómo se ven y se quitan, en [PANEL.md](PANEL.md).

| Filtro | Qué hace |
|---|---|
| **Buscar por nombre** | Compara **sin tildes ni mayúsculas**: media tanda se llama Fátima, Lucía o Muñoz, y quien teclea `fatima` en un buscador que compara literales no encuentra a nadie y concluye que la caja está rota |
| **Fecha de postulación** | Un día o un rango. Quien no tiene fecha queda fuera, y se dice |
| **Calificación con IA** | Calificada, en curso o fallida. Es la del currículum, también en las etapas siguientes |
| **Ciudad** | Las que de verdad hay en la tanda, con cuántas trae cada una, y se marcan varias. **Salen de las filas, nunca del catálogo de ubigeo**: servirlo del catálogo ofrecería 196 filtros que no devuelven a nadie |
| **Nota** | Desde–hasta, sobre la nota de la etapa que se está mirando |
| **Pretensión** | Desde–hasta. Sale quien pida algo dentro de esa banda |

⚠️ **Un rango deja fuera a quien no declaró el dato, y es a propósito.** Una fila
sin nota no es «≥ 60», y una sin pretensión no cabe en ninguna banda; colarlas
por si acaso llenaría de huecos justo la lista que se pidió recortar. La pantalla
lo dice debajo de cada rango, y vuelven quitando el filtro, que es un clic: la «×»
de su etiqueta, o «Borrar filtros».

Con cualquier filtro puesto, la pantalla dice **cuántas se ven de cuántas** de
ese corte. Ocultar sin decirlo es el indicador que miente.

### Dos columnas nuevas, y cuándo no se pintan (01/09/2026)

**Ciudad** y **Pretensión** van pegadas al candidato, porque es lo que se lee
junto al decidir a quién llamar. La pretensión **no es un dato nuevo** —vive en
el perfil del candidato desde antes—: nueva es la columna que la trae a la mesa.

⚠️ **Si ninguna fila trae una de las dos, esa columna no se pinta y se explica
por qué** — y no es el mismo motivo en las dos:

- **Ciudad:** todavía no hay ninguna en la tanda, porque solo se le pide a quien
  crea su cuenta desde ahora y ninguna postulación anterior la trae.
- **Pretensión:** o ninguno de estos candidatos la declaró, **o quien mira no
  puede verla**. Viaja con el permiso `ver_pretension`, que solo tiene Dirección,
  para que el sueldo no pese al calificar. El nulo por sí solo no separa los dos
  casos, así que el backend manda además si se pudo consultar: sin esa señal la
  frase tendría que nombrar los dos motivos sin afirmar ninguno, y una pantalla
  que enumera hipótesis no está informando.

Una columna entera de guiones no es una columna: es una promesa incumplida que
además se lee al revés, «nadie pidió sueldo».

### La hoja de Excel (01/09/2026)

**Panel · el ranking → «Descargar Excel (n)»**

Solo en **Perfil integral** y **Prueba del puesto**, si la vacante las tiene:
son las dos etapas con rúbrica que sostienen una hoja de detalle, y en las
demás el botón **no existe**, en vez de salir y fallar con un 400. Ofrecer una descarga que el
servidor va a rechazar es peor que no ofrecerla.

La hoja lleva **exactamente las filas que se están viendo, y en el orden de la
pantalla**: el panel manda la lista de ids ya ordenada y el backend escribe en
ese orden y nada más. Por eso el botón dice cuántas van y la línea de debajo lo
repite mientras haya un filtro puesto.

⚠️ **Dentro va de qué recorte salió**: la etapa, el corte de la botonera, cada
filtro con su valor, el orden aplicado y —si la columna de pretensión salió
vacía— por qué. Es donde más falta hace: la hoja se descarga, se reenvía y se
abre lejos del panel, donde ya no hay ninguna pantalla que pueda explicar que un
blanco ahí puede ser un permiso y no un candidato que no pidió sueldo.

### Los informes de cada etapa (16/11/2026)

**Panel · la ficha del ranking → «CV», «Evaluación» o «Prueba»; o «Ver informes»**

El Excel sirve para comparar a todos; el informe, para leer a una persona. En
cuanto la IA termina de calificar una etapa, esa persona tiene su informe: el
del CV y el de la evaluación en «Perfil integral», el de la prueba en «Prueba del
puesto». Cada uno dice qué se evaluó, qué nota tuvo, en qué es fuerte, qué
debilidades tiene y qué queda por verificar, y eso último **pasa al informe
siguiente**: lo que el CV deja en duda se mira en la evaluación, lo que queda de
la evaluación, en la prueba, y lo que queda al final, en la entrevista. Desde el
25/11/2026 lo que deja el Perfil Integral se nombra por la etapa que le sigue en
el recorrido de la vacante —o por la entrevista, si no le sigue ninguna—, y una
vacante sin prueba del puesto no tiene informe de la prueba: su visor ordena por
la nota del Perfil Integral.

Quien lleva la vacante lo baja en PDF desde la ficha, o abre «Ver informes» y
pasa de un postulante al siguiente sin salir, para leer antes de entrevistar o
bajar los de toda la vacante de una vez. El visor solo lee: para ajustar una
nota, mover o descartar, «Abrir ficha» lo lleva de vuelta a la ficha. Si una
etapa todavía no tiene nota, su botón sale gris y dice por qué. El detalle, en
[PANEL.md](PANEL.md) › Los informes por etapa.

Desde el 17/11/2026, el visor pone **arriba a quien ya tiene las tres notas**
—CV, evaluación y prueba—, de la nota ponderada más alta a la más baja, y
debajo a los demás en el orden del ranking; el `.zip` de la vacante numera sus
carpetas igual. Cuando alguien de la vacante ya tiene nota de simulación o de
validación, va primero quien tiene más etapas calificadas. Junto al currículum sale **el celular** del candidato, para
llamarlo o escribirle por WhatsApp, y quien puede descargar entregables **abre
lo que entregó** desde el informe de la prueba, en el visor y en el PDF.

### El informe general: comparar a los primeros (31/12/2026)

**Panel · el ranking o «Ver informes» → «Informe general»**

Cuando hay que elegir entre los que van mejor, el equipo abre el informe general
de la vacante. Ve a los cinco primeros, uno al lado del otro: sus notas, su
experiencia, sus riesgos y lo que respondieron a las mismas preguntas. Si quiere
comparar a otros, los cambia. Todo eso lo calcula el sistema y sale al momento.

Si hace falta la explicación, pulsa «Generar informe» y la IA escribe por qué va
primero el primero, qué separa a cada uno del siguiente y qué preguntarles en la
entrevista. Otra pasada de la IA revisa esos textos, y solo quedan los que
aprueba; en lugar de los demás va una frase hecha con los datos. **La IA no pone
notas, no cambia el orden y no dice a quién contratar**: eso lo decide una
persona. Después se baja en PDF, entero o solo la comparación, para llevarlo a la
reunión.

Si más tarde cambia una nota, la página lo avisa y no reescribe nada sola. El
postulante no ve nada de esto. **Falta probarlo con la IA de verdad antes de
usarlo en casos reales.** El detalle, en [PANEL.md](PANEL.md) › El informe
general de la vacante.

---

## Configuración

**Panel · Configuración**

| Bloque | Qué hace |
|---|---|
| Parámetros | Editar los del proceso. **Exige motivo**: queda auditado |
| Banco de preguntas | Subir un Excel con su nivel y su etiqueta |
| Áreas | La estructura de la empresa: crear, renombrar, retirar, reactivar y borrar (paso 0) |
| Equipo | Quién tiene acceso, y en qué área está cada quien |
| Permisos | El reparto de permisos por rol |
| Reseñas reportadas | **Solo la plataforma**: mantener u ocultar, con una nota, lo que se reportó de una reseña o de una respuesta. Ninguna decisión sale con un clic: antes, una ventana dice lo que va a pasar y que no se puede deshacer. A cualquier otra empresa no le aparece |
| Solo lectura | Las plantillas **de evaluación** y las versiones de pesos que existen |

Las áreas van justo antes del equipo, y no es cosmética: un área es dónde
trabaja alguien, así que la tabla del equipo no se entiende sin haber visto esa
lista.

⚠️ **El perfil de la empresa tampoco está aquí** (16/11/2026): es una entrada
propia del menú, «Perfil de la empresa», para Talento, Dirección y Administrador.
Tampoco el brochure (18/11/2026): va en la pestaña «Brochure» de ese módulo.

⚠️ **Las pruebas del puesto NO están aquí**, aunque suenen a configuración:
cada vacante nueva escribe la suya en su editor (paso 3e), y la sección propia
de las plantillas se retiró el 05/10/2026 (paso 0). Lo que sigue en solo
lectura son las plantillas de **evaluación**, que se editan por un flujo propio
que todavía no está en el panel.

---

## Los huecos del backend que se notan

| Qué falta | Dónde se nota |
|---|---|
| Las rutas de la decisión ámbar y de la validación | Las dos pantallas del portal están completas y no se pueden conectar |

Y uno más, que no es una ruta: `GET /panel/bandeja` devuelve 500 en el backend
local.

---

## Comprobarlo entero

```bash
npx playwright test herramientas/e2e/14-vacante.spec.ts
```

Abre un Chrome de verdad y recorre los pasos 1 a 5, comprueba que la vacante
sale en la portada del portal, y **la cierra al terminar**: una vacante
publicada la ve cualquiera que entre (se puede eliminar desde el panel, por borrado
lógico, pero la prueba no debe dejar rastro). Deja las
capturas en `capturas/`.

```bash
npx playwright test herramientas/e2e/17-prueba-tecnica.spec.ts
npx playwright test herramientas/e2e/17-prueba-tecnica.spec.ts
```

El paso 3b: una vacante en borrador, la tarjeta, la ficha rellenada hasta que
el servidor la declara COMPLETA y deriva el tamaño. **Sin `DE_VERDAD=1` no le
pide nada a la IA** —cuesta una llamada al modelo y cuenta contra el tope— y
lo dice; con él sigue hasta corregir una pregunta y publicar el cuestionario.

```bash
npx playwright test herramientas/e2e/16-cuestionario-tecnico.spec.ts
```

Los pasos **3a, 3c y 3d de una tirada**: la empresa elige el cuestionario y su
tiempo, la IA lo escribe, la vacante se publica, una candidata se registra,
postula, el equipo la avanza, ella contesta y entrega, y el panel lo lee con
nota. Es el recorrido que no existía en ningún sitio.

⚠️ **Gasta DOS llamadas al modelo**, el REDACTOR y el EVALUADOR_TECNICO.
`PARAR_EN=10` corta justo antes de la primera y deja ejercitado todo el panel
gratis; `CONTINUAR=1` y `DESDE_CALIFICAR=1` retoman una corrida a medias sin
volver a pagar lo ya escrito.

⚠️ **Necesita una vacante recién creada en BORRADOR** —afirma el estado de
salida, así que una segunda corrida sobre la misma falla— y **su propia base y
su propio vhost de RabbitMQ**: compartir el broker con otro backend le roba los
mensajes de la IA.

⚠️ **Escribe en la base local**, así que hace falta el Spring en `localhost:8081`
y `API_URL=http://localhost:8081` en `.env.local`. Nunca contra producción.

**Lo que hace falta levantado para las que escriben.** Lo normal es lo de
siempre —el Spring en `localhost:8081` y este portal en el 5174— y entonces
`PORTAL` sobra. Lo que no cambia de un sitio a otro son tres reglas:

- **`API_URL` de `.env.local` tiene que apuntar a donde esté el backend de
  verdad**, sea el puerto que sea. Sin `API_URL`, el proxy de Vite va al
  **8081**; si lo apuntas al **8080**, ahí suele estar **Adminer**, que contesta
  200 a todo: apuntar mal no da un error, da una e2e que pasa sin probar nada.
- **`PORTAL` tiene que ser el puerto de este portal**, no el del backend.
- **La base tiene que ser propia del worktree** cuando hay más de uno vivo.
  `renaser_db` la comparten todos, y dos ramas pueden traer migraciones con el
  mismo número: la primera que arranca deja a la otra sin poder migrar. Se clona
  con `docker exec renaser-postgres createdb -U postgres -T renaser_db <nombre>`
  y se apunta ahí con `spring.datasource.url`.

La e2e que escribía una prueba del puesto desde cero, `15-componer-prueba`, se
borró el 05/10/2026 con la sección «Pruebas» del panel (paso 0).
