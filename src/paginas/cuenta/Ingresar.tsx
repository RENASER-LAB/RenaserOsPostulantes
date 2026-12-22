import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSesion } from '@/app/Sesion'
import { rutas } from '@/rutas'
import { Ingreso } from '@/ui/acceso/Ingreso'
import e from '@/ui/acceso/Acceso.module.css'

export function Ingresar() {
  const { entrar } = useSesion()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const vacante = params.get('vacante') || undefined

  return (
    <Ingreso
      titulo={<>Entra a <span className={e.acento}>tu cuenta</span></>}
      bajada={vacante ? 'Inicia sesión para continuar con tu postulación.' : 'Consulta el avance de tus postulaciones.'}
      recuperar={rutas.clave(vacante)}
      registro={rutas.registro(vacante)}
      entrar={async (datos) => {
        await entrar(datos)
        navegar(vacante ? rutas.postular(vacante) : rutas.procesos())
      }}
    />
  )
}
