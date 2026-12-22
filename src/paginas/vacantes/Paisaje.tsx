import type { ReactNode } from 'react'
import e from './Despegue.module.css'

/** Cada franja se repite justo al terminar, sin reiniciar el resto del paisaje. */
function Franja({ nombre, clase, children }: { nombre: string, clase: string | undefined, children: ReactNode }) {
  return (
    <svg className={clase} viewBox="0 0 2880 500" preserveAspectRatio="none" focusable="false">
      <g id={nombre}>{children}</g>
      <use href={'#' + nombre} x="1440" />
    </svg>
  )
}

function Nubes() {
  return (
    <>
      <svg width="0" height="0" focusable="false">
        <defs>
          <linearGradient id="br-niebla" x2="0" y2="1">
            <stop stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="br-vapor" cx=".38" cy=".03" r=".93">
            <stop stopColor="#fffdfc"/>
            <stop offset=".3" stopColor="#fff" />
            <stop offset=".78" stopColor="var(--bruma)" />
            <stop offset="1" stopColor="var(--hoja)" />
          </radialGradient>
          <path id="br-nube" d="M0 105 Q15 72 58 79 A52 52 0 0 1 120 45 C150 -18 236 -11 247 51 Q310 37 327 84 Q362 77 386 105Z" />
          <g id="br-mar">
            <path fill="url(#br-vapor)" d="M0 152Q12 108 64 118 A47 47 0 0 1 126 84 A72 72 0 0 1 264 61 A48 48 0 0 1 327 96 Q410 86 429 152Z" />
            <path fill="url(#br-vapor)" d="M185 181 A42 42 0 0 1 243 141 A49 49 0 0 1 313 110 A71 71 0 0 1 450 128 A46 46 0 0 1 514 182Z" />
          </g>
        </defs>
      </svg>
      <div className={e.cirros}>
        <svg viewBox="0 0 386 106"><use href="#br-nube" fill="url(#br-niebla)" /></svg>
        <svg viewBox="0 0 386 106"><use href="#br-nube" fill="url(#br-niebla)" /></svg>
        <svg viewBox="0 0 386 106"><use href="#br-nube" fill="url(#br-niebla)" /></svg>
      </div>
    </>
  )
}

/** Una pequeña formación en la distancia, por encima de las cumbres. */
function Aves() {
  return (
    <svg className={e.aves} viewBox="0 0 170 68" focusable="false">
      {['translate(4 29) scale(.72)', 'translate(61 10)', 'translate(101 52) scale(.6)'].map(trazo => (
        <g key={trazo} transform={trazo}>
          <path d="M0 0 Q13 -1 21 9 Q27 -2 45 -5 Q30 1 22 15 Q15 5 0 0" />
        </g>
      ))}
    </svg>
  )
}

function Cordillera() {
  return (
    <svg className={e.andes} viewBox="0 0 1440 500" preserveAspectRatio="none" focusable="false">
      <defs>
        <linearGradient id="br-lejos" x2=".06" y2=".87">
          <stop stopColor="var(--lejos)" />
          <stop offset="1" stopColor="var(--bruma)"/>
        </linearGradient>
        <linearGradient id="br-sol" x2=".26" y2=".94">
          <stop stopColor="#fff9f0"/>
          <stop offset=".24" stopColor="var(--hoja)" />
          <stop offset=".93" stopColor="var(--lejos)" />
        </linearGradient>
        <g id="br-nevado">
          <path fill="url(#br-lejos)" d="M-334 320 -201 180 -154 155 -42 51 -13 15 Q0 -4 10 6 L36 39 65 56 120 118 156 139 204 190 380 320Z" />
          <path fill="url(#br-sol)" d="M10 6 -4 53 20 98 1 104 59 168 22 152 32 183 -71 320 -334 320 -201 180 -154 155 -42 51 -13 15 Q0 -4 10 6Z" />
          <path fill="var(--bruma)" d="M-102 107 -42 51 -13 15 Q0 -4 10 6 L36 39 65 56 120 118 74 89 65 95 28 67 34 99 -12 62 -31 85 -33 67Z" />
          <path fill="#fff" d="M-102 107 -42 51 -13 15 Q0 -4 10 6 L-4 53 9 79 -12 62 -31 85 -33 67Z" />
          <path fill="var(--lejos)" opacity=".47" d="M-154 155 -94 113 -129 159 -103 145 -142 198 -128 195 -250 289Z" />
        </g>
      </defs>
      <use href="#br-nevado" transform="translate(434 217) scale(.7 .86)"/>
      <use href="#br-nevado" transform="translate(1005 196) scale(.87 .98)"/>
      <use href="#br-nevado" transform="translate(145 74) scale(1.27 1.45)"/>
      <use href="#br-nevado" transform="translate(1240 41) scale(-1.46 1.5)"/>
      <path fill="url(#br-lejos)" d="M0 125 140 246 256 177 475 354 615 286 787 370 971 275 1040 338 1232 222 1298 241 1440 133V500H0Z" />
    </svg>
  )
}

function Laderas() {
  return (
    <Franja clase={e.laderas} nombre="br-laderas">
      <defs>
        <linearGradient id="br-pendiente" x2="0" y2="1">
          <stop stopColor="var(--medio)" />
          <stop offset="1" stopColor="var(--hoja)" />
        </linearGradient>
        <linearGradient id="br-umbra" x2="0" y2=".94">
          <stop stopColor="var(--profundo)" />
          <stop offset="1" stopColor="var(--medio)" />
        </linearGradient>
      </defs>
      <g fill="url(#br-pendiente)">
        <path d="M-1 318 126 246 Q142 235 157 243 L287 314 350 273 Q364 263 379 274 L641 441 910 420 1128 259 Q1140 250 1155 258 L1209 291 1309 221 Q1327 207 1345 221 L1440 318V502H0Z" />
        <path fill="url(#br-umbra)" opacity=".64" d="M143 240 Q149 239 157 243 L287 314 350 273 240 406 79 500 193 328Z M1140 254 1209 291 1309 221 1251 318 1070 391Z M1327 215 Q1336 214 1345 221 L1425 303 1348 324Z"/>
      </g>
      <path fill="url(#br-umbra)" d="M-1 389 196 313 Q211 305 228 312 L427 408 500 383 Q513 377 528 383 L664 447 826 392 Q842 386 858 393 L971 437 1264 329 Q1280 323 1296 328 L1440 389V502H0Z" />
    </Franja>
  )
}

function PrimerPlano() {
  return (
    <Franja clase={e.cercanas} nombre="br-primer-plano">
      <defs>
        <linearGradient id="br-falda" x2="0" y2=".87">
          <stop stopColor="var(--trama)" />
          <stop offset="1" stopColor="var(--sombra)" />
        </linearGradient>
        <g id="br-bosque" fill="var(--profundo)">
          <path d="M-39 9 -32 -18 -25 9 -18 -36 -9 2 2 -58 16 -2 23 -26 31 3 36 -16 42 9Z" />
        </g>
      </defs>
      <use href="#br-bosque" transform="translate(87 374) scale(.7 .61)" />
      <use href="#br-bosque" transform="translate(158 397) scale(1.3 1.1)" />
      <use href="#br-bosque" transform="translate(1094 448) scale(.9)" />
      <use href="#br-bosque" transform="translate(1297 369) scale(1.38 1.14)" />
      <path fill="url(#br-falda)" d="M-1 366 Q120 347 232 405 T556 463 Q765 417 850 451 T1204 388 Q1320 343 1440 366 V503H0Z" />
      <path fill="var(--sombra)" opacity=".58" d="M-1 470 Q109 381 285 449 T694 479 Q846 467 909 483 T1318 443 Q1399 441 1440 470 V503H0Z" />
    </Franja>
  )
}

export function Paisaje() {
  return (
    <>
      <Nubes />
      <div className={e.amanecer} />
      <div className={e.banda}>
        <Cordillera />
        <Aves />
        <Franja clase={e.vapor} nombre="br-altas">
          <g fill="url(#br-niebla)">
            <use href="#br-nube" transform="translate(41 165) scale(1.14)"/>
            <use href="#br-nube" transform="translate(480 312) scale(.59)"/>
            <use href="#br-nube" transform="translate(752 245) scale(1 .93)"/>
            <use href="#br-nube" transform="translate(1240 154) scale(.48)"/>
          </g>
        </Franja>
        <Laderas />
        <PrimerPlano />
        <Franja clase={e.nubes} nombre="br-bajas">
          <use href="#br-mar" transform="translate(0 372) scale(1.02)"/>
          <use href="#br-mar" transform="translate(451 448) scale(.45)"/>
          <use href="#br-mar" transform="translate(742 447) scale(.64)"/>
          <use href="#br-mar" transform="translate(1060 393) scale(.74 .95)"/>
        </Franja>
      </div>
    </>
  )
}
