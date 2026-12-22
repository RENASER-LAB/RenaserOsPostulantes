import { useId } from 'react'

/** Tres recortes del mismo paisaje de papel. Son fondos, no fotos de una sede. */
export function Panorama({ vista }: { vista: number }) {
  const id = useId()
  const sol = [278, 207, 120][vista] ?? 278
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 360 108" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="var(--cielo-alto)" />
          <stop offset=".85" stopColor="var(--horizonte)" />
        </linearGradient>
        <linearGradient id={id + '-sol'} x2="0" y2="1">
          <stop stopColor="#fffef7" />
          <stop offset="1" stopColor="#ffdfa7" />
        </linearGradient>
        <path id={id + '-pino'} d="M-6 0 -3 -7 -5 -7 -2 -13 -3 -13 0 -23 3 -13 2 -13 5 -7 3 -7 6 0Z" />
        <path id={id + '-ave'} d="M-7 -1 Q-2 -1 0 2 Q3 -3 8 -3 Q3 -1 0 4 Q-3 0 -7 -1" />
      </defs>
      <path fill={`url(#${id})`} d="M0 0H360V108H0Z"/>
      <circle cx={sol} cy="59" r="38" fill="#fff9e8" opacity=".19" />
      <circle cx={sol} cy="59" r="29" fill={`url(#${id}-sol)`} />
      <g fill="white" opacity=".64">
        <path d="M-5 40Q9 23 26 28C36 5 65 11 68 29Q84 23 98 40Z"/>
        <path d="M230 25Q237 17 246 20Q256 4 270 18Q283 16 288 25Z" transform={vista === 2 ? 'translate(58 9)' : undefined}/>
        <path d="M137 50Q146 41 155 44Q165 30 178 46Q191 43 197 50Z"/>
      </g>
      <g fill="var(--tinte)" opacity=".8" transform={`translate(${sol - 40} 29)`}>
        <use href={'#' + id + '-ave'} />
        <use href={'#' + id + '-ave'} transform="translate(-16 8) scale(.7)"/>
        <use href={'#' + id + '-ave'} transform="translate(9 12) scale(.5)"/>
      </g>
      {vista === 0 && (
        <>
          <path fill="#bdc9eb" d="M0 84 39 56 66 71 117 37 182 83 207 67 232 77 292 57 315 70 360 48V108H0Z" />
          <path fill="#899fda" d="M0 81 72 47 103 72 124 61 172 96 224 70 239 76 317 31 360 63V108H0Z"/>
          <path fill="#617dc0" d="M317 31 301 60 320 55 308 78 360 90V63Z M72 47 66 70 90 84 111 81Z"/>
          <path fill="white" d="M274 56 317 31 348 54 325 47 316 52 307 46 293 55 295 48Z M50 57 72 47 91 62 73 56 69 61 68 55Z M92 54 117 37 144 56 123 48 122 52 113 47Z"/>
          <path fill="#4261ac" d="M0 65 75 86 125 79 177 99 228 89 277 77 294 81 360 59V108H0Z"/>
        </>
      )}
      {vista === 1 && (
        <>
          <path fill="#bfbbe0" d="M0 60 57 40 135 70 171 55 228 82 295 54 332 64 360 43V108H0Z"/>
          <path fill="#918fc7" d="M0 57 80 81 131 63 178 80 211 90 302 68 360 77V108H0Z"/>
          <g fill="#6c71b1">
            <path d="M0 88H38V58H54V69H77V42H90V66H98V55H116V83H146V75H158V92H225V69H238V61H252V80H266V50H276V35H290V78H300V58H318V70H360V108H0Z"/>
            <path fill="#434e96" d="M83 42H90V84H83Z M107 55H116V90H107Z M282 35H290V90H282Z M312 58H318V87H312Z"/>
            <path stroke="#fff1c6" strokeWidth="2" strokeDasharray="2 4" d="M80 48V73 M103 61V80 M279 42V74 M244 66V75 M305 62V84" />
          </g>
          <path fill="#445395" d="M0 70Q68 71 138 93Q223 102 360 65V108H0Z"/>
        </>
      )}
      {vista === 2 && (
        <>
          <path fill="#96c2dc" d="M0 77 35 43 65 62 94 50 126 71 172 52 209 67 261 39 293 60 340 37 360 54V108H0Z"/>
          <path fill="#669bc5" d="M0 52 65 60 127 78 165 61 209 83 232 63 283 49 360 79V108H0Z"/>
          <path fill="#bedeee" d="M0 79H360V108H0Z" />
          <path fill="#fff8df" d="M94 81H147L112 83 141 84 91 85 130 87 84 90H165L102 93Z"/>
          <path fill="#4571a5" d="M0 63Q60 62 123 79H0Z M360 45Q308 64 247 68L197 83H360Z"/>
          <path stroke="#f3ffff" d="M165 87H201 M47 85H76 M168 94H220 M133 98H155"/>
        </>
      )}
      <g fill="var(--tinte)">
        <path d="M0 78Q22 70 88 94T183 112Q228 96 275 94T360 73V108H0Z"/>
        <use href={'#' + id + '-pino'} transform="translate(23 81) scale(.7)" />
        <use href={'#' + id + '-pino'} transform="translate(31 83)" />
        <use href={'#' + id + '-pino'} transform="translate(38 84) scale(.6)" />
        <use href={'#' + id + '-pino'} transform="translate(302 94) scale(.76)" />
        <use href={'#' + id + '-pino'} transform="translate(321 91) scale(.9)" />
        <use href={'#' + id + '-pino'} transform="translate(332 88) scale(1.3)" />
        <use href={'#' + id + '-pino'} transform="translate(339 86) scale(.68)" />
      </g>
    </svg>
  )
}

/** Pequeñas piezas de papel con el mismo pliegue y la misma luz del avión. */
export function Papel({ figura }: { figura: 'perfil' | 'proposito' | 'equipo' }) {
  const id = useId()
  return (
    <svg width="126" height="100" viewBox="0 0 126 100" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1=".3" y1="0" x2=".8" y2="1">
          <stop stopColor="#798ff5" />
          <stop offset="1" stopColor="#112996" />
        </linearGradient>
      </defs>
      <ellipse cx="64" cy="89" rx="44" ry="6" fill="#e6ebff"/>
      <circle cx="59" cy="46" r="42" fill="#eff4ff" />
      {figura === 'perfil' && (
        <>
          <rect x="25" y="16" width="53" height="66" rx="7" fill={`url(#${id})`} transform="rotate(-14 51 49)"/>
          <g transform="rotate(8 68 48)">
            <path d="M42 16Q42 10 48 10H82L96 24V75Q96 81 90 81H48Q42 81 42 75Z" fill="white" stroke="#b6c6f9" strokeWidth="1.5"/>
            <path d="M82 10V24H96" fill="#cdd9ff"/>
            <circle cx="58" cy="30" r="5" fill="#748bd4"/>
            <path d="M50 42Q51 35 58 35T66 42" fill="#748bd4"/>
            <path d="M52 51H85M52 59H79M52 67H65" stroke="#bfcef8" strokeLinecap="round" strokeWidth="3.5"/>
          </g>
          <circle cx="91" cy="70" r="17" fill="#fff" />
          <circle cx="91" cy="70" r="15" fill="#102788" />
          <path d="m84 70 5 5 9-10" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"/>
        </>
      )}
      {figura === 'proposito' && (
        <>
          <path d="M12 72C31 76 56 70 66 52M22 54Q40 51 45 34" stroke="#a1b5ef" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="2 6"/>
          <g transform="translate(8 18) rotate(-9 30 19)">
            <path d="M4 12 62 2 35 38 26 23Z" fill="#b4c7ff"/>
            <path d="M26 23 62 2 33 27 25 32Z" fill="#637ed4"/>
            <path d="M4 12 62 2 26 23Z" fill="#fff" stroke="#bbcaff" strokeLinejoin="round" strokeWidth="1.5"/>
          </g>
          <path d="M31 49 107 32 74 85 60 64Z" fill={`url(#${id})`}/>
          <path d="M31 49 107 32 60 64Z" fill="#90a8f2"/>
          <path d="M60 64 107 32 65 70 54 78Z" fill="#102788"/>
          <path d="M55 61 107 32 60 64 54 78Z" fill="#fff"/>
        </>
      )}
      {figura === 'equipo' && (
        <>
          <path d="M30 20H73Q84 20 84 31V54Q84 64 73 64H42L27 76V64Q17 64 17 53V31Q17 20 30 20Z" fill="white" stroke="#c7d6ff" strokeWidth="2"/>
          <path d="M31 36H63M31 46H47" stroke="#9daff0" strokeLinecap="round" strokeWidth="4"/>
          <path d="M61 38H99Q110 38 110 49V68Q110 79 99 79V89L85 79H61Q50 79 50 68V49Q50 38 61 38Z" fill={`url(#${id})`}/>
          <path d="M50 61V49Q50 38 61 38H98Z" fill="white" opacity=".16"/>
          <path d="M70 58 77 65 91 51" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        </>
      )}
      <path fill="#ffb16c" d="M103 12Q103 22 112 22Q103 22 103 32Q103 22 94 22Q103 22 103 12Z" />
    </svg>
  )
}
