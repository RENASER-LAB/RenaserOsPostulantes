/** Las siluetas se extienden a los lados del encuadre de 320 × 220. Así el
 * paisaje llena la banda sin estirar el sol, los edificios ni la hormiga. */
export function Amanecer({ sol }: { sol: number }) {
  return (
    <>
      <circle cx={sol} cy="111" r="94" fill="#fff" opacity=".19" />
      <circle cx={sol} cy="111" r="75" fill="#fff9e2" />
      <g fill="white" opacity=".69">
        <path d="M-206 64q26-25 51-18c16-34 68-40 87 0q29-8 52 18Z" />
        <path d="M224 40q13-14 27-11c10-17 37-19 48 0q19-7 37 11Z" />
        <path d="M-52 90q14-11 30-10q17-27 46-5q22-7 39 15Z" />
        <path d="M326 85q20-23 44-17c10-35 66-36 78 0q34-8 52 17Z" />
      </g>
      <g fill="#4b65a3">
        <path d="M-34 40q7-2 12 3q5-9 15-9q-10 4-14 13q-4-5-13-7Z" />
        <path d="M-7 52q6-2 10 2q3-6 11-6q-6 3-10 10q-4-5-11-6Z" />
        <path d="M4 30q6-1 8 2q3-5 9-5q-6 3-8 8q-3-4-9-5Z" />
      </g>
    </>
  )
}

export function Cordillera() {
  return (
    <>
      <path fill="#c0ccef" d="M-800 120-356 105-274 162-160 89-87 126-51 111 44 165 92 144 144 169 197 134 267 164 354 122 440 149 530 100 940 146V228H-800Z" />
      <path fill="#94abdc" d="M-800 135-236 101-162 151-111 130-84 136-44 101-28 99 1 72 91 150 150 179 230 134 272 144 309 115 326 119 391 62 466 134 552 101 940 152V226H-800Z" />
      <path fill="#6885c5" d="M1 72-15 131 4 124-27 162 91 150Z M391 62 367 123 389 112 348 157 467 134Z M309 115 294 149 320 140 326 119Z" />
      <path fill="#fff" d="M-57 112-44 101-28 99 1 72 53 117 16 103 5 111-5 95-29 115-25 106Z M278 139 309 115 326 119 391 62 450 119 403 96 393 108 379 94 340 128 344 115 324 132 305 124Z" />
      <path fill="#dce9ff" d="M1 72-5 95 5 111 16 103 53 117Z M391 62 379 94 393 108 403 96 450 119Z" />
      <path fill="#516fb7" d="M-800 158Q-330 107-114 153Q49 140 89 169Q197 191 318 145Q398 118 543 129L940 161V225H-800Z" />
    </>
  )
}

function Torres() {
  return (
    <>
      <path fill="#768ed0" d="M0 92V41H17V58H26V22H36V15H48V78H58V48H86V32H103V66H116V8L150 0V73H156V55H175V42H192V92Z"/>
      <path fill="#4b66b0" d="M38 22V15H48V78H38Z M73 48H86V92H73Z M139 3 150 0V92H139Z M184 42H192V92H184Z" />
      <path stroke="#ffeecc" strokeWidth="3" strokeDasharray="4 6" d="M6 50V72 M32 29V70 M65 54V83 M91 39V62 M123 17V71 M132 17V81 M163 62V83 M181 49V66" />
      <path fill="#354d99" d="M-8 94V68H16V74H45V57H61V94H92V79H102V53H129V89H150V67H180V78H200V94Z" />
    </>
  )
}

export function Ciudad() {
  return (
    <>
      <path fill="#bdc7eb" d="M-800 129-220 96-126 129-8 86 86 147 132 122 212 157 302 101 374 122 440 79 940 140V220H-800Z" />
      <path fill="#96a7d9" d="M-800 145-186 114-69 142 2 117 99 158 167 139 235 162 298 125 344 130 498 91 940 166V220H-800Z" />
      <g transform="translate(-137 96) scale(.88)"><Torres /></g>
      <g transform="translate(244 80)"><Torres /></g>
      <g transform="translate(584 105) scale(-.86 .8)"><Torres /></g>
      <path fill="#3e57a2" d="M-800 166Q-270 112 15 168Q161 187 263 161Q436 130 535 145L940 149V223H-800Z" />
    </>
  )
}

function Pinos() {
  return (
    <path d="M-48 4-39-15-42-15-34-34-26-15-29-15-23-4-17-24-22-24-13-45-17-45-6-74 5-45 1-45 10-24 6-24 11-8 19-29 16-29 24-50 33-29 30-29 42 4Z" />
  )
}

export function Colinas() {
  return (
    <g fill="#293f91">
      <path d="M-800 122Q-350 89 6 169Q150 202 345 161Q498 118 940 145V230H-800Z" />
      <g transform="translate(-42 169) scale(.86 .66)"><Pinos /></g>
      <g transform="translate(395 158) scale(.64 .52)"><Pinos /></g>
      <g transform="translate(437 154)"><Pinos /></g>
    </g>
  )
}

export function Laguna() {
  return (
    <>
      <path fill="#99bbeb" d="M-800 150H940V230H-800Z" />
      <path fill="#668ad6" d="M-800 177 40 186 6 193 146 194 114 199 286 196 246 202 436 188 940 170V230H-800Z" />
      <path fill="#ffebcd" d="M146 150H268L183 154 241 157 161 160 249 162 167 167 216 171 125 172 198 166 146 164 210 158Z" />
      <path stroke="white" strokeWidth="2" strokeLinecap="round" opacity=".86" d="M-31 162H47M20 172H67M236 178H310M284 163H368M81 204H196M218 197H270M29 189H52M259 214H299" />
      <path fill="#294997" d="M-800 119Q-111 95 19 140L92 153H-800ZM940 84Q488 94 393 138L313 158H940Z" />
      <g fill="var(--profundo)">
        <g transform="translate(397 153) scale(.78 .62)"><Pinos /></g>
        <path d="M-800 164Q-134 142 28 220H-800ZM940 136Q486 139 286 220H940Z" />
      </g>
    </>
  )
}
