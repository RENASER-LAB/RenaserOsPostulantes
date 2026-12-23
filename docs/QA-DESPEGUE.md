# QA de Despegue

Revisión local del 22 de diciembre de 2026. Consulta las
[pantallas cubiertas](03-ESTADO-DEL-REDISENO.md), el [sistema visual](../DESIGN.md)
y los [requisitos del entorno aislado](TRABAJAR-EN-LOCAL.md#e2e-con-un-clon-aislado).

Usar una cuenta de prueba. El simulador local conserva los cambios en memoria.
En el navegador integrado, empezar en escritorio y repetir los casos de lectura y
navegación en 320, 390 y 820 px. Verificar que la barra superior deja visible el
control enfocado y que se puede llegar a las acciones con Tab.

## Comprobación visual de Enfoque

1. Abre directamente `/`, `/vacantes` y `/procesos`. Recarga cada página. La cabecera,
   el azul de selección y los radios se mantienen sin elegir una variante.
2. En Inicio, enfoca el puesto y después la ciudad. La escena se detiene hasta que
   sales del buscador. Pulsa «Pausar animación», vuelve a enfocar y sal del campo.
   El vuelo debe seguir detenido hasta pulsar «Reanudar animación».
3. Repite con movimiento reducido. La ilustración aparece quieta, los resultados
   se pueden leer de inmediato y cada tarjeta tiene una sola parada de teclado.
4. Revisa la búsqueda a ambos lados de 700 px. En una ficha de 320 px, comprueba
   que se lean el puesto y la empresa y que la acción inferior quede al alcance.
5. Abre un diálogo de edición y la campana. Comprueba el foco y las esquinas de
   las hojas móviles. Al entrar al panel privado, comprueba que conserva Northstar.

## Casos reproducibles

| Vista | Acción | Resultado esperado |
| --- | --- | --- |
| Inicio y vacantes | Buscar un puesto, filtrar, abrir el detalle y volver | Se mantienen los filtros y la ubicación en el listado. |
| Empresa | Abrir desde el puesto y pulsar «Ver vacantes» | Se ve la identidad de la empresa, su propósito cuando existe y los puestos de esa empresa. |
| Cuenta y perfil | Editar el titular y una habilidad, guardar y recargar | Se conservan el cambio y los demás campos. |
| Edición | Abrir un empleo en móvil y cancelar | El formulario entra en pantalla y el foco vuelve al botón del empleo. |
| Registro y acceso | Enviar en blanco y recorrer los errores | El primer campo incorrecto recibe el foco y se explica qué falta. |
| Recuperación | Abrir un enlace incompleto o caducado | Se puede pedir otro enlace. La sesión actual permanece intacta. |
| Postulación | Alternar el CV guardado y otro archivo, volver al del perfil y enviar con requisitos pendientes | El CV original sigue disponible y los campos incompletos bloquean el envío. |
| Procesos | Abrir una postulación con dos etapas y otra con un orden diferente | Cada recorrido muestra las etapas de su propia vacante. |
| Evaluación | Empezar desde abajo de la introducción, avanzar, abrir el mapa y cerrar con Escape | Se ve el primer enunciado y el foco acompaña la navegación. |
| Prueba del puesto | Revisar la ficha, abrir la confirmación y cancelar | El tiempo sigue sin correr. Con una entrega incompleta se indican los elementos pendientes. |
| Cuestionario técnico | Escribir, avanzar de inmediato, volver y borrar | Se conserva lo escrito y la barra cuenta solo respuestas confirmadas. |
| Simulación | Elegir fecha sin confirmar y revisar una reserva remota | La selección por sí sola no reserva. El número de etapa y las instrucciones se ajustan a la sesión. |
| Validación y decisión | Revisar el periodo y las indicaciones de evidencia adicional | Las fechas disponibles y el motivo del contacto permanecen legibles. |
| Privacidad | Revisar los textos publicados, abrir una confirmación y cancelar | El documento se lee por secciones y cancelar conserva la cuenta y los procesos. |
| Avisos | Abrir la campana y los ajustes, luego cerrar con Escape | Los paneles caben en la ventana y se conserva la navegación por teclado. |
| Enlaces | Pulsar «Volver arriba» con filtros o edición activa, probar un fragmento mal codificado | Se mantiene la consulta y la página sigue disponible. |
| Acceso de empresas | Entrar al panel y abrir la recuperación | El diseño coincide con Despegue. Los enlaces de recuperación permanecen en `/admin`. |
| Postulación y privacidad | Revisar la empresa del encabezado y el botón de envío | El nombre abre la política de esa vacante y el botón identifica al destinatario. El aviso de cierre se muestra al responder «No». |

## Comprobación automatizada

- `npm run test -- --maxWorkers=3 --minWorkers=1` ejecuta Vitest con los casos de todo el repositorio.
- `npm run typecheck:e2e` revisa los tipos de los escenarios de extremo a extremo.
- `npm run build` verifica TypeScript y genera la compilación de producción.

Las pruebas de integración con correos, WhatsApp, cargas, descargas y persistencia
entre reinicios requieren un entorno conectado a esos servicios. Los datos de muestra
de la demo local solo sirven para revisar la interfaz.

### Pruebas de navegador

Una vez configurado el clon, el backend y el frontend de prueba, ejecutar
desde el repositorio del portal. Se necesita una compilación de QA con la
entrada de desarrollo para los casos del panel. La compilación destinada a
producción mantiene desactivada esa opción.

```bash
# Contratación, campana y navegación en móvil
npm run test:e2e -- 44-gestion-de-personas.spec 73-notificaciones-del-candidato-qa.spec 74-notificaciones-del-candidato-qa-movil.spec
# Conjunto completo de escritorio y móvil
npm run test:e2e
```

Las pruebas de la campana requieren el backend con `CONTRATACION_CONFIRMADA`.
Verificar que la hoja de avisos siga anclada al borde inferior al pulsar «Siguiente»
inmediatamente después de abrir «Mis procesos». Repetir con movimiento reducido.
GitHub Actions del frontend cubre TypeScript, Vitest y Vite. Los recorridos
de navegador y la verificación de tipos de los escenarios se ejecutan aparte.

## Revisión anterior con el simulador

Se verificaron los 140 archivos de Vitest en dos tandas, con 2.653 pruebas únicas
aprobadas. La verificación de tipos de los escenarios de extremo a extremo y la
compilación de producción finalizaron correctamente. Vite advierte que el paquete
JavaScript principal supera los 500 kB.

En el navegador integrado se revisaron las vistas del portal con datos ficticios
en escritorio, tableta y móvil. Se repitieron la edición y cancelación del perfil,
la validación de registro y postulación, el inicio de evaluación, el guardado del
cuestionario al cambiar de pregunta y la cancelación de los diálogos de privacidad.
Se comprobó que una búsqueda conserva el filtro al volver arriba.

Las pruebas de regresión cubren los accesos de empresa y postulante, la etapa
configurable de simulación, el foco de la primera pregunta, el recuento de respuestas
y el reinicio de errores y borradores de privacidad.

## Recorrido del postulante con el backend local

Se revisaron en código las 21 rutas del postulante y sus diálogos, incluidos los
que se montan fuera del contenedor principal. La revisión excluye administración.
El recorrido en navegador cubrió una vacante de dos etapas, perfil y decisión.
Las demás combinaciones de etapas quedan fuera de este video.

| Antes | Ahora | Por qué |
| --- | --- | --- |
| Los avisos flotantes conservaban el estilo anterior. | Usan el azul del portal, foco visible y movimiento reducido según la preferencia del dispositivo. | El aviso de entrega se reconoce como parte del portal. |
| El diálogo a pantalla completa heredaba el desplazamiento de escritorio. | En móvil se abre en su posición final y los botones se apilan hasta 385 px. | Se evita el salto al abrir y las acciones caben en pantallas estrechas. |
| El mapa de preguntas tenía poco espacio para el cierre en móvil. | La cabecera reserva espacio para un botón de cierre más amplio. | Es más fácil volver a la pregunta sin tocar otra acción. |
| El aviso de cambio de prueba y las etiquetas de la empresa usaban mayúsculas de énfasis. | Ambos siguen la tipografía y jerarquía del portal. | Es más fácil distinguir el título, los datos y las instrucciones. |

### Comprobación de extremo a extremo

1. Buscar por puesto y ciudad, aplicar el filtro de modalidad y abrir la vacante.
2. Registrarse con datos ficticios, adjuntar un PDF y completar la postulación.
3. Verificar la confirmación, abrir la guía de avisos y continuar la evaluación.
4. Guardar dos respuestas, recargar y comprobar que ambas permanecen. Abrir el mapa de preguntas y la confirmación de entrega también a 320 px de ancho.
5. Entregar la evaluación y comprobar que la misma postulación pasa a «En espera».
6. Simular la revisión y la decisión favorable en el backend de prueba. Recargar «Mis procesos», abrir «Finalizadas» y revisar el detalle personalizado.

El video original llegó a la contratación en una base aislada. En aquella
grabación, la campana conservaba solo el aviso de evaluación. Se corrigió la
notificación después de grabar y se volvió a probar con nuevas postulaciones.
No se enviaron mensajes externos ni se evaluaron respuestas con IA.

## Regresión de la contratación y los textos del portal

| Caso | Comprobación |
| --- | --- |
| Contratación | Con la campana activada y el aviso anterior leído, confirmar la contratación. El primer aviso es «¡Te contrataron!» junto al puesto y el contador indica uno sin leer. |
| Lectura | Cerrar y abrir la campana conserva el aviso. Al pulsarlo se abre la postulación de la persona contratada. Tras recargar, el aviso sigue en el historial y el contador ya no lo incluye. |
| Preferencias | Respetar los movimientos sin aviso y la preferencia de notificaciones en el portal. Una decisión revertida no debe generar avisos. |
| Inicio | El buscador dice «Puesto o empresa» y «Mis procesos» se distingue en negrita en la explicación de seguimiento. |
| Ingreso | «¿Olvidaste tu contraseña?» abre la recuperación y conserva la vacante al ir y volver. |
| Registro | Solo «política de privacidad» abre el texto que se acepta en otra pestaña. Los datos escritos y las dos casillas se conservan. Marcar la obligatoria deja sin cambios el permiso opcional. |
| Privacidad | Se mantienen los tres controles y sus confirmaciones. Se quitaron los dos rótulos de retiro y borrado y el párrafo sobre el registro de auditoría. |

## Resultado consolidado de la revisión local

En esta pasada, Vitest aprobó 2.684 pruebas en 144 archivos. La comprobación de
tipos y la compilación de producción pasaron. Vite mantiene el aviso de tamaño
del paquete JavaScript principal (1,77 MB, 540 kB con gzip).

Se ejecutó Playwright en Chromium con bases aisladas y se repitieron los grupos
afectados por las correcciones. De 798 casos únicos de escritorio y móvil, 790
pasaron y 8 quedaron fuera por depender de IA real o preparar sus datos. El
recuento toma el último resultado de cada caso. En móvil también se verificaron
el botón fijo para postular, el acceso a los enlaces del pie, el área de 44 px
de los ajustes y la posición de la hoja al avanzar en la guía de avisos.

En el backend pasaron 3.657 pruebas unitarias y 500 de integración. Se omitieron
cinco que usan IA real y una de correo real. Una unitaria ya estaba desactivada
porque el cambio inesperado puede quedar fuera del tiempo disponible en pruebas
técnicas cortas.
