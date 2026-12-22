import { useState } from 'react'
import { enfocarSinTapar } from '@/ui/campos/enfocarSinTapar'
import { IconoDesplegar, IconoSiguiente, IconoVisto } from '@/ui/Iconos'
import estilos from './Avance.module.css'

interface Props {
  pendientes: { cv?: string; resultado?: string; pretension?: string; requisitos?: string }
  conSueldo: boolean
  conRequisitos: boolean
}

function irAlCampo(id: string) {
  const zona = document.getElementById(id)
  // Ir directamente al primer requisito pendiente. Si ya respondió todos,
  // conservar la opción que marcó al volver a la primera pregunta.
  const destino = zona?.querySelector<HTMLInputElement>('fieldset:not(:has(:checked)) input')
    ?? zona?.querySelector<HTMLElement>('button, textarea, input:not([type=radio]), input:checked')
  enfocarSinTapar(destino)
}

/** Apartados obligatorios de este formulario, no etapas del proceso. */
export function Avance({ pendientes, conSueldo, conRequisitos }: Props) {
  const [abierto, abrir] = useState(false)
  const campos = [
    { id: 'postular-cv', nombre: 'Currículum', falta: pendientes.cv },
    { id: 'postular-resultado', nombre: 'Logro', falta: pendientes.resultado },
  ]
  if (conSueldo) campos.push({ id: 'postular-pretension', nombre: 'Expectativa salarial', falta: pendientes.pretension })
  if (conRequisitos) campos.push({ id: 'postular-requisitos', nombre: 'Requisitos', falta: pendientes.requisitos })
  const completos = campos.filter((campo) => !campo.falta).length
  const recuento = `${completos} de ${campos.length}`

  return (
    <nav aria-label="Apartados de la postulación" className={estilos.avance}>
      <div className={estilos.encabezado}>
        <h2>Tu avance</h2>
        <span className={estilos.cifra}>{recuento}</span>
        <button
          type="button"
          aria-label="Ver apartados obligatorios"
          aria-controls="apartados"
          aria-expanded={abierto}
          onClick={() => abrir(!abierto)}
          className={estilos.desplegar}
        >
          <IconoDesplegar />
        </button>
      </div>
      <div
        className={estilos.riel}
        role="progressbar"
        aria-label="Apartados obligatorios completos"
        aria-valuemin={0}
        aria-valuemax={campos.length}
        aria-valuenow={completos}
        aria-valuetext={recuento}
      >
        <div style={{ transform: `scaleX(${completos / campos.length})` }} />
      </div>
      <ul id="apartados" className={estilos.apartados} data-abierto={abierto} role="list">
        {campos.map(({ id, nombre, falta }) => (
          <li key={id}>
            <button
              type="button"
              aria-controls={id}
              aria-label={`${nombre}, ${falta ? 'pendiente' : 'completado'}`}
              onClick={() => irAlCampo(id)}
            >
              <span className={estilos.marca}>{!falta && <IconoVisto tamano={16} />}</span>
              {nombre}
              <IconoSiguiente tamano={17} />
            </button>
          </li>
        ))}
      </ul>
      <p>Después de enviar tu postulación, podrás seguirla en Mis procesos.</p>
    </nav>
  )
}
