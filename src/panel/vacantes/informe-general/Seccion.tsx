import type { ReactNode } from 'react'
import e from './InformeGeneral.module.css'

/** Una parte del informe, a la que lleva el índice de arriba. */
export function Seccion({
  id,
  titulo,
  bajo,
  lado,
  children,
}: {
  id: string
  titulo: string
  bajo?: string
  lado?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className={e.seccion} aria-label={titulo}>
      <div className={e.titulo}>
        <div>
          <h2>{titulo}</h2>
          {bajo && <p>{bajo}</p>}
        </div>
        {lado}
      </div>
      {children}
    </section>
  )
}
