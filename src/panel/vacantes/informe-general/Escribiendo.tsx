import { useEffect, useState } from 'react'
import e from './InformeGeneral.module.css'

const PASOS = ['Leyendo notas y respuestas', 'Comparando a cada uno con el siguiente', 'Preparando la guía de entrevista']
const CADA_PASO = 8_000

/** Qué está haciendo la IA mientras escribe. Avanza con el reloj: el backend solo dice si terminó. */
export function Escribiendo() {
  const [paso, setPaso] = useState(0)
  useEffect(() => {
    const reloj = window.setInterval(() => setPaso((p) => Math.min(p + 1, PASOS.length - 1)), CADA_PASO)
    return () => window.clearInterval(reloj)
  }, [])
  return (
    <div className={e.escribiendo} role="status">
      <span className={e.barra} aria-hidden="true">
        <i style={{ width: `${((paso + 1) / PASOS.length) * 90}%` }} />
      </span>
      <p key={paso}>{PASOS[paso]}…</p>
    </div>
  )
}
