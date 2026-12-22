import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { listarVacantes, misPostulaciones } from '@/api/portal'
import type { MiPostulacion, VacantePublica } from '@/api/tipos'
import { useSesion } from '@/app/Sesion'
import { esFinal, leTocaAlCandidatoEn } from '@/dominio/estados'
import { formatearFechaCorta } from '@/dominio/reloj'
import { rutas } from '@/rutas'
import { IconoFlechaDerecha, IconoVisto } from '@/ui/Iconos'
import { Horizonte } from '../vacantes/Horizonte'
import { Insignia } from '../vacantes/Insignia'
import { indexar, lineaDeLaTarjeta, normalizar, porFecha } from '../vacantes/busqueda'
import e from './Momentos.module.css'

export function Confirmacion({ proceso, verGuia }: { proceso?: MiPostulacion; verGuia?: () => void }) {
  const cerrado = proceso && esFinal(proceso.estado)
  return (
    <Horizonte variante="resultado" escena={cerrado ? 'puesto' : 'enviada'}>
      <div className={e.mensaje}>
        <div role="status">
          <h1>Postulación enviada</h1>
          {proceso && <p className={e.puesto}>{proceso.vacante}{proceso.empresa && ' · ' + proceso.empresa}</p>}
          <p className={e.texto}>
            {cerrado ? 'Este proceso ya terminó. Puedes consultar el resultado en el detalle.'
              : proceso && leTocaAlCandidatoEn(proceso) ? 'Ya tienes un paso pendiente. Revisa qué sigue en tu proceso.'
              : 'Aquí podrás consultar el avance de tu postulación.'}
          </p>
        </div>
        <div className={e.acciones}>
          {proceso && <Link to={rutas.proceso(proceso.uuid)} className={e.primario}>
            {cerrado ? 'Ver resultado' : 'Seguir mi postulación'} <IconoFlechaDerecha tamano={18} />
          </Link>}
          {verGuia && <button className={e.enlace} onClick={verGuia} type="button">Cómo recibir avisos</button>}
        </div>
      </div>
    </Horizonte>
  )
}

function Bienvenida() {
  const { saludo } = useSesion()
  return <h1>¡Felicidades{saludo && <>, <span>{saludo}</span></>}!</h1>
}

export function Resultado({ proceso, volver }: { proceso: MiPostulacion; volver: ReactNode }) {
  const contrato = proceso.estado === 'CONTRATADO'
  const equipo = proceso.empresa?.trim()
  const puntoFinal = /[.!?]$/.test(equipo || proceso.vacante.trim()) ? '' : '.'
  return (
    <Horizonte variante="resultado" escena={contrato ? 'cumbre' : 'explorar'}>
      <div className={e.mensaje}>
        {volver}
        {contrato ? <Bienvenida /> : <h1>Gracias por participar</h1>}
        <p className={e.puesto}>
          {contrato ? 'Te contrataron para el puesto de ' : 'Tu postulación a '}
          <strong>{proceso.vacante}</strong>
          {equipo && <> en <strong>{equipo}</strong></>}
          {contrato ? puntoFinal : ' no continúa en esta ocasión.'}
        </p>
        <p className={e.texto}>
          {contrato ? 'El equipo te indicará los próximos pasos para tu incorporación.'
            : 'Puedes seguir explorando otros puestos y postular cuando quieras.'}
        </p>
        <p className={e.fecha}><IconoVisto tamano={16} /> Postulaste el {formatearFechaCorta(proceso.creadoEn)}</p>
      </div>
    </Horizonte>
  )
}

// El resumen del proceso no trae el id de la vacante. Excluimos también los
// anuncios con el mismo puesto y empresa que una postulación anterior.
function clave(empresa: string, puesto: string) {
  return JSON.stringify([normalizar(empresa), normalizar(puesto)])
}

export function otrasVacantes(vacantes: VacantePublica[], procesos: MiPostulacion[]) {
  const vistas = new Set(procesos.map(p => clave(p.empresa, p.vacante)))
  const disponibles: VacantePublica[] = []
  for (const { vacante } of indexar(vacantes).sort(porFecha)) {
    const id = clave(vacante.nombreEmpresa, vacante.titulo)
    if (vistas.has(id)) continue
    vistas.add(id)
    disponibles.push(vacante)
    if (disponibles.length === 3) break
  }
  return disponibles
}

export function Oportunidades({ actual }: { actual: MiPostulacion }) {
  const vacantes = useQuery({ queryKey: ['vacantes'], queryFn: listarVacantes })
  const procesos = useQuery({ queryKey: ['postulaciones'], queryFn: misPostulaciones })
  const buscando = vacantes.isPending || procesos.isPending
  const otras = Array.isArray(vacantes.data) && Array.isArray(procesos.data)
    ? otrasVacantes(vacantes.data, [actual, ...procesos.data]) : []
  return (
    <section className={e.otras} aria-busy={buscando} aria-labelledby="otras-oportunidades">
      <div className={e.encabezado}>
        <h2 id="otras-oportunidades">{buscando || otras.length ? 'Otras oportunidades' : 'Sigue buscando'}</h2>
        <Link className={e.enlace} to={rutas.vacantes()}>Ver todas las vacantes <IconoFlechaDerecha tamano={17} /></Link>
      </div>
      {buscando && <div className={e.cargando} aria-hidden="true" />}
      {otras.length > 0 && (
        <ul className={e.lista} role="list">
          {otras.map(v => (
            <li key={v.id}>
              <Link className={e.oportunidad} to={rutas.vacante(v.id)}>
                <Insignia empresa={v.nombreEmpresa} logo={v.empresa?.logo} />
                <span>
                  <span className={e.empresa}>{v.nombreEmpresa}</span>
                  <strong>{v.titulo}</strong>
                  {lineaDeLaTarjeta(v)}
                </span>
                <IconoFlechaDerecha tamano={18} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
