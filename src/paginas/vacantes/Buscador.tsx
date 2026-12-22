import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { rutas } from '@/rutas'
import { IconoCruz, IconoDesplegar, IconoFlechaDerecha, IconoLupa, IconoUbicacion } from '@/ui/Iconos'
import { escribirEstado, nombresDeCiudad, pasa, SIN_FILTROS, type Estado, type VacanteIndexada } from './busqueda'
import estilos from './Buscador.module.css'

type Props = { indice: VacanteIndexada[]; ahora: number; disponible: boolean }

/** Comparte con /vacantes el índice, el recuento y los parámetros del enlace. */
export function Buscador({ indice, ahora, disponible }: Props) {
  const navegar = useNavigate()
  const campo = useRef<HTMLInputElement>(null)
  const [texto, escribir] = useState('')
  const [codigo, elegir] = useState('')
  const ciudades = useMemo(
    () => [...nombresDeCiudad(indice)].sort((a, b) => a[1].localeCompare(b[1], 'es')),
    [indice],
  )
  const ciudad = ciudades.some(([id]) => id === codigo) ? codigo : ''
  const estado: Estado = {
    q: texto.trim(),
    filtros: { ...SIN_FILTROS, ciudades: ciudad ? [ciudad] : [] },
    orden: 'relevantes',
  }
  const total = disponible && (estado.q || ciudad)
    ? indice.filter((v) => pasa(v, estado, ahora)).length
    : null

  function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    navegar(rutas.vacantes(escribirEstado(estado).toString()))
  }

  return (
    <form className={estilos.formulario} role="search" aria-label="Buscar vacantes" onSubmit={buscar}>
      <div className={estilos.barra}>
        <div className={estilos.texto}>
          <label className={estilos.campo}>
            <IconoLupa tamano={23} />
            <span>¿Qué buscas?</span>
            <input
              ref={campo}
              name="q"
              type="search"
              placeholder="Puesto o empresa"
              enterKeyHint="search"
              value={texto}
              onChange={(ev) => escribir(ev.target.value)}
            />
          </label>
          {texto && (
            <button
              className={estilos.borrar}
              type="button"
              aria-label="Borrar búsqueda"
              onClick={() => {
                escribir('')
                campo.current?.focus()
              }}
            >
              <IconoCruz tamano={17} />
            </button>
          )}
        </div>
        <label className={estilos.campo}>
          <IconoUbicacion tamano={23} />
          <span>Ciudad</span>
          <select
            name="ciudad"
            value={ciudad}
            disabled={!ciudades.length}
            onChange={(ev) => elegir(ev.target.value)}
          >
            <option value="">Todas las ciudades</option>
            {ciudades.map(([id, nombre]) => <option value={id} key={id}>{nombre}</option>)}
          </select>
          <IconoDesplegar tamano={18} />
        </label>
        <button className={estilos.buscar} type="submit">
          Buscar vacantes <IconoFlechaDerecha tamano={20} />
        </button>
      </div>
      <div className={estilos.aviso} role="status" aria-atomic="true">
        {total !== null && (
          total === 0 ? 'Sin coincidencias. Prueba otra búsqueda.' :
            total === 1 ? '1 vacante disponible' : total + ' vacantes disponibles'
        )}
      </div>
    </form>
  )
}
