import { useEffect, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import type { VacantePublica } from '@/api/tipos'
import { useSesion } from '@/app/Sesion'
import { rutas } from '@/rutas'
import { IconoAbrirFuera, IconoFlechaDerecha } from '@/ui/Iconos'
import { RecuadroDeVideo } from '@/ui/presentacion/RecuadroDeVideo'
import { datosDeLaTarjeta } from './busqueda'
import { ContenidoDelPuesto } from './ContenidoDelPuesto'
import { DatosDeLaVacante } from './FilaDeVacante'
import { Insignia } from './Insignia'
import { presentacionDeLaVacante } from './presentacionDeLaVacante'
import e from './PanelDeVacante.module.css'

/** Vista previa sin otra consulta. El título que viaja es el de la fila, no este h2. */
export function PanelDeVacante({
  vacante: v,
  publicada,
  idTitulo,
  contenedor,
  alAbrir,
}: {
  vacante: VacantePublica
  alAbrir: () => void
  publicada?: string | null
  idTitulo: string
  /** Lo que se desplaza: con él, la barra de «Postular» sabe cuándo el botón de arriba salió de la vista. */
  contenedor?: RefObject<HTMLElement | null>
}) {
  const { hayCuenta } = useSesion()
  const destino = hayCuenta ? rutas.postular(v.id) : rutas.registro(v.id)
  const postular = useRef<HTMLDivElement>(null)
  const [conBarra, setConBarra] = useState(false)

  /*
    La barra de arriba (05/10/2026): al bajar por una vacante larga, el título
    y «Postular» se quedan pegados arriba del panel, como en LinkedIn. Sale
    cuando el botón de la cabecera se va por arriba —no por abajo— y se va en
    cuanto vuelve a verse.
  */
  useEffect(() => {
    const raiz = contenedor?.current
    const boton = postular.current
    if (!raiz || !boton || typeof IntersectionObserver !== 'function') return
    const observador = new IntersectionObserver(
      ([e]) => {
        if (!e) return
        const arriba = e.rootBounds ? e.boundingClientRect.top < e.rootBounds.top : false
        setConBarra(!e.isIntersecting && arriba)
      },
      { root: raiz },
    )
    observador.observe(boton)
    return () => observador.disconnect()
  }, [contenedor])

  const datos = presentacionDeLaVacante(v, true)
  return (
    <div className={e.previa}>
      {conBarra && (
        <div className={e.flotante}>
          <div className={e.recordatorio}>
            <strong>{v.titulo}</strong>
            <Link className={e.postular} to={destino}>Postular</Link>
          </div>
        </div>
      )}
      <div className={e.cabecera}>
        <Insignia empresa={datos.empresa} logo={datos.logo} />
        <div>
          <h2 id={idTitulo} tabIndex={-1} className={e.titulo}>{v.titulo}</h2>
          <div className={e.autor}>
            {datos.empresa && (datos.perfil ? (
              <Link to={datos.perfil}>{datos.empresa}</Link>
            ) : <span>{datos.empresa}</span>)}
            {publicada && <span className={e.fecha}>{publicada}</span>}
          </div>
        </div>
      </div>
      <DatosDeLaVacante datos={datosDeLaTarjeta(v)} conHorario />
      <div ref={postular} className={e.acciones}>
        <Link className={e.postular} to={destino}>
          Postular a este puesto <IconoFlechaDerecha tamano={18} />
        </Link>
        <Link
          className={e.abrir}
          to={rutas.vacante(v.id)}
          state={{ desdeLaLista: true }}
          onClick={(ev) => {
            if (!ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey) alAbrir()
          }}
        >
          Ver ficha completa <IconoAbrirFuera tamano={16} />
        </Link>
      </div>
      <p className={e.ayuda}>
        {hayCuenta
          ? 'Te pediremos tu currículum y un resultado del que te sientas orgulloso.'
          : 'Si aún no tienes cuenta, la creas en el siguiente paso.'}
      </p>
      {datos.enLaTarjeta && (
        <div className={e.video}>
          <RecuadroDeVideo video={datos.enLaTarjeta.video} empresa={datos.empresa} titulo={datos.enLaTarjeta.titulo} />
          {datos.perfil && <Link className={e.abrir} to={datos.perfil}>Ver perfil de {datos.empresa} →</Link>}
        </div>
      )}
      <ContenidoDelPuesto vacante={v} presentacion={datos} compacto />
    </div>
  )
}
