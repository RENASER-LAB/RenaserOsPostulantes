import { Hormiga } from './Hormiga'
import e from './Celebraciones.module.css'

function Destellos() {
  return (
    <g className={e.destellos} fill="#ff994d">
      <path d="M80 33q1 10 10 11-9 1-10 12-2-11-11-12 9-1 11-11M248 60q1 12 13 13-12 2-13 13-1-11-13-13 12-1 13-13" />
      <path fill="white" d="M220 21q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10M45 83q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9" />
      <path d="M64 71l-6-5m213 29 7-3M119 30l-3-6" fill="none" stroke="#4469da" strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

/** El sobre que la hormiga dejó en el buzón llega con su sello de recepción. */
export function SobreRecibido() {
  return (
    <>
      <path fill="none" stroke="#536dc4" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round"
        d="M-100 119C24 198 82 80 29 106C-15 128 27 177 127 128" />
      <g className={e.entrega}>
        <g transform="rotate(-7 158 128)">
          <g className={e.salto}><g transform="translate(113 30) scale(.82)"><Hormiga /></g></g>
          <rect x="90" y="94" width="137" height="87" rx="9" fill="#a7bffb" stroke="#809ee7" strokeWidth="1.5"/>
          <path fill="#eef4ff" d="M91 174 150 124Q158 117 167 124L226 174Q224 180 218 180H99Q93 180 91 174"/>
          <path fill="#617cd3" opacity=".38" d="M90 104 152 150Q158 154 165 150L227 104V101H90Z"/>
          <path fill="white" d="M90 102Q90 94 99 94H218Q227 94 227 102L165 143Q158 147 152 143Z"/>
          <g className={e.sello}>
            <circle cx="213" cy="161" r="25" fill="#fff"/>
            <circle cx="213" cy="161" r="21" fill="var(--activo)"/>
            <path d="m203 161 7 7 13-15" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          </g>
        </g>
      </g>
      <Destellos />
    </>
  )
}

export function Cumbre() {
  return (
    <>
      <path d="M-800 190 4 195 86 167 117 138 203 138 275 194 512 151 940 192V230H-800Z" fill="#506eca" />
      <path d="M-800 163 27 220 154 144 207 137 234 168 330 188 456 148 940 185V227H-800Z" fill="#213c95"/>
      <path d="M-800 177 28 220 131 180 200 155 175 181 255 221 455 167 940 213V230H-800Z" fill="var(--profundo)"/>
      <path d="M76 171 113 136 205 136 226 153 183 147 153 156 134 145Z" fill="#eff4ff"/>
      <path d="M134 145 182 144 153 156Z" fill="#becffc"/>
      <path d="M202 138V40" stroke="#0f2369" strokeWidth="4" strokeLinecap="round"/>
      <g className={e.banderin}>
        <path d="M204 44C230 32 237 61 271 45L259 69 271 85C244 100 228 73 204 84Z" fill="#ff8746"/>
        <path d="M204 44C230 32 237 61 271 45L266 55C242 66 226 44 204 52Z" fill="#ffc17a"/>
        <path d="m231 53 4 9 10 2-8 6 1 9-9-5-9 3 3-9-6-7 10-1Z" fill="#fff8e4"/>
      </g>
      <g transform="translate(95 69) scale(.86)"><Hormiga /></g>
      <Destellos />
    </>
  )
}
