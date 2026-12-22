import { useLayoutEffect, useRef, type RefObject } from 'react'

/** Al sustituir la introducción por el trabajo, no heredar el desplazamiento
 * del botón Empezar. Una recarga de datos nunca interrumpe una respuesta. */
export function useInicioDeEtapa(enCurso: boolean, titulo?: RefObject<HTMLElement | null>) {
  const anterior = useRef(enCurso)
  useLayoutEffect(() => {
    if (enCurso && !anterior.current) {
      document.getElementById('inicio-pagina')?.scrollIntoView({ block: 'start', behavior: 'instant' })
      titulo?.current?.focus({ preventScroll: true })
    }
    anterior.current = enCurso
  }, [enCurso, titulo])
}
