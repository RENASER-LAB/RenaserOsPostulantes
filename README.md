# EX · el portal del candidato y el panel del equipo

**Despegue** reúne la búsqueda de trabajo y el seguimiento de cada postulación.
La persona puede consultar una vacante y conocer el propósito de la empresa antes
de crear una cuenta. El orden de las etapas depende de la vacante.

- En `/`, el postulante busca por texto y ciudad. En `/procesos` revisa su próxima
  tarea, el historial y el resultado de cada postulación.
- El equipo gestiona vacantes y postulantes desde `/admin`, con su propia sesión.
  Ingreso y recuperación usan Despegue. El panel privado conserva Northstar.

Para orientarte, empieza por el [mapa del portal](docs/03-ESTADO-DEL-REDISENO.md),
el [sistema de diseño](DESIGN.md) y el [índice de documentación](docs/README.md).

## Levantarlo

El CI usa Node 22. Instala las versiones del archivo de bloqueo y arranca Vite
contra el backend local de pruebas.

```bash
npm ci
API_URL=http://localhost:8081 npm run dev
```

La dirección habitual del portal es `http://localhost:5174`. Comprueba el puerto
que imprime Vite si hay otras instancias. La API se resuelve por `/api`.
Antes de registrar o postular, revisa `API_URL` y `VITE_ORIGEN_API`.
Una interfaz local puede escribir en producción si apunta al servidor desplegado.
La [guía local](docs/TRABAJAR-EN-LOCAL.md) describe la preparación de datos y los clones de QA.

## Cómo está organizado

```
src/
  api/        la puerta al backend, y los tipos de sus DTOs
  app/        arranque, rutas, sesión y el armazón (cabecera y pie)
  dominio/    los 18 estados de una postulación, y el reloj del servidor
  ui/         piezas compartidas: modal, avisos, campos, cronómetro
  paginas/    el portal, una carpeta por pantalla
  panel/      el panel del equipo, con su propia sesión y su propia puerta
  estilos/    base, tema del postulante, utilidades y módulos compartidos
  rutas.ts    todas las direcciones, en un sitio
```

### Las cuatro piezas que sostienen el resto

**`dominio/estados.ts`** — el corazón. El backend manda un estado con nombre
(`PRUEBA_TURNO_CANDIDATO`, `PERFIL_CALIFICANDO`…) y este archivo traduce cada uno a lo que
ve el candidato: en qué etapa está, qué título, qué ayuda y qué botón. Ninguna pantalla
sabe qué estados existen: se lo pregunta a la tabla. Si el backend añade uno, se toca
este archivo y nada más.

**`dominio/reloj.ts`** — la hora la manda el servidor. El cronómetro de la prueba no
cuenta hacia atrás desde un número: recalcula cuánto falta hasta la hora de vencimiento
que dio el backend, descontando el desfase entre los dos relojes. Cambiar la hora del
equipo no lo mueve.

**`api/puerta.ts`** — una puerta, dos llaves. Es una fábrica: el portal crea la suya
contra `/api/v1/portal` con el token del candidato, y el panel la suya contra
`/api/v1/panel` con el del equipo. Cada una con su sesión, porque **un 401 del panel no
puede cerrarle la sesión a quien está respondiendo una evaluación en otra pestaña**.

**`estilos/mundo.css` y `estilos/postulante.css`** definen la base compartida
y el tema de las pantallas que monta `Armazon`. Los módulos CSS de cada página
componen los controles y la distribución de `piezas.module.css` y `pagina.module.css`.

## Diseño y pruebas

El [sistema visual](DESIGN.md) y el [catálogo de ejemplos](.impeccable/design.json)
documentan el azul `#05187F`, Onest, el buscador, las escenas SVG, el pie oscuro,
las tareas y los estados de espera. El [mapa del código](docs/MAPA-DEL-CODIGO.md)
ubica las piezas. El [maquetado original](maquetado/LEEME.md) se conserva como antecedente.

```bash
npm run typecheck
npm run typecheck:e2e
npm test
npm run build
```

[GitHub Actions](.github/workflows/ci.yml) instala las dependencias, verifica tipos
de la aplicación, ejecuta Vitest y compila con Vite. La comprobación de tipos de
Playwright y sus recorridos se ejecutan aparte. Para repetirlos consulta el
[plan de QA](docs/QA-DESPEGUE.md) y [prepara un entorno aislado](docs/TRABAJAR-EN-LOCAL.md).
Los recorridos que registran cuentas y vacantes escriben en la base de prueba.

## Publicación

[vercel.json](vercel.json) redirige el dominio anterior a `ex.renaser.pe` y
envía las solicitudes de `/api` al backend de AWS. El resto de las rutas del
portal se resuelven en React Router. Un enlace directo como `/procesos` debe
funcionar al recargar.

Los PR comprueban la versión propuesta. Al integrar en `main` se activan las
publicaciones correspondientes. Las restricciones de Validación, el envío de
evidencias y otras funciones pendientes figuran en [PENDIENTES.md](docs/PENDIENTES.md).
