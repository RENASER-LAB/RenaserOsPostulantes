# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

**Quien postula** puede buscar trabajo desde su teléfono o computadora,
conocer a la empresa y decidir si quiere participar. Tras enviar su postulación,
necesita saber qué le toca, qué cambió y quién debe actuar.

**El equipo de Talento** administra la selección en `/admin`. Usa una sesión
independiente de la del postulante.

## Product Purpose

EX busca conectar personas y empresas que comparten una visión, intereses o
propósito. Una persona puede leer el propósito del puesto y el de la empresa,
su misión y su visión cuando se publican, y decidir dónde postular.
El buscador y las oportunidades tras un proceso finalizado facilitan explorar.
La plataforma deja la elección de vacante en manos del postulante.

## Positioning

La experiencia combina una búsqueda pública con seguimiento privado. La portada
muestra un ejemplo de historial y pendientes. En «Mis procesos», la siguiente
acción, el estado de espera y la respuesta final corresponden a datos reales
de la postulación. La comunicación distingue los requisitos indispensables de
la evaluación, la ayuda de la IA y la decisión de una persona.

## Operating Context

**Cada vacante tiene su recorrido.** Perfil Integral abre el proceso y puede
ser su única etapa. La empresa puede incluir Prueba del puesto, Simulación y
Validación en el orden que defina. Decisión queda al final cuando se incluye.
El portal utiliza los códigos y el orden recibidos del backend. Los dieciocho
estados se interpretan en `src/dominio/estados.ts`.

La primera tarea después de postular depende de la vacante. «Postulación
enviada» confirma la recepción. Un proceso puede pasar a evaluación, quedar
en espera o haberse cerrado. La persona siempre puede consultar el detalle
cuando se dispone del identificador.

**El backend sí dice cómo se llama el candidato, desde el 05/09/2026.** Entrar —con contraseña
o con el enlace del correo— devuelve `nombre` y `apellidos` junto al token, y
`GET /portal/auth/sesion` los da cuando el portal arranca de un token ya guardado. Las dos vías
hacen falta: el portal solo entra una vez, y en la segunda visita no había a quién preguntar.

**Hay dos formas de entrar, y las dos son normales:**

- Con correo y contraseña, para quien se registró en el portal.
- **Con un enlace del correo, sin contraseña**, para quien llegó por una carpeta de currículums
  y no tiene cuenta. Es la vía de toda una tanda de candidatos.

**Crear la cuenta pregunta dónde vive, y solo ahí.** Desde el 01/09/2026 el registro pide la
provincia —196 del Perú, más «Fuera del Perú» para quien no está en ninguna— y no deja terminar
sin ella. **A quien ya tiene cuenta no se le pregunta nunca**, ni al postular ni después: las
postulaciones anteriores a esa fecha no traen ciudad, y cualquier pantalla que la use tiene que
contar con que falte.

Los plazos los fija el servidor. La ficha previa permite conocer la prueba
antes de confirmar el inicio. Cerrar el navegador después de empezar deja
el reloj en marcha. El proyecto también incluye la envoltura Android con
Capacitor. Los recorridos web y la entrega de una versión de Android se
validan por separado.

## Capabilities and Constraints

Sin cuenta se puede buscar, ordenar y filtrar vacantes, leer su ficha, abrir
el perfil público de la empresa y consultar la política de privacidad.
Postular, editar el perfil, atender las etapas, gestionar avisos y controlar
los datos requieren sesión.

**La evaluación** son entre 50 y 85 preguntas según el nivel del puesto, en orden fijo, con
**ocho formatos de respuesta** distintos: elegir una opción, escribir, marcar la que más y la
que menos se parece, calificar cada opción del 1 al 5, ordenar cinco pasos, marcar varias, y
rellenar los campos de un caso. Se responde en varias sesiones y se puede volver atrás a
corregir.

La etapa técnica puede usar una plantilla, la prueba propia de la empresa
o un cuestionario técnico. La duración, las preguntas y los entregables
dependen del instrumento. La interfaz avisa antes de enviar una postulación
con un requisito indispensable incumplido.

Al terminar, `CONTRATADO` muestra la bienvenida y `NO_CONTINUA` ofrece hasta
tres vacantes recientes que no coinciden con las postulaciones conocidas.
La persona decide si quiere abrirlas. `CERRADA` conserva su explicación propia.

**Lo que nunca puede llegar a la pantalla del candidato:** el grupo de prioridad —clasificación
interna del equipo, aunque viaje en la respuesta de sus postulaciones—, las claves y puntajes de
las preguntas, y la matriz de información crítica de la simulación, que es justamente lo que se
espera que el candidato descubra o pregunte por su cuenta.

**Las tres son del portal, y en el panel del equipo se ven las tres.** Son dos sesiones con dos
tokens distintos, y lo que la regla prohíbe es que el dato cruce de una a la otra, no que exista.
Quien edita el banco necesita leer la clave que escribió; quien conduce una simulación necesita
la matriz para conducirla; y quien decide a quién llama necesita el grupo de prioridad, porque
que alguien llegue a un 95 arrastrando un riesgo crítico es justo lo que hay que ver antes de
descolgar el teléfono, y el número solo no lo dice.

Lo que no se toca es la otra cara: a quien postula no se le enseña ninguna de las tres. No se le
dice «incompatible», ni con esa palabra ni con otra más suave; no ve por qué puntuó lo que
puntuó; y no ve la matriz, que es justamente lo que se espera que descubra o pregunte.

**Reglas técnicas que ya costaron un fallo real y que el código nuevo hereda:**

- Una sola fuente traduce los dieciocho estados a lo que ve el candidato.
- La hora la manda el servidor; el cronómetro descuenta el desfase entre relojes.
- Lo escrito no sale de la cola hasta que el servidor lo confirma, y no se deja entregar
  mientras quede algo sin guardar.
- Ningún indicador de «guardado» puede ser texto fijo: sale de comparar con el servidor. Una
  pregunta en blanco está **sin responder**, que no es lo mismo.
- Una respuesta de texto no puede pasar de 20 000 caracteres: el backend la rechaza.

**Hechos que todavía no están decididos o resueltos, y que no hay que inventar:**

- **Decisión ámbar** y **Validación** están maquetadas completas, pero el backend **no tiene
  ninguna ruta** para ellas: ni para leer qué evidencia se pide, ni para enviarla, ni para
  consultar días, responsable o métricas.
- El registro recoge la aceptación de la política de privacidad. El contacto
  para futuras vacantes es opcional. Cada envío registra aparte el permiso
  para la empresa que publica el puesto. El seguimiento de la revisión de
  estos textos está en [Pendientes](docs/PENDIENTES.md).

## Brand Commitments

- **El nombre es EX.** Su logotipo es, desde el 28/09/2026, una «E» maciza y una «X» de trazos
  huecos cruzada por una hormiga de perfil; sustituyó a la palabra «EX» con la hormiga vista
  desde arriba posada sobre la X. Es el PNG que entregó el usuario y se usa tal cual, sin
  vectorizar ni redibujar. El logo es negro en la cabecera y cambia a azul Despegue
  `#05187F` solo al pasar el cursor. Va en blanco en el pie oscuro y en gris como marca
  de agua. La pestaña lleva la hormiga blanca sobre azul y el icono de Android mantiene
  el logotipo completo.
- **Solo tema claro**, por petición del cliente.
- **Despegue** combina el azul `#05187F`, Onest, fondos claros y un pie negro.
  La hormiga del logo aparece en ilustraciones SVG adaptadas a cada tarea.
  Solo vuela en Inicio. La animación admite pausa y movimiento reducido.
- El acceso de empresa comparte Despegue. El panel privado mantiene Northstar.
  Los detalles de uso viven en [DESIGN.md](DESIGN.md).
- El contenido visible se escribe en español.

## Evidence on Hand

- [Pantallas y contrato de datos](docs/02-QUE-VE-EL-CANDIDATO.md).
- [Cobertura del rediseño](docs/03-ESTADO-DEL-REDISENO.md) y [casos de QA](docs/QA-DESPEGUE.md).
- El maquetado de 17 pantallas queda como antecedente. El ejemplo de Inicio
  es ilustrativo. Las métricas del catálogo proceden de la API. Evita presentar
  ejemplos, testimonios o cifras de contratación como resultados sin verificar.

## Product Principles

1. **El estado dice de quién se espera algo, y la pantalla tiene que decirlo primero.** Antes
   que cualquier otra cosa, quien entra debe saber si le toca a él o no. Se distinguen las tareas,
   los periodos de espera y los resultados finales.

2. **Nada se da por guardado hasta que el servidor lo confirma.** Vale para la respuesta de una
   pregunta y para cualquier indicador que diga que algo está a salvo. Se perdieron respuestas
   por no cumplir esto.

3. **Lenguaje común, recorrido propio.** Muestra los nombres y el orden de
   las etapas de la vacante con instrucciones que se entiendan en cualquier puesto.

4. **Explicar lo disponible.** Si falta una tarea o una integración, presenta el
   siguiente paso real. «Mis procesos» debe bastar para conocer el estado aunque
   la persona tenga desactivados los avisos o no consulte el correo.

5. **Lo interno se queda dentro, y «dentro» se mide desde la sesión del candidato.** El grupo de
   prioridad, las claves de las preguntas y la matriz de la simulación no llegan al portal. No
   es un filtro al pintar: es que no deben viajar en esa respuesta. En el panel del equipo las
   tres se ven, porque ahí quien mira es su dueño —edita el banco, conduce la simulación,
   decide a quién llama—. Son dos sesiones con dos tokens distintos, y lo que no puede pasar es
   que el dato cruce de una a la otra.

## Accessibility & Inclusion

No hay una norma exigida por contrato, pero **nadie debe quedarse fuera por la interfaz**: es
un portal de empleo, y una barrera aquí impide postular a un trabajo, que es distinto de una
web incómoda.

Se trabaja con teclado, contraste y lector de pantalla como cosa normal, no como una fase
posterior. Dos sitios lo exigen de forma concreta: **ordenar los cinco pasos** de una pregunta
tiene que poder hacerse sin ratón, y **el cronómetro de la prueba** no puede ser la única
señal de que queda poco tiempo.

El plan de QA incluye teclado, foco, ventanas pequeñas y movimiento reducido.
Estas comprobaciones no constituyen una auditoría formal de accesibilidad.
