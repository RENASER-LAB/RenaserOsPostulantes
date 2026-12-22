import { Hormiga } from './Hormiga'
import e from './Despegue.module.css'

/** El ascenso inicial termina sobre la ruta continua, sin reiniciar el planeo. */
export function Vuelo() {
  return (
    <div className={e.travesia}>
      <div className={e.ascenso}>
        <div className={e.planeador}>
          <Avion />
        </div>
      </div>
    </div>
  )
}

function Avion() {
  return (
    <svg aria-hidden="true" viewBox="0 0 350 220" focusable="false">
      <defs>
        <linearGradient id="br-papel" x2=".23" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".48" stopColor="#f5f8ff" />
          <stop offset="1" stopColor="var(--hoja)" />
        </linearGradient>
        <linearGradient id="br-pliegue" x2=".8" y2=".32">
          <stop stopColor="var(--sombra)" />
          <stop offset=".58" stopColor="var(--trama)" />
          <stop offset="1" stopColor="var(--vivo)" />
        </linearGradient>
        <linearGradient id="br-dorso" x2=".27" y2=".85">
          <stop stopColor="white" />
          <stop offset=".72" stopColor="var(--hoja)" />
          <stop offset="1" stopColor="var(--vivo)" />
        </linearGradient>
        <linearGradient id="br-estela">
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset=".65" stopColor="#fff" stopOpacity=".65" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
      </defs>
      <g className={e.estela} fill="url(#br-estela)">
        <path d="M-576 117 Q-283 304 11 192 Q-279 287-576 117" />
        <path d="M-434 230 Q-218 296 11 192 Q-204 286-434 230" opacity=".82" />
      </g>
      <path fill="url(#br-estela)" opacity=".76" d="M-312 101 Q-132 127 17 86 Q-132 121-312 101" />
      <g>
        <path fill="url(#br-dorso)" d="M16 86 345 84 110 123Z"/>
        <path stroke="#fff" strokeWidth="1.5" d="M16 86 345 84"/>
        <path fill="url(#br-pliegue)" d="M16 86 104 102 345 84 110 123Z"/>
        <path fill="url(#br-pliegue)" d="M110 123 345 84 133 211 98 159Z"/>
        <path fill="var(--sombra)" opacity=".38" d="M103 165 345 84 119 178Z" />
        <path fill="var(--sombra)" d="M133 211 158 144 83 161Z" />
        <path fill="url(#br-papel)" d="M5 194 110 123 345 84Z" />
        <path fill="white" opacity=".65" d="M5 194 110 123 345 84 118 132Z" />
        <path fill="var(--trama)" d="M5 194 37 172 41 183Z" />
        <path fill="var(--trama)" d="M46 166 51 163 56 177 51 179Z" />
        <path fill="none" stroke="#fff" strokeWidth="1.5" d="M5 194 110 123 345 84" />
        <g transform="translate(118 122) rotate(-9.4)">
          <ellipse cx="53" cy="2" rx="58" ry="3.6" fill="var(--sombra)" opacity=".2" />
          <g transform="translate(-2 -78)">
            <Hormiga />
          </g>
        </g>
      </g>
    </svg>
  )
}
