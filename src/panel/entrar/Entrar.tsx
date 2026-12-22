import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { textoDeDemasiadosIntentos } from '@/api/demasiadosIntentos'
import { rutas } from '@/rutas'
import { Campo } from '@/ui/campos/Campo'
import { Ingreso } from '@/ui/acceso/Ingreso'
import e from '@/ui/acceso/Acceso.module.css'
import { useSesionPanel } from '../Sesion'
import { useTituloDelPanel } from '../titulo'
import estilos from './Entrar.module.css'

export function EntrarPanel() {
  useTituloDelPanel('Entrar al panel')
  const { entrar, entrarConIdDeDesarrollo } = useSesionPanel()
  const navegar = useNavigate()
  const [desarrollo, setDesarrollo] = useState(false)
  const [id, setId] = useState('')
  const [fallo, setFallo] = useState<string | null>(null)

  function abrirPanel() {
    navegar(rutas.adminVacantes(), { replace: true })
  }

  async function entrarEnDesarrollo(evento: FormEvent) {
    evento.preventDefault()
    if (desarrollo) return
    if (!id.trim()) {
      setFallo('Escribe el identificador de desarrollo.')
      return
    }
    setFallo(null)
    setDesarrollo(true)
    try {
      await entrarConIdDeDesarrollo(id.trim())
      abrirPanel()
    } catch (causa) {
      setFallo(textoDeDemasiadosIntentos(causa) ??
        (causa instanceof Error ? causa.message : 'No pudimos entrar.'))
    } finally {
      setDesarrollo(false)
    }
  }

  return (
    <Ingreso
      titulo={<>Panel de <span className={e.acento}>empresas</span></>}
      recuperar={rutas.adminClave()}
      entrar={async (datos) => {
        await entrar(datos)
        abrirPanel()
      }}
      ocupado={desarrollo}
      // Vite elimina esta entrada del paquete de producción. El equipo accede por invitación.
      extra={import.meta.env.DEV || import.meta.env.VITE_PUERTA_DESARROLLO === '1' ? (entrando) => (
        <details className={estilos.desarrollo}>
          <summary className={estilos.resumenDesarrollo}>Entrar con un id de desarrollo</summary>
          <form className={estilos.formularioDesarrollo} onSubmit={entrarEnDesarrollo} noValidate>
            <Campo
              etiqueta="Identificador de RENASER OS"
              ayuda="Es texto, no un número. En la base local suele existir «andy-dev»."
              type="text"
              value={id}
              onChange={(ev) => { setId(ev.target.value); setFallo(null) }}
              error={fallo ?? undefined}
              disabled={entrando || desarrollo}
            />
            <button className={estilos.secundario} type="submit" disabled={entrando || desarrollo}>
              {desarrollo ? 'Entrando…' : 'Entrar como desarrollo'}
            </button>
          </form>
        </details>
      ) : undefined}
    />
  )
}
