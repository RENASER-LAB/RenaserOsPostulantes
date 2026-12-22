import { useState } from 'react'
import { direccionPublica } from '@/api/puerta'
import { IconoEdificio } from '@/ui/Iconos'
import { inicialesDe } from './busqueda'
import estilos from './Insignia.module.css'

export function Insignia({ empresa, logo }: { empresa: string | null; logo?: string | null }) {
  const src = direccionPublica(logo ?? null)
  const [fallido, marcarFallido] = useState<string>()
  return (
    <span className={estilos.insignia} aria-hidden="true">
      {src && src !== fallido ? (
        <img src={src} alt="" loading="lazy" onError={() => marcarFallido(src)} />
      ) : inicialesDe(empresa) || <IconoEdificio tamano={22} />}
    </span>
  )
}
