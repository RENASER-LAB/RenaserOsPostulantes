import { expect } from '@playwright/test'
import { borrarCuentasDePrueba, crearCuentaDeCandidato, test, tokenDelCandidato } from './ayuda-candidato'
import { abrirLosAjustes, interruptorDeWhatsapp, tienesDudas, ventanaDeAjustes, whatsappEsta } from './ayuda-ajustes-de-avisos'
import { correoDePrueba, limpiarSiempre, literal, sql } from './base-de-datos'
import {
  entrarAlPortalCon,
  escribirBorrador,
  exigir,
  postulacionPorUuid,
  postular,
  publicarPreguntas,
  tokenDePanel,
  uno,
} from './ayuda-preguntas-propias'
import { crearVacante, escribirPrueba, lugarDe, publicarPrueba } from './ayuda-prueba-propia'
import { borrarLoDeWhatsapp, celularUnico, comoElBot, loQueRecibioElBot, ponerLaBeta } from './ayuda-whatsapp'

/**
 * QA de `specs/Ready/whatsapp-con-un-interruptor.md` (09/12/2026): las variantes que no cubren
 * los recorridos de 58 y 73.
 *
 *   - AC-13 · con vínculos PENDIENTE de antes (uno caducado y otro vigente), la ventana de
 *     ajustes lo enseña apagado con el texto normal: ni «No nos llegó tu mensaje» ni «Envía el
 *     mensaje…», ni «¿Tienes dudas?».
 *   - AC-16 · quien nunca lo encendió, con el bot respondiendo 404 SIN_CONVERSACION o caído: el
 *     error en rojo, el interruptor apagado y nada guardado (ni la firma, ni vínculos, ni la
 *     preferencia). Al recargar, apagado y sin el error.
 *   - AC-21 · mientras se activa: encendido, atenuado y quieto, «Activando…» y sin «¿Tienes dudas?».
 *   - AC-07 · apagar y volver a encender antes de 24 h: encendido sin otra confirmación, y el
 *     portal no dice «Te mandamos un WhatsApp…» (paso 4: «solo si el bot dice que la envió»).
 *
 * ⚠️ **ESCRIBE** en el clon del trabajo; `afterAll` lo retira (marca QA-WI-0100).
 */

const MARCA = 'QA-WI-0100'
const PREFIJO = 'qa.wi.0100'
const TITULOS = ['Analista de Interruptor', 'Asistente de Interruptor']
const CONSENTIMIENTO =
  'Al activarlo aceptas recibir por WhatsApp las novedades de tus procesos. Escribe BAJA cuando quieras dejarlo.'
const CONFIRMACION_ENVIADA = 'Te mandamos un WhatsApp para confirmarlo.'
const NO_SE_PUDO_ACTIVAR = 'No pudimos activarlo. Vuelve a intentarlo en un momento.'

const correos: string[] = []
const celulares: string[] = []
const vacantes: number[] = []
let equipo = ''
let betaAntes = 'false'

interface Cuenta {
  correo: string
  token: string
  celular: ReturnType<typeof celularUnico>
  personaId: number
}

async function cuentaCon(nombre: string): Promise<Cuenta> {
  const correo = correoDePrueba(PREFIJO)
  const celular = celularUnico()
  correos.push(correo)
  celulares.push(celular.e164)
  await crearCuentaDeCandidato({ nombre, apellidos: 'Interruptor', correo, telefono: celular.escrito })
  const ids = uno(`select u.persona_id as persona from usuario u where u.correo = ${literal(correo)}`)
  return { correo, token: await tokenDelCandidato(correo), celular, personaId: Number(ids.persona) }
}

/** Postula y la deja en «Estamos calificando tus respuestas»: un proceso vivo. */
async function postulada(cuenta: Cuenta, vacante: number): Promise<number> {
  const uuid = await postular(cuenta.token, vacante)
  sql(`update postulacion set estado_codigo = 'PERFIL_CALIFICANDO' where uuid = ${literal(uuid)};`)
  return postulacionPorUuid(uuid)
}

const contar = (consulta: string): number => Number(uno(consulta).n)
const firmasDeLaCuenta = (personaId: number): number =>
  contar(`select count(*) as n from consentimiento c join texto_consentimiento t on t.id = c.texto_consentimiento_id
           where t.tipo = 'WHATSAPP_CUENTA' and c.persona_id = ${personaId}`)
const vinculosDe = (personaId: number): number =>
  contar(`select count(*) as n from vinculo_whatsapp where persona_id = ${personaId}`)
const whatsappEncendido = (personaId: number): boolean =>
  Boolean(uno(`select coalesce(bool_or(whatsapp_activo), false) as a from preferencia_aviso where persona_id = ${personaId}`).a)

test.describe('WhatsApp con un interruptor · variantes de QA', () => {
  test.beforeAll(async () => {
    test.setTimeout(180_000)
    equipo = await tokenDePanel()
    const lugar = await lugarDe(equipo)
    for (const nombre of TITULOS) {
      const id = await crearVacante(equipo, nombre, lugar, undefined, MARCA)
      await escribirBorrador(equipo, id, [
        {
          nombre: 'General',
          preguntas: [
            { tipo: 'ABIERTA', enunciado: 'Cuéntanos un problema difícil que resolviste.', puntos: 100, queDebeTener: 'La causa.' },
          ],
        },
      ])
      await publicarPreguntas(equipo, id)
      await escribirPrueba(equipo, id, {
        criterios: [
          {
            nombre: 'Análisis',
            puntosCalificados: 100,
            calificador: 'IA',
            preguntas: [{ tipo: 'ABIERTA', enunciado: '¿Cómo lo resolverías?', queDebeTener: 'Los pasos.' }],
          },
        ],
        datos: { modalidad: 'CRONOMETRADA', duracionMinutos: 90, guiaCalificacion: 'Mira los pasos.' },
      })
      const publicada = await publicarPrueba(equipo, id)
      if (publicada.estado !== 200) throw new Error(`publicar la prueba contestó ${publicada.estado}`)
      await exigir(`/panel/vacantes/${id}/publicacion`, equipo, 'POST')
      await exigir(`/panel/vacantes/${id}/calificacion-automatica`, equipo, 'POST', { activa: false })
      vacantes.push(id)
    }
    betaAntes = await ponerLaBeta(equipo, true)
  })

  test.afterAll(async () => {
    await limpiarSiempre([
      () => comoElBot('/falso/caido', 'POST', { caido: false }).then(() => undefined),
      ...celulares.map((e164) => () =>
        comoElBot('/falso/sin-conversacion', 'POST', { telefono: e164, sinConversacion: false }).then(() => undefined)),
      () => ponerLaBeta(equipo, betaAntes === 'true').then(() => undefined),
      () => borrarLoDeWhatsapp(celulares),
      () => borrarCuentasDePrueba(correos),
      () => {
        sql(`update vacante set eliminada_en = now() where titulo like ${literal(`${MARCA}%`)} and eliminada_en is null;`)
        sql(`update solicitud_talento set estado = 'ARCHIVADA'
              where motivo like ${literal(`${MARCA}%`)} and estado <> 'ARCHIVADA';`)
      },
    ])
  })

  test('AC-13 · con un PENDIENTE caducado y otro vigente de antes, los ajustes lo enseñan apagado con el texto normal', async ({ page }) => {
    const olga = await cuentaCon('Olga')
    const p1 = await postulada(olga, vacantes[0]!)
    const p2 = await postulada(olga, vacantes[1]!)
    const firma = contar(`select min(id) as n from consentimiento where persona_id = ${olga.personaId}`)
    // Como los dejaba el camino por mensaje: uno caducado hace días y otro todavía vigente.
    sql(`insert into vinculo_whatsapp (postulacion_id, persona_id, referencia, telefono, estado,
                                       consentimiento_id, anunciado_en, anuncio_caduca_en)
         values (${p1}, ${olga.personaId}, ${literal(`pw_qa_wi_caducado_${Date.now()}`)}, ${literal(olga.celular.e164)},
                 'PENDIENTE', ${firma}, now() - interval '3 days', now() - interval '2 days'),
                (${p2}, ${olga.personaId}, ${literal(`pw_qa_wi_vigente_${Date.now()}`)}, ${literal(olga.celular.e164)},
                 'PENDIENTE', ${firma}, now() - interval '1 hour', now() + interval '23 hours');`)

    const estado = await exigir('/portal/notificaciones', olga.token)
    expect(estado.whatsapp.estado).toBe('APAGADO')
    expect(estado.whatsapp.chatDeDudas ?? null).toBeNull()

    await entrarAlPortalCon(page, olga.token)
    await page.goto('/procesos')
    await abrirLosAjustes(page)
    await whatsappEsta(page, 'apagado')
    const ventana = ventanaDeAjustes(page)
    await expect(ventana.getByText(CONSENTIMIENTO)).toBeVisible()
    await expect(ventana.getByText(/No nos llegó/)).toHaveCount(0)
    await expect(ventana.getByText(/Envía el mensaje/)).toHaveCount(0)
    await expect(ventana.getByText(/Te abrimos WhatsApp/)).toHaveCount(0)
    await expect(ventana.getByText(/Te llegan al/)).toHaveCount(0)
    await expect(interruptorDeWhatsapp(page)).toBeEnabled()
  })

  test('AC-16 · quien nunca lo encendió: con 404 SIN_CONVERSACION o el bot caído no se guarda nada y al recargar sigue apagado', async ({ page }) => {
    const paco = await cuentaCon('Paco')
    await postulada(paco, vacantes[0]!)
    await entrarAlPortalCon(page, paco.token)
    let abrioPestana = false
    page.context().on('page', () => { abrioPestana = true })
    await page.goto('/procesos')
    await abrirLosAjustes(page)
    await whatsappEsta(page, 'apagado')

    async function noCambiaNada() {
      await expect(ventanaDeAjustes(page).getByRole('alert')).toHaveText(NO_SE_PUDO_ACTIVAR)
      await expect(interruptorDeWhatsapp(page)).toHaveAttribute('aria-checked', 'false')
      await expect(interruptorDeWhatsapp(page)).toBeEnabled()
      await expect(tienesDudas(page)).toHaveCount(0)
      await expect(ventanaDeAjustes(page).getByText(CONFIRMACION_ENVIADA)).toHaveCount(0)
      expect(firmasDeLaCuenta(paco.personaId)).toBe(0)
      expect(vinculosDe(paco.personaId)).toBe(0)
      expect(whatsappEncendido(paco.personaId)).toBe(false)
      expect((await loQueRecibioElBot(paco.celular.e164)).filter((l) => l.tipo === 'VINCULACION')).toEqual([])
      expect(abrioPestana).toBe(false)
    }

    // El bot de antes de su spec 045: no conoce el número.
    await comoElBot('/falso/sin-conversacion', 'POST', { telefono: paco.celular.e164, sinConversacion: true })
    try {
      await interruptorDeWhatsapp(page).click()
      await noCambiaNada()
    } finally {
      await comoElBot('/falso/sin-conversacion', 'POST', { telefono: paco.celular.e164, sinConversacion: false })
    }

    // El bot no contesta.
    await comoElBot('/falso/caido', 'POST', { caido: true })
    try {
      await interruptorDeWhatsapp(page).click()
      await noCambiaNada()
    } finally {
      await comoElBot('/falso/caido', 'POST', { caido: false })
    }

    // Al recargar: apagado con el texto normal, sin el error.
    await page.reload()
    await abrirLosAjustes(page)
    await whatsappEsta(page, 'apagado')
    await expect(ventanaDeAjustes(page).getByText(CONSENTIMIENTO)).toBeVisible()
    await expect(ventanaDeAjustes(page).getByText(NO_SE_PUDO_ACTIVAR)).toHaveCount(0)
  })

  test('AC-21 · mientras se activa: encendido, atenuado y quieto, «Activando…» y sin «¿Tienes dudas?»', async ({ page }) => {
    const rita = await cuentaCon('Rita')
    await postulada(rita, vacantes[0]!)
    await entrarAlPortalCon(page, rita.token)
    let soltar: () => void = () => undefined
    const compuerta = new Promise<void>((r) => { soltar = r })
    // Retiene la activación en el navegador hasta comprobar el estado intermedio.
    await page.route('**/api/v1/portal/notificaciones/whatsapp', async (ruta) => {
      if (ruta.request().method() === 'POST') await compuerta
      await ruta.fallback()
    })
    await page.goto('/procesos')
    await abrirLosAjustes(page)
    await whatsappEsta(page, 'apagado')

    await interruptorDeWhatsapp(page).click()
    try {
      await expect(ventanaDeAjustes(page).getByText('Activando…')).toBeVisible()
      await expect(interruptorDeWhatsapp(page)).toHaveAttribute('aria-checked', 'true')
      await expect(interruptorDeWhatsapp(page)).toBeDisabled()
      await expect(interruptorDeWhatsapp(page)).toHaveAttribute('aria-busy', 'true')
      await expect(tienesDudas(page)).toHaveCount(0)
    } finally {
      soltar()
    }
    await whatsappEsta(page, 'activo')
    await expect(ventanaDeAjustes(page).getByText(CONFIRMACION_ENVIADA)).toBeVisible()
  })

  test('AC-07 · apagar y volver a encender antes de 24 h: encendido sin otra confirmación ni «Te mandamos un WhatsApp…»', async ({ page }) => {
    const sara = await cuentaCon('Sara')
    await postulada(sara, vacantes[0]!)
    await entrarAlPortalCon(page, sara.token)
    await page.goto('/procesos')
    await abrirLosAjustes(page)
    await whatsappEsta(page, 'apagado')

    // La primera vez: el bot le manda la confirmación y el portal lo dice.
    await interruptorDeWhatsapp(page).click()
    await whatsappEsta(page, 'activo')
    await expect(ventanaDeAjustes(page).getByText(CONFIRMACION_ENVIADA)).toBeVisible()

    // Lo apaga y lo vuelve a encender enseguida: el bot no manda otra (una cada 24 h por
    // número, AC-07), así que el portal no puede decir que se la mandó (paso 4 de la spec).
    await interruptorDeWhatsapp(page).click()
    await whatsappEsta(page, 'apagado')
    await interruptorDeWhatsapp(page).click()
    await whatsappEsta(page, 'activo')
    await expect(ventanaDeAjustes(page).getByText(CONFIRMACION_ENVIADA)).toHaveCount(0)
  })
})
