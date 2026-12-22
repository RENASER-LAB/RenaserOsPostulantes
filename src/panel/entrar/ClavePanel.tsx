/**
 * La contraseña olvidada del panel: pedir el enlace para elegir una nueva.
 *
 * Es el mismo formulario del portal (`ui/recuperacion/PedirEnlace`) sin la
 * línea de talento: el equipo no escribe a talento, y quien no recibe el
 * correo —o tiene la cuenta desactivada— sigue teniendo la salida de siempre,
 * que su administrador lo invite de nuevo.
 *
 * Si el correo tiene cuenta en más de una empresa llega un enlace por cada
 * una, y cada correo dice de qué empresa es. La pantalla no lo sabe ni lo dice:
 * decirlo sería contar que la cuenta existe.
 */

import { Link } from 'react-router-dom'
import { pedirRecuperacionPanel } from '@/panel/api/panel'
import { rutas } from '@/rutas'
import { PedirEnlace } from '@/ui/recuperacion/PedirEnlace'
import { useTituloDelPanel } from '../titulo'
import { IconoFlechaDerecha } from '@/ui/Iconos'
import estilos from '@/ui/acceso/Acceso.module.css'

export function ClavePanel() {
  useTituloDelPanel('Recuperar la contraseña')

  return (
    <div>
      <div className={estilos.tarjeta}>
        <Link className={estilos.volver} to={rutas.adminEntrar()}>
          <IconoFlechaDerecha tamano={17} /> Volver a entrar
        </Link>
        <PedirEnlace
          pedir={pedirRecuperacionPanel}
          titulo={<>Recupera el acceso <span className={estilos.acento}>al panel</span></>}
          bajada="Escribe el correo de tu empresa para recibir un enlace y elegir una contraseña nueva."
          alternativa={
            <p className={estilos.ayuda}>
              Si el correo no llega, espera un minuto y vuelve a pedirlo. También puedes
              pedirle a quien administra tu equipo que te invite de nuevo.
            </p>
          }
        />
      </div>
    </div>
  )
}
