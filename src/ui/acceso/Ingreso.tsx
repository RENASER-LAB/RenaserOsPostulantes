import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { textoDeDemasiadosIntentos } from '@/api/demasiadosIntentos'
import { Campo } from '@/ui/campos/Campo'
import { enfocarPrimerCampoConError } from '@/ui/campos/enfocarSinTapar'
import { IconoAviso, IconoFlechaDerecha } from '@/ui/Iconos'
import { AvisoClaveCambiada } from '@/ui/recuperacion/AvisoClaveCambiada'
import { EsquemaCorreo } from '@/ui/recuperacion/reglas'
import e from './Acceso.module.css'

const datos = EsquemaCorreo.extend({
  contrasena: z.string().min(1, 'Escribe tu contraseña.'),
})
type Credenciales = z.infer<typeof datos>
type Errores = Partial<Record<keyof Credenciales, string>>

interface Props {
  entrar: (datos: Credenciales) => Promise<void>
  recuperar: string
  titulo: ReactNode
  bajada?: string
  registro?: string
  ocupado?: boolean
  extra?: (entrando: boolean) => ReactNode
}

/** Cada portal conserva su sesión, la ruta de recuperación y el destino tras entrar. */
export function Ingreso({ entrar, recuperar, titulo, bajada, registro, ocupado, extra }: Props) {
  const [campos, guardar] = useState({ correo: '', contrasena: '' })
  const [errores, marcar] = useState<Errores>({})
  const [fallo, avisar] = useState<string | null>(null)
  const [entrando, cambiarEstado] = useState(false)
  const enCurso = useRef(false)

  function escribir(campo: keyof Credenciales, valor: string) {
    guardar((v) => ({ ...v, [campo]: valor }))
    if (errores[campo]) marcar((e) => ({ ...e, [campo]: undefined }))
    avisar(null)
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (enCurso.current || ocupado) return
    avisar(null)
    const revision = datos.safeParse(campos)
    if (!revision.success) {
      const pendientes: Errores = {}
      for (const problema of revision.error.issues) {
        const campo = problema.path[0]
        if (campo === 'correo' || campo === 'contrasena') pendientes[campo] ??= problema.message
      }
      marcar(pendientes)
      requestAnimationFrame(() => enfocarPrimerCampoConError())
      return
    }
    marcar({})
    enCurso.current = true
    cambiarEstado(true)
    try {
      await entrar(revision.data)
    } catch (causa) {
      avisar(textoDeDemasiadosIntentos(causa) ??
        (causa instanceof Error ? causa.message : 'No pudimos entrar. Vuelve a intentarlo en un momento.'))
    } finally {
      enCurso.current = false
      cambiarEstado(false)
    }
  }

  return (
    <div>
      <div className={e.tarjeta}>
        <h1>{titulo}</h1>
        {bajada && <p className={e.bajada}>{bajada}</p>}
        <AvisoClaveCambiada />
        {fallo && <p className={e.fallo} role="alert"><IconoAviso tamano={18} />{fallo}</p>}
        <form className={e.formulario} onSubmit={enviar} noValidate aria-busy={entrando}>
          <Campo
            etiqueta="Correo"
            type="email"
            name="correo"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={registro ? 'tu@correo.com' : 'tu@empresa.com'}
            value={campos.correo}
            readOnly={entrando}
            onChange={(ev) => escribir('correo', ev.target.value)}
            error={errores.correo}
          />
          <div>
            <Campo
              etiqueta="Contraseña"
              type="password"
              name="contrasena"
              autoComplete="current-password"
              value={campos.contrasena}
              readOnly={entrando}
              onChange={(ev) => escribir('contrasena', ev.target.value)}
              error={errores.contrasena}
            />
            <div className={e.recuperar}>
              <Link to={recuperar}>¿Olvidaste tu contraseña?</Link>
            </div>
          </div>
          <button className={e.enviar} type="submit" disabled={entrando || ocupado} data-ingreso="">
            {entrando ? 'Entrando…' : registro ? 'Entrar' : 'Entrar al panel'}
            <IconoFlechaDerecha tamano={19} />
          </button>
        </form>
        {registro && (
          <p className={e.pie}>
            ¿Aún no tienes cuenta? <Link to={registro}>Crear cuenta</Link>
          </p>
        )}
        {extra?.(entrando)}
      </div>
    </div>
  )
}
