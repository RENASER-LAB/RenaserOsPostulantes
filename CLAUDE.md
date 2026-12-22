# Portal del candidato · contexto de trabajo

**Este archivo no guarda estado ni reglas del código: todo eso vive en `docs/` y se lee ahí.**
Empezar por [docs/README.md](docs/README.md). Lo que cambie al terminar una funcionalidad se
escribe en el documento que le toque, no aquí.

Dos caras en un mismo sitio: **el portal**, en `/`, para quien postula; y **el panel**, en
`/admin`, para el equipo de Talento — provisional aquí mientras se termina lo que permitirá a
otras empresas crear sus vacantes, y construido a sabiendas.

---

## Respuestas

Responde en el chat de manera extremadamente concisa, corta y directa. Si para implementar algo hace falta que
yo haga algo —ejecutar un script, tocar una configuración— dámelo en una sección **«Flujo de
Implementación»** con los pasos en orden. Si tengo que decidir algo, ponlo en una sección
**«Decisiones»** aparte, para que no se confunda con el texto normal.

## Cómo preguntar

No uses el vocabulario de los documentos del cliente al preguntar: sus términos son ambiguos
(«corte», «gate», «avanzar»). Interpreta el significado con el contexto y pregunta con
palabras propias y concretas, describiendo la situación real.

## Git

**No crees commits.** Los hago yo, y también los PR. Quiero poder ver los cambios antes.
Solo commitea si te lo pido explícitamente.

---

## Antes de tocar nada

Los avisos que no se ponen detrás de un enlace, porque llegan tarde:

**Despegue** cubre las 21 rutas del postulante y los accesos `/admin/entrar`,
`/admin/clave` y `/admin/restablecer`. El panel privado mantiene Northstar.
Consulta el [inventario](docs/03-ESTADO-DEL-REDISENO.md) y [DESIGN.md](DESIGN.md).

El portal usa Onest, `#05187F`, superficies claras y pie oscuro. El marcador
`data-despegue` de [Armazon](src/app/Armazon.tsx) activa
[postulante.css](src/estilos/postulante.css). Los selectores
`body:has([data-despegue])` llegan a diálogos y avisos fuera del árbol del portal.
Comprueba el panel al tocar estilos compartidos. El armazón privado hereda la
base de [mundo.css](src/estilos/mundo.css) y conserva sus reglas de especificidad.

La cabecera del portal mide 69 px y la marca de 34 px va a la izquierda.
El negro cambia a azul solo con el puntero sobre el dibujo. Si se modifica
una barra fija, comprueba que el foco, los errores y las hojas móviles queden
visibles. El [plan de QA](docs/QA-DESPEGUE.md) detalla las comprobaciones.

⚠️ **Si un cambio en `piezas.module.css` no se ve en una pantalla, reinicia Vite**: las clases
que otra hoja trae con `composes` se quedan en caché con la versión vieja.

Las pantallas componen acciones de [piezas.module.css](src/estilos/piezas.module.css)
y bloques de [pagina.module.css](src/estilos/pagina.module.css). La búsqueda,
de hasta 1320 px, combina módulos CSS y piezas [shadcn](src/ui/shadcn/)
con utilidades de [Tailwind](src/estilos/tailwind.css) sin preflight.
Las ilustraciones parten de `Horizonte` y `Escenas`. El vuelo se reserva a Inicio.
Al modificar el diseño, actualiza también el [catálogo](.impeccable/design.json).

⚠️ **`composes` solo admite una clase simple** —ni `.a.b`, ni listas—: PostCSS devuelve un 500
y la aplicación entera deja de montar. Y **un `composes` entre archivos no gana por escribirlo
después**: si necesitas una variante, se declara con nombre en la hoja compartida. Si migras
una pantalla, **actualiza DESIGN.md en la misma tanda**.

⚠️ **A qué base escribes depende de a dónde apunte `API_URL` en `.env.local`.** Con
`https://34-196-100-108.nip.io` el portal habla con el Spring de AWS y **registrarse o postular
escribe junto a candidatos reales, aunque el portal corra en tu máquina**. Con
`http://localhost:8081` no toca nada de producción.

⚠️ **El backend local escucha en 8081, no en 8080.** En el 8080 vive `postgresql-adminer-1`,
que responde 200 y hace creer que el backend está arriba cuando no lo está.

El detalle, en [docs/TRABAJAR-EN-LOCAL.md](docs/TRABAJAR-EN-LOCAL.md).

---

## Dónde está cada cosa

| Si vas a… | Lee |
|---|---|
| Orientarte en los documentos | [docs/README.md](docs/README.md) |
| Levantarlo, elegir backend, saber a qué base escribes, mirar pantallas sin tocar la base, correr los e2e (sobre el snapshot de QA, no sobre una base vacía) | [TRABAJAR-EN-LOCAL](docs/TRABAJAR-EN-LOCAL.md), [README.md](README.md) |
| Tocar código: los 18 estados, la hora del servidor, la única puerta al backend, `grupoPrioridad`, las trampas que costaron un fallo, la marca de obligatorio de los formularios, cómo se nombra aquí | [REGLAS-DEL-CODIGO](docs/REGLAS-DEL-CODIGO.md) |
| Tocar diseño: el mundo visual, sus reglas nombradas, la tipografía, el logotipo, la excepción de WhatsApp | [DESIGN.md](DESIGN.md); los tokens con su porqué en [`src/estilos/mundo.css`](src/estilos/mundo.css). **DESIGN.md y `.impeccable/design.json` se regeneran juntos**, con `/impeccable document` |
| Saber dónde está cada carpeta de `src/`, qué lee `impeccable` y qué dependencias hay (y cuáles sobran) | [MAPA-DEL-CODIGO](docs/MAPA-DEL-CODIGO.md) |
| Entender qué ve y qué hace quien postula, pantalla por pantalla | [02-QUE-VE-EL-CANDIDATO](docs/02-QUE-VE-EL-CANDIDATO.md) |
| Seguir el proceso entero, los dos lados, con lo que desbloquea cada paso | [06-FLUJO-COMPLETO](docs/06-FLUJO-COMPLETO.md) |
| Tocar el panel: entrar y recuperar la contraseña, el menú lateral, el ranking por etapas, qué exige publicar una vacante, corregirla en su modal, archivarla y dónde queda, eliminarla por borrado lógico, el plazo de su prueba, los huecos del backend | [PANEL](docs/PANEL.md) |
| Saber qué falta, qué está a medias y qué promesa hoy no se cumple | [PENDIENTES](docs/PENDIENTES.md), [03-ESTADO-DEL-REDISENO](docs/03-ESTADO-DEL-REDISENO.md) |
| Saber por qué algo quedó así, qué se probó al construirlo o qué se hizo un día concreto | [BITACORA-2026-11](docs/BITACORA-2026-11.md), [BITACORA-2026-10](docs/BITACORA-2026-10.md), [BITACORA-2026-09](docs/BITACORA-2026-09.md), [BITACORA-2026-08](docs/BITACORA-2026-08.md) |
| Las 17 pantallas del maquetado, que es lo que se lee para construir | [maquetado/LEEME.md](maquetado/LEEME.md) |
| El backend: sus endpoints, sus reglas y sus documentos | `~/Documentos/RENASER-RECLUTAMIENTO` — su `CLAUDE.MD` y su `docs/` |

`PRODUCT.md` en la raíz es de la herramienta de mockups, no de este trabajo.

---

## Mantener este archivo al día

Es lo primero que lee una sesión nueva. **Si miente, la sesión trabaja sobre una idea falsa
del proyecto** — ya pasó: decía que el tema oscuro era el de la marca cuando el código ya
forzaba el claro.

- **Es un mapa, no un historial.** Aquí solo van las reglas de trabajo y los enlaces. Lo que
  se hizo un día concreto va a la bitácora del mes; cómo funciona algo hoy, a su documento.
- **Borrar lo que dejó de ser cierto**, no acumular. Este archivo se lee entero cada sesión:
  cuanto más largo, menos se sostiene.
- **Verificar antes de escribir.** Lo que dice el código, no lo que se recuerda.
- Si añades un documento a `docs/`, añade su fila en [docs/README.md](docs/README.md).
