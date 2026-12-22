import type { ReactNode } from 'react'
import { EscenaDePortada, type Escena } from './Escenas'
import e from './Horizonte.module.css'

/** Un formato bajo del amanecer de inicio. La búsqueda y el título siempre están en HTML. */
type Props = {
  children: ReactNode
  escena: Escena
  portada?: string
  descripcionPortada?: string
  variante?: 'paso' | 'acceso' | 'resultado'
}

export function Horizonte({ children, escena, portada, descripcionPortada, variante }: Props) {
  return (
    <div data-inicio-paso={variante === 'paso' ? '' : undefined} className={variante ? `${e.banda} ${e[variante]}` : e.banda}>
      {portada && (
        <div
          className={e.propia}
          style={{ backgroundImage: `url(${portada})` }}
          role={descripcionPortada ? 'img' : undefined}
          aria-label={descripcionPortada}
          aria-hidden={descripcionPortada ? undefined : true}
        />
      )}
      <div className={e.carril}>
        {!portada && (
          <div className={e.paisaje} aria-hidden="true" data-escena={escena}>
            <EscenaDePortada escena={escena} />
          </div>
        )}
        <div className={e.mensaje}>{children}</div>
      </div>
    </div>
  )
}
