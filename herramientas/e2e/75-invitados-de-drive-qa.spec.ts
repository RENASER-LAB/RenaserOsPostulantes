/**
 * QA de «WhatsApp a los invitados que no postularon» (specs/Ready/whatsapp-a-invitados-que-no-postularon.md,
 * V97), contra el backend del preview.
 *
 * La feature no tiene pantallas: lo que se prueba aquí es lo que el preview sí puede enseñar.
 *
 *   - La puerta de Drive (`/integraciones/drive/invitaciones`) la guarda su propia cadena: sin
 *     firma, con firma mala o con la del bot, 401 con el texto «el script de Drive» y nada escrito
 *     (AC-12, AC-13). El preview arranca sin `INVITACIONES_SECRETO_DESDE_DRIVE`, así que aquí
 *     ninguna firma la abre; el cruce con un secreto de Drive configurado lo cubre
 *     `FlujoInvitacionesDesdeDriveIT` del backend.
 *   - La ruta del resultado del CRM (`/integraciones/whatsapp/recordatorios/resultado`) solo abre
 *     con la firma del bot; 204 también con un `recordatorioId` desconocido; solo guarda (AC-12, AC-13).
 *   - Al postular desde el portal se tachan las invitaciones de esa vacante por correo y por
 *     celular, en cualquier estado; las de otra vacante y las que solo coinciden en el nombre, no;
 *     y la postulación sigue igual con el bot caído (AC-3, AC-4, AC-14). Las invitaciones se
 *     siembran por SQL porque la puerta de Drive está cerrada en el preview.
 *
 * Todo lo sembrado lleva la marca `QA-INV-D259`: las invitaciones por su archivo, las vacantes por
 * su título y la solicitud por su motivo; las cuentas, por su lista de correos.
 */

import { randomUUID } from 'node:crypto'
import { expect } from '@playwright/test'
import { API } from './ayuda'
import { celularUnico, test } from './ayuda-candidato'
import { borrarCuentasDePrueba } from './limpieza-cuentas'
import { limpiarSiempre, literal, sql } from './base-de-datos'
import { consultar, cuentaDeCandidato, exigir, postular, postulacionPorUuid, tokenDePanel, uno } from './ayuda-preguntas-propias'
import { crearVacante, lugarDe } from './ayuda-prueba-propia'
import { borrarLoDeWhatsapp, comoElBot, firmaDelBot, loQueRecibioElBot } from './ayuda-whatsapp'

const MARCA = 'QA-INV-D259'
const ARCHIVO = `${MARCA}-`
const RUTA_DRIVE = `${API}/integraciones/drive/invitaciones`
const RUTA_RESULTADO = `${API}/integraciones/whatsapp/recordatorios/resultado`
/** Un secreto cualquiera que no es el del bot: lo que tendría el script de Drive. */
const SECRETO_AJENO = 'secreto-de-qa-que-no-es-el-del-bot'

const correos: string[] = []
const celulares: string[] = []
let equipo = ''
let vacanteA = 0
let vacanteB = 0

const archivo = (nombre: string) => `${ARCHIVO}${nombre}-${randomUUID()}`

async function vacantePublicada(nombre: string): Promise<number> {
  const id = await crearVacante(equipo, nombre, await lugarDe(equipo), undefined, MARCA)
  // Sin prueba del puesto: lo que se prueba aquí es postular, no armar una prueba (V95).
  await exigir(`/panel/vacantes/${id}/etapas`, equipo, 'PUT', { etapas: ['PERFIL_INTEGRAL', 'VALIDACION'] })
  await exigir(`/panel/vacantes/${id}/aplicacion-evaluacion`, equipo, 'POST', { aplica: false })
  await exigir(`/panel/vacantes/${id}/publicacion`, equipo, 'POST')
  await exigir(`/panel/vacantes/${id}/calificacion-automatica`, equipo, 'POST', { activa: false })
  return id
}

interface Invitacion {
  archivo: string
  vacante: number
  nombre: string
  correo: string
  celular?: string | null
  estado?: string
  motivo?: string | null
  historica?: boolean
  /** POR_ENVIAR, ENVIADO o FALLIDO: con su recordatorio y su hora de cola. */
  enCola?: boolean
  enviado?: boolean
}

/** Una invitación como la dejaría EX, directo en la base del clon. Devuelve su id. */
function sembrar(i: Invitacion): number {
  const estado = i.estado ?? 'PENDIENTE'
  const enCola = i.enCola ?? ['POR_ENVIAR', 'ENVIADO', 'FALLIDO', 'SIMULADA'].includes(estado)
  return Number(
    insertar(`insert into invitacion_drive (vacante_id, organizacion_id, archivo_drive_id, nombre, correo, celular,
                                     plataforma, invitado_en, historica, estado, motivo, recordatorio_id,
                                     titulo_vacante, encolada_en, intentos, proximo_intento_en, enviado_en)
         select v.id, v.organizacion_id, ${literal(i.archivo)}, ${literal(i.nombre)}, ${literal(i.correo)},
                ${literal(i.celular ?? null)}, 'INDEED', now() - interval '26 hours', ${i.historica ? 'true' : 'false'},
                ${literal(estado)}, ${literal(i.motivo ?? null)},
                ${enCola && estado !== 'SIMULADA' ? 'gen_random_uuid()' : 'null'},
                ${enCola && estado !== 'SIMULADA' ? 'v.titulo' : 'null'},
                ${enCola ? "now() - interval '1 hour'" : 'null'},
                ${enCola && estado !== 'SIMULADA' ? 1 : 0},
                ${estado === 'POR_ENVIAR' ? "now() + interval '1 hour'" : 'null'},
                ${i.enviado ? "now() - interval '30 minutes'" : 'null'}
           from vacante v where v.id = ${i.vacante}
         returning id`).id,
  )
}

/** Un INSERT … RETURNING como una fila: `uno` envuelve en un SELECT, que no admite un INSERT. */
function insertar(consulta: string): Record<string, string | number | null> {
  const filas = JSON.parse(sql(`with f as (${consulta}) select coalesce(json_agg(f), '[]') from f;`))
  if (filas.length !== 1) throw new Error(`La siembra devolvió ${filas.length} filas`)
  return filas[0]
}

const fila = (id: number) =>
  uno(`select estado, motivo, postulacion_id, postulo_en is not null as postulo_en,
              enviado_en is not null as enviado_en, resultado_crm, resultado_codigo
         from invitacion_drive where id = ${id}`)

const cuantasMias = () =>
  Number(uno(`select count(*) as n from invitacion_drive where archivo_drive_id like ${literal(`${ARCHIVO}%`)}`).n)

/** Lo que nunca puede salir en una respuesta de las rutas nuevas (AC-13). */
function sinDatosDeLaPersona(texto: string, ...prohibidos: string[]) {
  for (const dato of prohibidos) expect(texto, `la respuesta no lleva «${dato}»`).not.toContain(dato)
  for (const campo of ['"nombre"', '"correo"', '"celular"', '"postulacionId"', '"telefono"']) {
    expect(texto, `la respuesta no lleva el campo ${campo}`).not.toContain(campo)
  }
}

async function llamar(direccion: string, cuerpo: string, cabeceras: Record<string, string>) {
  const r = await fetch(direccion, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...cabeceras },
    body: cuerpo,
  })
  return { estado: r.status, texto: await r.text() }
}

test.describe('QA · WhatsApp a los invitados de Drive que no postularon (V97)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async () => {
    equipo = await tokenDePanel()
    vacanteA = await vacantePublicada('Asistente de caja (invitados)')
    vacanteB = await vacantePublicada('Cajero de tienda (invitados)')
  })

  test.afterAll(async () => {
    await limpiarSiempre([
      () => comoElBot('/falso/caido', 'POST', { caido: false }).then(() => undefined),
      () => {
        sql(`delete from invitacion_drive where archivo_drive_id like ${literal(`${ARCHIVO}%`)};`)
      },
      () => borrarLoDeWhatsapp(celulares),
      () => borrarCuentasDePrueba(correos),
      () => {
        sql(`update vacante set eliminada_en = now() where titulo like ${literal(`${MARCA} %`)} and eliminada_en is null;`)
        sql(`update solicitud_talento set estado = 'ARCHIVADA'
              where motivo like ${literal(`${MARCA}%`)} and estado <> 'ARCHIVADA';`)
      },
    ])
  })

  test('AC-12 y AC-13 · la puerta de Drive: sin firma, con firma mala o con la del bot, 401 de su propia cadena y nada escrito', async () => {
    const correo = `ana.${randomUUID()}@example.com`
    const cuerpo = JSON.stringify({
      invitaciones: [
        {
          archivoId: archivo('puerta'),
          vacanteId: vacanteA,
          nombre: 'ANA PUERTA QA',
          correo,
          celular: '966 111 222',
          plataforma: 'INDEED',
          invitadoEn: new Date(Date.now() - 2 * 3_600_000).toISOString(),
        },
      ],
    })
    const antes = cuantasMias()
    const marcaVieja = Math.floor(Date.now() / 1000) - 600

    const intentos = {
      'sin firma': await llamar(RUTA_DRIVE, cuerpo, {}),
      'firma mala': await llamar(RUTA_DRIVE, cuerpo, {
        'X-Renaser-Marca': String(Math.floor(Date.now() / 1000)),
        'X-Renaser-Firma': '0'.repeat(64),
      }),
      'firma del bot': await llamar(RUTA_DRIVE, cuerpo, firmaDelBot(RUTA_DRIVE, cuerpo)),
      'otro secreto': await llamar(RUTA_DRIVE, cuerpo, firmaDelBot(RUTA_DRIVE, cuerpo, { secreto: SECRETO_AJENO })),
      'marca de hace diez minutos': await llamar(
        RUTA_DRIVE,
        cuerpo,
        firmaDelBot(RUTA_DRIVE, cuerpo, { marca: marcaVieja }),
      ),
    }
    for (const [caso, r] of Object.entries(intentos)) {
      expect(r.estado, caso).toBe(401)
      const json = JSON.parse(r.texto)
      expect(json.codigo, caso).toBe('FIRMA_INVALIDA')
      // La responde la cadena de Drive, no la del bot: la del bot diría «el bot de WhatsApp».
      expect(json.texto, caso).toContain('el script de Drive')
      sinDatosDeLaPersona(r.texto, correo, 'ANA', 'Puerta', '966', '+51')
    }
    expect(cuantasMias()).toBe(antes)
    expect(
      Number(uno(`select count(*) as n from invitacion_drive where correo = ${literal(correo)}`).n),
    ).toBe(0)
  })

  test('AC-12 y AC-13 · el resultado del CRM: solo con la firma del bot; 204 aunque no lo conozca; solo se guarda', async () => {
    const celular = `+51${celularUnico().replaceAll(' ', '')}`
    const enviada = sembrar({
      archivo: archivo('resultado'),
      vacante: vacanteA,
      nombre: 'Rita Resultado QA',
      correo: `rita.${randomUUID()}@example.com`,
      celular,
      estado: 'ENVIADO',
      enviado: true,
    })
    const recordatorio = String(uno(`select recordatorio_id from invitacion_drive where id = ${enviada}`).recordatorio_id)
    const cuerpo = (id: string, resultado: string, en = new Date().toISOString()) =>
      JSON.stringify({ recordatorioId: id, resultado, codigo: resultado === 'RECHAZADO' ? '131049' : undefined, en })

    // Sin firma o con otro secreto (el de Drive, por ejemplo): 401 y nada guardado.
    const leido = cuerpo(recordatorio, 'LEIDO')
    for (const [caso, cabeceras] of [
      ['sin firma', {}],
      ['otro secreto', firmaDelBot(RUTA_RESULTADO, leido, { secreto: SECRETO_AJENO })],
    ] as const) {
      const r = await llamar(RUTA_RESULTADO, leido, cabeceras)
      expect(r.estado, caso).toBe(401)
      expect(JSON.parse(r.texto).texto, caso).toContain('el bot de WhatsApp')
    }
    expect(fila(enviada).resultado_crm).toBeNull()

    // Con la firma del bot: 204 sin cuerpo, se guarda y el estado no cambia.
    const entregado = cuerpo(recordatorio, 'ENTREGADO')
    const r = await llamar(RUTA_RESULTADO, entregado, firmaDelBot(RUTA_RESULTADO, entregado))
    expect(r.estado).toBe(204)
    expect(r.texto).toBe('')
    expect(fila(enviada)).toMatchObject({ estado: 'ENVIADO', resultado_crm: 'ENTREGADO', enviado_en: true })

    // Uno que EX no conoce: 204 igual, para que el CRM no reintente.
    const ajeno = cuerpo(randomUUID(), 'RECHAZADO')
    const desconocido = await llamar(RUTA_RESULTADO, ajeno, firmaDelBot(RUTA_RESULTADO, ajeno))
    expect(desconocido.estado).toBe(204)
    expect(desconocido.texto).toBe('')

    // Uno que no cumple el contrato: 400 con {codigo, texto}, sin datos de nadie.
    const malo = cuerpo(recordatorio, 'ABIERTO')
    const rechazo = await llamar(RUTA_RESULTADO, malo, firmaDelBot(RUTA_RESULTADO, malo))
    expect(rechazo.estado).toBe(400)
    expect(JSON.parse(rechazo.texto).codigo).toBe('VALIDACION')
    sinDatosDeLaPersona(rechazo.texto, 'Rita', celular.slice(3))
    expect(fila(enviada)).toMatchObject({ estado: 'ENVIADO', resultado_crm: 'ENTREGADO' })
  })

  test('AC-3, AC-4 y AC-14 · al postular desde el portal se tachan las de esa vacante por correo y por celular; otra vacante y el nombre solo, no; con el bot caído', async () => {
    const cuenta = await cuentaDeCandidato('Carla', correos)
    const suCelular = String(
      uno(`select p.telefono from persona p join usuario u on u.persona_id = p.id where u.id = ${cuenta.usuario}`).telefono,
    )
    expect(suCelular).toMatch(/^\+519\d{8}$/)
    celulares.push(suCelular)
    const otroCelular = `+51${celularUnico().replaceAll(' ', '')}`
    celulares.push(otroCelular)
    const otro = () => `otro.${randomUUID()}@example.com`

    const porCorreo = sembrar({ archivo: archivo('correo'), vacante: vacanteA, nombre: 'Carla Preguntas QA', correo: cuenta.correo })
    // El reenvío de Indeed nunca casa con el correo de la cuenta: la reconoce su celular.
    const porCelular = sembrar({
      archivo: archivo('celular'), vacante: vacanteA, nombre: 'Carla', correo: `c.${randomUUID()}@indeedemail.com`,
      celular: suCelular, estado: 'SIMULADA',
    })
    const enviada = sembrar({
      archivo: archivo('enviada'), vacante: vacanteA, nombre: 'Carla', correo: otro(), celular: suCelular,
      estado: 'ENVIADO', enviado: true,
    })
    const enCola = sembrar({
      archivo: archivo('cola'), vacante: vacanteA, nombre: 'Carla', correo: otro(), celular: suCelular, estado: 'POR_ENVIAR',
    })
    const fallida = sembrar({
      archivo: archivo('fallida'), vacante: vacanteA, nombre: 'Carla', correo: otro(), celular: suCelular,
      estado: 'FALLIDO', motivo: 'SIN_RESPUESTA',
    })
    const descartada = sembrar({
      archivo: archivo('descartada'), vacante: vacanteA, nombre: 'Carla', correo: otro(), celular: suCelular,
      estado: 'DESCARTADA', motivo: 'DUPLICADA',
    })
    const historica = sembrar({
      archivo: archivo('historica'), vacante: vacanteA, nombre: 'Carla', correo: otro(), celular: suCelular,
      estado: 'HISTORICA', historica: true,
    })
    // Lo que NO se tacha: la de otra vacante con su mismo correo, y la que solo coincide en el nombre.
    const otraVacante = sembrar({ archivo: archivo('otra-vacante'), vacante: vacanteB, nombre: 'Carla Preguntas QA', correo: cuenta.correo, celular: suCelular })
    const soloNombre = sembrar({
      archivo: archivo('solo-nombre'), vacante: vacanteA, nombre: 'Carla Preguntas QA', correo: otro(), celular: otroCelular,
    })

    // El CRM caído no frena la postulación (AC-14).
    expect((await comoElBot('/falso/caido', 'POST', { caido: true })).estado).toBe(204)
    let codigo = ''
    try {
      codigo = await postular(cuenta.token, vacanteA)
    } finally {
      await comoElBot('/falso/caido', 'POST', { caido: false })
    }
    expect(codigo).toMatch(/^[0-9a-f-]{36}$/)
    const postulacion = postulacionPorUuid(codigo)

    for (const [caso, id] of Object.entries({ porCorreo, porCelular, enviada, enCola, fallida, descartada, historica })) {
      expect(fila(id), caso).toMatchObject({ estado: 'POSTULO', postulacion_id: postulacion, postulo_en: true })
    }
    // La que ya había recibido el WhatsApp conserva su hora: así se mide si funcionó.
    expect(fila(enviada).enviado_en).toBe(true)
    expect(fila(otraVacante)).toMatchObject({ estado: 'PENDIENTE', postulacion_id: null })
    expect(fila(soloNombre)).toMatchObject({ estado: 'PENDIENTE', postulacion_id: null })

    // El portal la ve como siempre: una postulación a la vacante A.
    const suyas = await exigir<any[]>('/portal/postulaciones', cuenta.token)
    expect(suyas.map((p) => String(p.codigo ?? p.uuid ?? ''))).toContain(codigo)

    // Con el modo apagado del preview, al bot no le llegó ningún recordatorio de este número.
    const recibido = await loQueRecibioElBot(suCelular)
    expect(recibido.filter((l) => (l.tipo as string) === 'RECORDATORIO')).toEqual([])
    // Y nada de lo sembrado quedó en la cola: la que estaba POR_ENVIAR ya no saldrá.
    expect(consultar(`select id from invitacion_drive where archivo_drive_id like ${literal(`${ARCHIVO}%`)}
                        and estado = 'POR_ENVIAR'`)).toEqual([])
  })
})
