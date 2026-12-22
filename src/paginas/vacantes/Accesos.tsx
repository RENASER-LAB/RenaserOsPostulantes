import { Hormiga } from './Hormiga'
import e from './Horizonte.module.css'

function Destello({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path fill="#ffab58" d="M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10" />
      <circle fill="#fff" r="2" />
    </g>
  )
}

function Terraza() {
  return (
    <>
      <path fill="#5771c0" d="M-800 210 89 144H270L940 211V240H-800Z" />
      <path fill="#2c49a2" d="M-800 187 65 163 113 171 142 167 261 172 940 144V234H-800Z" />
      <path fill="#162f86" d="M-800 155Q-24 145 75 197T299 188Q415 145 940 157V225H-800Z" />
      <path fill="#091963" d="M-800 203Q25 156 105 230H-800M940 182Q319 178 260 226H940" />
      <path fill="#9aafed" d="M85 145H264L302 149H54Z" />
      <g fill="#213c91">
        <path d="M53 166q-17-2-29-22q20 4 29 22m-1 0q-20-28-12-48q14 19 12 48m1 2q-4-26 16-40q2 19-16 40" />
        <path d="M260 174q-2-34 10-44q4 20-10 44m2 0q7-25 29-27q-2 16-29 27m-4 0q-17-9-20-25q18 7 20 25"/>
      </g>
      <path fill="#ffa457" d="M63 175q10-11 21-8q-7 9-21 8m4 4q-1-12-12-14q2 12 12 14m188 7q2-11 15-10q-4 10-15 10"/>
      <path stroke="#809ae0" strokeWidth="1.4" fill="none" d="M39 122l10 36m17-24-11 24m227-5-16 15"/>
    </>
  )
}

/** La puerta gira desde la bisagra derecha al acercarse al botón. */
export function Puerta() {
  return (
    <>
      <Terraza />
      <path fill="#dfe6ff" d="M151 144H216C183 163 88 180 224 197Q309 207 326 224H161C211 211 52 198 85 173Q94 163 151 144" />
      <path fill="#fff4ce" d="M151 144H215Q189 154 159 161L100 166Z"/>
      <path fill="#0b247d" d="M152 145V74a39 39 0 0 1 78 0V145Z" />
      <path fill="#435ec0" d="M144 145V74a39 39 0 0 1 78 0V145Z" />
      <path fill="#869dfa" d="M144 145V74a39 39 0 0 1 51-37Q148 36 148 78V145Z" />
      <path fill="#fffdf1" d="M155 145V74a28 28 0 0 1 56 0V145Z"/>
      <path fill="#ffdfa3" d="M155 145V103L171 89 188 110 211 94V145Z" />
      <path fill="#ffbb79" d="M155 145V125L178 111 192 120 211 106V145Z"/>
      <path fill="#fff4ce" d="M155 145Q206 123 180 121Q215 122 178 145Z" />
      <g className={e.hojaPuerta}>
        <path fill="#04145d" d="M213 48Q243 18 247 58V156L213 145Z"/>
        <path fill="#1b399e" d="M213 48Q240 19 243 58V155L213 145Z"/>
        <path fill="#4666d4" d="M217 56Q233 36 238 59V136L217 131Z"/>
        <path fill="#2d4bb3" d="M217 75 238 59V83L217 99ZM217 106 238 90V98L217 114Z" />
        <circle cx="236" cy="102" r="4" fill="#122662"/>
        <circle cx="234" cy="101" r="3.3" fill="#ffa453"/>
        <circle cx="233" cy="100" r="1.6" fill="#ffeead"/>
      </g>
      <ellipse cx="110" cy="151" rx="38" ry="3.5" fill="#183691" opacity=".57" />
      <g transform="translate(72 98) scale(.66)"><Hormiga /></g>
      <Destello x={124} y={65} />
      <Destello x={112} y={79} k={.54} />
      <Destello x={255} y={36} k={.62} />
    </>
  )
}

export function Oficina() {
  return (
    <>
      <Terraza />
      <path fill="#cad6ff" d="M144 145H226L141 220H-15Z" />
      <path fill="#0d2373" d="M144 33 209 21 249 47V147H144Z" />
      <path fill="#3552b1" d="M144 33 209 21V147H144Z" />
      <path fill="#819ef1" d="M144 33 209 21V27L144 39Z" />
      <path fill="#7495ed" d="M150 45 201 36V94L150 97Z" />
      <path fill="#b5caff" d="M150 45 200 36 150 88ZM156 96 201 49V64L172 95Z" />
      <path fill="none" stroke="#3651ab" strokeWidth="3.5" d="M149 63 204 55M149 81 204 74M166 39V99M184 36V98" />
      <path fill="none" stroke="#506ecd" strokeWidth="6" d="M217 44V94M228 51V95M239 58V95" />
      <path fill="#172f88" d="M124 98 211 93 264 109V147H124Z" />
      <path fill="#5472cf" d="M124 98 211 93V147H124Z" />
      <path fill="#d3ddff" d="M119 98 212 92 265 108 210 101 119 106Z" />
      <path fill="#122875" d="M146 113 189 111V147H146Z"/>
      <path fill="#ffc381" d="M150 117 185 115V146H150Z"/>
      <path className={e.luzOficina} fill="#fff7ca" d="M150 117 185 115V125L162 146H150Z"/>
      <path stroke="#203987" strokeWidth="3" d="M168 115V147"/>
      <path fill="#92b2ff" d="M221 114 252 119V136L221 134Z" />
      <path stroke="#172f88" strokeWidth="3" d="M231 113V137M242 115V137" />
      <path fill="#e5edff" d="M138 145H199V149H138ZM131 151H205V155H131Z"/>
      <g transform="translate(64 98) scale(.72)"><Hormiga /></g>
      <g transform="translate(107 132) rotate(-7)">
        <rect x="8" y="-5" width="10" height="8" rx="2.5" stroke="#182a72" strokeWidth="2" fill="none" />
        <rect width="27" height="21" rx="3" fill="#df672d"/>
        <rect width="26" height="12" rx="3" fill="#ffaa57"/>
        <path fill="#fff5d4" d="M11 9H16V15H11Z"/>
      </g>
      <Destello x={114} y={60} k={.83} />
      <Destello x={101} y={73} k={.5} />
    </>
  )
}

export function Llave() {
  return (
    <>
      <Terraza />
      <ellipse cx="194" cy="150" rx="52" ry="5" fill="#142a83" opacity=".46" />
      <g className={e.arcoCandado}>
        <path stroke="#182d89" strokeWidth="14" d="M168 82V67a26 26 0 0 1 52 0V110" fill="none"/>
        <path stroke="#94afff" strokeWidth="6" d="M166 82V66a26 26 0 0 1 52 0V110" fill="none"/>
      </g>
      <rect x="148" y="81" width="94" height="68" rx="13" fill="#091c73" />
      <rect x="144" y="81" width="90" height="68" rx="13" fill="#344fb6" />
      <path fill="#7896f0" d="M144 114V94Q144 81 157 81H221Q234 81 234 94L144 137Z" />
      <path fill="#fdf6d8" d="M184 118A9 9 0 1 1 194 118L197 132H181Z" />
      <g transform="translate(49 104) scale(.69)"><Hormiga /></g>
      <g transform="translate(126 130) rotate(-20)" fill="#ff9a45">
        <path d="M-3-6H47V10H39V5H34V11H27V5H-3Z"/>
        <path d="M0-6H47V-2H0Z" fill="#ffdf90" />
        <circle r="13" stroke="#ff9a45" strokeWidth="8" fill="none"/>
        <path d="M-14 0a14 14 0 0 1 27-5" stroke="#ffdf90" strokeWidth="4" fill="none"/>
      </g>
      <Destello x={129} y={63} />
      <Destello x={114} y={79} k={.52} />
    </>
  )
}
