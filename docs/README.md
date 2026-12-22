# Los documentos del portal

El portal del postulante y los accesos del equipo usan **Despegue**.
El panel privado conserva **Northstar**. Las guías temáticas describen el
comportamiento vigente. Las bitácoras y los estudios previos conservan sus fechas.

## Para orientarse

| Si vas a… | Lee |
|---|---|
| Ver las 21 rutas del postulante, los accesos de empresa y los límites del rediseño | [03-ESTADO-DEL-REDISENO.md](03-ESTADO-DEL-REDISENO.md) |
| Revisar el aspecto de los componentes y sus estados | [DESIGN.md](../DESIGN.md) y [catálogo visual](../.impeccable/design.json) |
| Comprobar el flujo desde la búsqueda hasta la contratación y la lectura del aviso | [QA-DESPEGUE.md](QA-DESPEGUE.md) |
| Consultar el objetivo del portal, los usuarios y las restricciones | [PRODUCT.md](../PRODUCT.md) |
| Entender qué ve y qué hace quien postula, pantalla por pantalla | [02-QUE-VE-EL-CANDIDATO.md](02-QUE-VE-EL-CANDIDATO.md) |
| Seguir el proceso entero, los dos lados, con lo que desbloquea cada paso | [06-FLUJO-COMPLETO.md](06-FLUJO-COMPLETO.md) |
| Trabajar en el panel, configurar vacantes, revisar informes, contratar y administrar empresas | [PANEL.md](PANEL.md) |
| Escribir código: los comportamientos que no se reescriben, las trampas que ya costaron un fallo, cómo se nombra aquí | [REGLAS-DEL-CODIGO.md](REGLAS-DEL-CODIGO.md) |
| Levantarlo, apuntarlo a un backend, saber a qué base escribes y correr los e2e sobre el snapshot de QA | [TRABAJAR-EN-LOCAL.md](TRABAJAR-EN-LOCAL.md) |
| Saber dónde está cada carpeta de `src/`, cómo se usa `impeccable` y qué dependencias hay | [MAPA-DEL-CODIGO.md](MAPA-DEL-CODIGO.md) |
| Revisar limitaciones e incidencias conocidas | [PENDIENTES.md](PENDIENTES.md) |
| Saber por qué algo quedó así, o qué se probó al construirlo | [BITACORA-2026-11.md](BITACORA-2026-11.md), [BITACORA-2026-10.md](BITACORA-2026-10.md), [BITACORA-2026-09.md](BITACORA-2026-09.md), [BITACORA-2026-08.md](BITACORA-2026-08.md) |

## Fotos de una fecha

Se conservan tal cual: valen por **cómo se midió** o por **qué había antes**, no como estado
de hoy.

| Documento | Qué es |
|---|---|
| [04-BRIEF-MIS-PROCESOS.md](04-BRIEF-MIS-PROCESOS.md) | 24/08 · el brief de la pantalla piloto que fijó el mundo visual |
| [05-AUDITORIA.md](05-AUDITORIA.md) | 24/08 · `impeccable audit` sobre el portal; el método de medición se repite |
| [07-BRIEF-MI-PERFIL.md](07-BRIEF-MI-PERFIL.md) | 05/09 · el inventario de «Mi perfil» ANTES del rediseño, con las seis decisiones |
| [superpowers/specs/](superpowers/specs/) | 28/08 · la versión móvil para Play Store |
| [SUITE-E2E-CLASIFICACION-2026-09-25.md](SUITE-E2E-CLASIFICACION-2026-09-25.md) | 25/09 · las 329 pruebas e2e clasificadas una a una (Recorrido, Baja a unitario, Sobra), qué se borró y por qué, cuántas quedan y cuánto tarda la suite (con las 44 que trajo #58), los `serial` que quedan, las que dependían del sembrador y los tiempos medidos de cada vía, las de IA real y cómo correrlas, los recorridos sin cobertura y la lista de las corridas enteras que cita como evidencia |

## Dónde busca cada tema en las bitácoras

Las secciones llevan título y fecha; busca por el título.

| Tema | Bitácora | Secciones |
|---|---|---|
| Cada vacante con sus etapas: lo que llegó y lo que la QA dejó a la vista | [11](BITACORA-2026-11.md) | 25–28/11 |
| El perfil de la empresa: el módulo del panel, el bloque «Sobre…», el video y el perfil público, y sus dos trampas (Vimeo en negro y la vista previa); la misión y la visión, el brochure en PDF, las pestañas del módulo y por qué la descarga va a la dirección pública | [11](BITACORA-2026-11.md) | 16/11 y 18/11 |
| El estilo Northstar: cómo se midió la referencia, el sombreador del fondo, la ventana, las dieciocho pantallas y cómo el panel entró después (14/11) | [11](BITACORA-2026-11.md) | 13/11 y 14/11 |
| `/vacantes`: la tarjeta «Expresiva», la columna de filtros, el ancho propio y el pulido del movimiento | [10](BITACORA-2026-10.md) | 06/10 y 05/10 |
| «Mi perfil», la cronología, el medidor, la foto, la portada y los logros clave | [10](BITACORA-2026-10.md) · [09](BITACORA-2026-09.md) | 09/10 · 06/09 y 05/09 |
| La ficha del candidato: qué marcó la IA, y lo que entregó en la prueba | [09](BITACORA-2026-09.md) | 04/09, 02/09 |
| El ranking: ordenar, filtrar, descargar el Excel, los cortes, qué dice una nota que falta | [09](BITACORA-2026-09.md) · [08](BITACORA-2026-08.md) | 26/09, 18/09 y 01/09 · 28/08 y 27/08 |
| Las pruebas del puesto: componer, versionar, calificar y ponderar en lote | [08](BITACORA-2026-08.md) | 31/08, 30/08, 28/08 |
| El banco de preguntas: su ciclo de vida y de dónde salen los minutos | [08](BITACORA-2026-08.md) | 28/08 noche, 27/08 noche |
| Las sesiones de simulación, sus inscritos y los permisos por rol | [08](BITACORA-2026-08.md) | 27/08 |
| Multiempresa y la entrada de las empresas | [08](BITACORA-2026-08.md) | 27/08 tarde, 26/08 |
| Los e2e de Playwright y los guiones de captura | [09](BITACORA-2026-09.md) | 25–26/09 (el recorte de la suite) y 01/09 |
| Cómo quedó la suite e2e tras el recorte, y cómo se corre cada parte | [SUITE-E2E-CLASIFICACION-2026-09-25.md](SUITE-E2E-CLASIFICACION-2026-09-25.md) | — |
| Corregir una vacante con el lápiz, y el sueldo sin correo | [09](BITACORA-2026-09.md) | 19-20/09 |
| Las reseñas de empresas: perfil, ficha, columna y moderación | [09](BITACORA-2026-09.md) | 28/09 |
| La gestión de personas: el menú lateral, los colaboradores y contratar | [09](BITACORA-2026-09.md) | 29/09 |
| El celular en la cuenta y las novedades por WhatsApp: la tarjeta de la espera, «Mi cuenta» y el verde de WhatsApp | [10](BITACORA-2026-10.md) | 12-13/10 |
