/**
 * Las dos fechas que la fila de una vacante dice en `/admin`, para no tener que
 * entrar una por una: cuándo deja de recibir postulaciones y cuándo cierra su
 * prueba técnica.
 *
 * ⚠️ **El cierre de la vacante y el de la postulación son la misma fecha**
 * (`cierraEn`): no hay una tercera.
 *
 * Se pone en rojo (`urge`) cuando faltan 3 días o menos, o cuando la fecha ya
 * pasó y la vacante sigue publicada. Un borrador no cuenta hacia atrás —nadie
 * postula todavía— y una cerrada solo recuerda la fecha.
 */

import type { FechaIso } from '@/api/tipos'
import { ahora as ahoraDelServidor } from '@/dominio/reloj'
import { diaCortoEnLima } from './horaDeLima'

/** Desde cuántos días antes se avisa en rojo. */
export const DIAS_DE_AVISO = 3

export interface Plazo {
  texto: string
  urge: boolean
}

interface VacanteConPlazos {
  estado: string
  cierraEn: FechaIso | null
  /** `undefined`: el backend no lo manda; `null`: cada persona tiene su plazo. */
  pruebaCierraEn?: FechaIso | null
}

const DIA = 86_400_000
/** Lima es UTC−5 todo el año (ver `horaDeLima.ts`). */
const LIMA = -5 * 3_600_000
const diaEnLima = (ms: number) => Math.floor((ms + LIMA) / DIA)

const HORA = 3_600_000

/** «18:00» en Lima. */
const horaEnLima = (ms: number) => {
  const d = new Date(ms + LIMA)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

/**
 * La hora solo se dice si no es el fin del día: el cierre de la vacante se guarda
 * siempre a las 23:59:59 de Lima (`finDelDiaEnLima`), y «12 dic, 23:59» no
 * añade nada a «12 dic». La prueba sí lleva hora propia («Darle más tiempo»).
 */
const conHora = (dia: string, ms: number) => {
  const hora = horaEnLima(ms)
  return hora === '23:59' ? dia : `${dia}, ${hora}`
}

/**
 * Lo que falta: en días de calendario de Lima (no tandas de 24 h: si no,
 * «6 dic · en 1 día» un 4 dic), y en horas o minutos el último día, que es
 * cuando importa. `null` si ya pasó.
 */
function cuentaAtras(fin: number, ahora: number): { texto: string; dias: number } | null {
  if (fin <= ahora) return null
  const dias = diaEnLima(fin) - diaEnLima(ahora)
  const ms = fin - ahora
  if (ms < HORA) return { texto: `en ${Math.max(1, Math.ceil(ms / 60_000))} min`, dias }
  if (ms < DIA) return { texto: `en ${Math.floor(ms / HORA)} h`, dias }
  return { texto: dias === 1 ? 'en 1 día' : `en ${dias} días`, dias }
}

function plazo(
  quien: 'Postulación' | 'Prueba',
  iso: string,
  estado: string,
  ahora: number,
): Plazo | null {
  const fin = Date.parse(iso)
  if (Number.isNaN(fin)) return null
  const fecha = conHora(diaCortoEnLima(iso, ahora), fin)
  const publicada = estado === 'PUBLICADA'
  const falta = cuentaAtras(fin, ahora)

  if (!falta) {
    // Un borrador con la fecha ya vencida no «cerró»: nunca se abrió, y hay que cambiarla.
    if (estado === 'BORRADOR') return { texto: `${quien}: la fecha de cierre (${fecha}) ya pasó`, urge: true }
    if (!publicada) return { texto: `${quien} cerró el ${fecha}`, urge: false }
    return {
      texto: quien === 'Postulación' ? `Postulación cerrada el ${fecha}` : `Prueba vencida el ${fecha}`,
      urge: true,
    }
  }
  if (estado === 'CERRADA') return null
  if (!publicada) return { texto: `${quien} cierra el ${fecha}`, urge: false }
  // Hoy y mañana se dicen con su nombre: «cierra hoy · en 5 h», «cierra mañana, 09:00 · en 14 h».
  const cuando =
    falta.dias === 0
      ? conHora('hoy', fin)
      : falta.dias === 1
        ? conHora('mañana', fin)
        : `el ${fecha}`
  return { texto: `${quien} cierra ${cuando} · ${falta.texto}`, urge: falta.dias <= DIAS_DE_AVISO }
}

/** La fecha de postulación de la fila, o `null` si no hay nada que decir. */
export function plazoDePostulacion(
  v: VacanteConPlazos,
  ahora: number = ahoraDelServidor(),
): Plazo | null {
  return v.cierraEn ? plazo('Postulación', v.cierraEn, v.estado, ahora) : null
}

/**
 * La de la prueba técnica. Solo si la vacante la tiene en su recorrido; un
 * backend que no manda el campo no dice nada, y `null` es «plazo por persona».
 */
export function plazoDePrueba(
  v: VacanteConPlazos,
  tienePrueba: boolean,
  ahora: number = ahoraDelServidor(),
): Plazo | null {
  if (!tienePrueba || v.pruebaCierraEn === undefined) return null
  // A una cerrada sin fecha común no le queda nada que contar.
  if (v.estado === 'CERRADA' && !v.pruebaCierraEn) return null
  if (v.pruebaCierraEn === null) return { texto: 'Prueba: plazo por persona', urge: false }
  return plazo('Prueba', v.pruebaCierraEn, v.estado, ahora)
}
