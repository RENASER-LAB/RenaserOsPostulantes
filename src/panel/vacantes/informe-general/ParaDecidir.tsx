import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { InformeGeneral, PersonaComparada } from '@/panel/api/informeGeneral'
import { rutas } from '@/rutas'
import { IconoAviso } from '@/ui/Iconos'
import e from './ParaDecidir.module.css'

/**
 * Los elegidos en columnas y en su orden, con una barra por etapa: se ve en qué va mejor cada
 * uno sin leer el resto. La etapa que a alguien le falta sale rayada, nunca como un 0.
 */
export function ParaDecidir({
  informe,
  escribiendo,
  children,
}: {
  informe: InformeGeneral
  escribiendo: boolean
  /** Por qué va primero, o en qué está si todavía no se escribió. */
  children: ReactNode
}) {
  const conBarra = informe.etapas.map((etapa, cual) => ({ etapa, cual }))
  // El CV ya cuenta dentro del Perfil Integral. Sin pesos en la vacante, van todas.
  const pesan = conBarra.filter(({ etapa }) => etapa.pesa)
  const etapas = pesan.length > 0 ? pesan : conBarra
  return (
    <div className={e.todo}>
      <div className={e.intro}>
        <div>
          <h2>{informe.titular}</h2>
          {informe.avisos.map((aviso) => (
            <p key={aviso} className={e.falta}>
              {aviso}.
            </p>
          ))}
        </div>
        <div className={e.tesis}>{children}</div>
      </div>
      <ol className={e.columnas}>
        {informe.personas.map((p, i) => (
          <li key={p.postulacionId} className={i === 0 ? e.primera : undefined}>
            <span className={e.lugar}>{p.lugar}.º</span>
            <Link className={e.nombre} to={rutas.adminInformes(informe.vacanteId, p.postulacionId)}>
              {p.nombre}
            </Link>
            <p className={e.total}>
              {p.ponderada ?? '—'}
              <small className={p.completa && p.parejos ? e.empate : undefined}>{bajoLaNota(p, i)}</small>
            </p>
            <div className={e.barras}>
              {etapas.map(({ etapa, cual }) => (
                <Barra key={etapa.codigo} nombre={etapa.nombre} corto={etapa.corto} nota={p.notas[cual] ?? null} />
              ))}
            </div>
            <div className={e.lectura}>
              {escribiendo ? (
                <span className={e.barrita} />
              ) : (
                <Linea texto={informe.textos?.lineas[i] ?? (p.masFuerte && `${p.masFuerte.replace(/\.$/, '')}.`)} />
              )}
              {p.criticos.map((r) => (
                <Rojo key={r.texto}>{r.texto}</Rojo>
              ))}
              {p.requisitos.map((r) => (
                <Rojo key={r}>No cumple: {r}</Rojo>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function bajoLaNota(p: PersonaComparada, cual: number) {
  if (!p.completa) return p.etapasHechas
  return cual === 0 ? 'Primer lugar' : p.frente
}

function Barra({ nombre, corto, nota }: { nombre: string; corto: string; nota: number | null }) {
  return (
    <div role="img" aria-label={`${nombre}: ${nota ?? 'Aún sin nota'}`} title={nombre}>
      <span className={e.carril}>
        {nota == null ? (
          <i className={e.vacia} />
        ) : (
          <i style={{ height: `${nota}%` }}>
            <em>{nota}</em>
          </i>
        )}
      </span>
      <small>{corto}</small>
    </div>
  )
}

const Linea = ({ texto }: { texto: string | null }) => (texto ? <p className={e.linea}>{texto}</p> : null)

function Rojo({ children }: { children: ReactNode }) {
  return (
    <p className={e.critico}>
      <IconoAviso tamano={16} />
      <span>{children}</span>
    </p>
  )
}
