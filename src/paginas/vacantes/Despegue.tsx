import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IconoPausa, IconoReproducir } from '@/ui/Iconos'
import { Paisaje } from './Paisaje'
import { Vuelo } from './Vuelo'
import estilos from './Despegue.module.css'

/** El paisaje no interviene en la búsqueda. Al volver continúa en el mismo fotograma. */
export function Despegue({ children }: { children: ReactNode }) {
  const escena = useRef<HTMLDivElement>(null)
  const [enPantalla, mostrar] = useState(true)
  const [pausado, pausar] = useState(false)

  useEffect(() => {
    const nodo = escena.current
    if (!nodo) return
    let visible = true
    const actualizar = () => mostrar(visible && !document.hidden)
    const observador = typeof IntersectionObserver === 'undefined' ? null :
      new IntersectionObserver(([entrada]) => {
        visible = !!entrada?.isIntersecting
        actualizar()
      })
    observador?.observe(nodo)
    document.addEventListener('visibilitychange', actualizar)
    actualizar()
    return () => {
      observador?.disconnect()
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [])

  const accion = pausado ? 'Reanudar animación' : 'Pausar animación'
  return (
    <div className={estilos.portada}>
      <div ref={escena} className={estilos.escena} aria-hidden="true" data-animar={enPantalla && !pausado}>
        <Paisaje />
        <Vuelo />
      </div>
      <div className={estilos.mensaje}>{children}</div>
      <button
        className={estilos.pausa}
        type="button"
        aria-label={accion}
        title={accion}
        onClick={() => pausar(!pausado)}
      >
        {pausado ? <IconoReproducir /> : <IconoPausa />}
      </button>
    </div>
  )
}
