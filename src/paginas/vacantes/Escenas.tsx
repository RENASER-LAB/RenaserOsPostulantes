import { Cumbre, SobreRecibido } from './Celebraciones'
import { Llave, Oficina, Puerta } from './Accesos'
import { Amanecer, Ciudad, Colinas, Cordillera, Laguna } from './Fondos'
import { Hormiga } from './Hormiga'
import e from './Horizonte.module.css'

function Pasto() {
  return (
    <g fill="#395ab7">
      <path d="M-4 1Q-19-2-32-27Q-11-23-4 1M-2 1Q-20-26-12-50Q6-32-2 1M0 1Q0-30 21-39Q19-15 0 1" />
      <path fill="#142b80" d="M-1 2Q-26 4-38-12Q-19-15-1 2M1 2Q4-18 30-21Q19 0 1 2" />
      <path fill="none" stroke="#7896e5" strokeWidth="1.4" d="M-2 0-11-40M-2 0 16-30" />
    </g>
  )
}

function Pradera() {
  return (
    <>
      <path fill="#627ecc" d="M-800 200Q-144 220 2 168C109 133 209 139 275 157Q360 178 460 174L940 125V224H-800Z"/>
      <path fill="#243f98" d="M-800 143Q-177 129 3 186Q179 225 329 168Q501 136 940 160V226H-800Z" />
      <path fill="var(--profundo)" d="M-800 170Q-157 104 61 201Q121 226 253 200T481 164L940 184V225H-800Z" />
      <g transform="translate(18 173) scale(.74)"><Pasto /></g>
      <g transform="translate(302 171) scale(-1 1)"><Pasto /></g>
      <path fill="#ffb47b" d="M27 183q-11-3-14-12q11 2 14 12m2-4q2-11 13-12q-5 10-13 12m256-4q-13 2-17-7q11-1 17 7m4-1q1-10 10-14q1 10-10 14" />
    </>
  )
}

function Mirador() {
  return (
    <>
      <path fill="#526fc4" d="M-800 201-57 144 53 129 220 129 238 142 228 164 209 171 189 220H-800Z" />
      <path fill="#203987" d="M-800 215-36 160 102 140 185 147 220 129 238 142 228 164 209 171 189 220H-800Z" />
      <path fill="var(--profundo)" d="M-800 157-62 147 95 181 139 166 192 162 238 142 228 164 209 171 189 220H-800Z" />
      <path fill="#738fe0" d="M52 129H220L181 140 130 137 78 141 12 135Z" />
      <g transform="translate(41 135) scale(.8)"><Pasto /></g>
      <ellipse cx="116" cy="131" rx="48" ry="3" fill="#0e2274" opacity=".38" />
      <g transform="translate(70 66) scale(.8)"><Hormiga /></g>
      <path d="M147 130 172 82 200 130M172 82V130" fill="none" stroke="#112266" strokeWidth="4" strokeLinecap="round" />
      <circle cx="172" cy="82" r="7" fill="#102265" />
      <g className={e.telescopio}>
        <g transform="translate(143 90) rotate(-18)">
          <rect width="40" height="11" y="-5" rx="2" fill="#24377e"/>
          <path fill="#ffab61" d="M12-8H41V9H12Z"/>
          <path fill="#fff2c6" d="M12-8H41V-3H12Z"/>
          <path fill="#18349a" d="M29-12 78-17V18L29 13Z"/>
          <path fill="#5477db" d="M29-12 78-17V-6L29-4Z"/>
          <rect x="66" y="-19" rx="4" width="16" height="39" fill="#091953"/>
          <ellipse cx="81" cy=".5" rx="6" ry="19.5" fill="#294cb2"/>
          <ellipse cx="82" cy=".5" rx="4" ry="15" fill="#98d9ff"/>
          <path stroke="#fff" strokeWidth="2" strokeLinecap="round" d="M81-11 80-4"/>
        </g>
      </g>
    </>
  )
}

function Cruce() {
  return (
    <>
      <Pradera />
      <g transform="translate(205 34)">
        <path d="M-6 118V0H6V118Z" fill="#182c79" />
        <path d="M-6 118V0H-2V118Z" fill="#6582d5" />
        <path d="M-43 9H37L51 23 37 37H-43Z" fill="#1738ad" />
        <path d="M-43 9H37L41 13H-43Z" fill="#7390df" />
        <path d="M42 45H-30L-43 58-30 71H42Z" fill="#ffac66" />
        <path d="M-7 23H25M16 15 25 23 16 31" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M10 58H-18M-11 51-18 58-11 65" fill="none" stroke="#17275b" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <ellipse cx="119" cy="149" rx="52" ry="4" fill="#193380" opacity=".55"/>
      <g transform="translate(73 81) scale(.85)"><Hormiga /></g>
      <path d="M46 176 90 159 126 161 84 178Z" fill="#a2bafa" />
      <path d="M-10 215 32 187 77 187 40 224Z" fill="#607dcc" />
    </>
  )
}

function Buzon() {
  return (
    <>
      <Pradera />
      <ellipse cx="159" cy="153" rx="106" ry="6" fill="#233fa1" opacity=".64" />
      <path fill="#102168" d="M209 111H228V152H209Z" />
      <path fill="#415ec1" d="M209 115H216V152H209Z" />
      <path fill="#2645bd" d="M191 42H251Q275 42 275 70V119H191Z" />
      <path fill="#5879e3" d="M191 42H251Q271 42 274 61H198Z" />
      <path fill="#132f96" d="M204 110H275V119H204Z" />
      <path fill="#0b195d" stroke="#829ffc" strokeWidth="3" d="M164 118V71C164 32 219 32 219 71V118Z" />
      <path fill="#061344" d="M170 111V72C170 42 212 42 212 72V111Z" />
      <path fill="#ffaf6b" d="M156 118Q152 118 151 113L147 108H218V119Z"/>
      <g className={e.banderaCorreo}>
        <path fill="#fc794a" d="M237 85V21Q237 18 240 18H264Q267 18 267 21V36Q267 39 264 39H244V85Z" />
        <path fill="#ffb87d" d="M237 84V21Q237 18 240 18H264V23H240V84Z" />
      </g>
      <circle cx="241" cy="84" r="7" fill="#102068" />
      <circle cx="241" cy="84" r="3" fill="#ffdd9f" />
      <g transform="translate(45 85) scale(.84)"><Hormiga /></g>
      <g transform="rotate(-12 168 94)">
        <rect x="127" y="69" width="76" height="48" rx="4" fill="#cfddff" stroke="#9eb6ff" strokeWidth="1.5" />
        <path fill="#f0f5ff" d="M128 115 165 86 202 115Q202 117 199 117H131Q128 117 128 115" />
        <path fill="#92abee" d="M127 75 163 100Q165 102 168 100L203 75Z" />
        <path fill="white" d="M127 73Q127 69 131 69H199Q203 69 203 73L169 96Q165 99 161 96Z" />
        <circle cx="165" cy="96" r="6" fill="#ff9056" />
        <circle cx="165" cy="96" r="3.5" fill="#ffc28f" />
      </g>
    </>
  )
}

function Sendero() {
  return (
    <>
      <path d="M-800 166Q-94 208 65 140L187 92Q222 76 263 99T436 165L940 174V230H-800Z" fill="#526fc4"/>
      <path d="M-800 154Q-203 107 60 176Q228 220 362 143T940 96V223H-800Z" fill="#253f93"/>
      <path d="M-800 172Q-110 136 57 197Q200 233 378 180Q548 116 940 190V223H-800Z" fill="var(--profundo)" />
      <path d="M217 86C132 102 268 106 215 124C168 140 132 116 83 140C34 165 247 172 120 221H215C302 157 78 166 110 144C131 130 188 144 228 127C281 104 152 104 217 86Z" fill="#e0e9ff" />
      <path d="M195 221Q248 186 150 172C257 178 260 195 215 221Z" fill="#a7baf6" />
      <g transform="translate(57 82) scale(.74) rotate(-7 60 79)"><Hormiga /></g>
      <path fill="#18317e" d="M215 28H219V88H215Z" />
      <path fill="#ff8956" d="M219 29Q232 23 249 30T279 30L266 44 278 57Q260 64 244 56T219 56Z" />
      <path fill="#ffc287" d="M219 29Q232 23 249 30T279 30L273 37Q255 40 244 34Q232 29 219 35Z" />
      <g transform="translate(270 162) scale(.82)"><Pasto /></g>
      <g transform="translate(-14 185) scale(-1 1)"><Pasto /></g>
    </>
  )
}

function Barco() {
  return (
    <>
      <ellipse cx="160" cy="183" rx="113" ry="5" fill="#4565bb" opacity=".6" />
      <path fill="#6685e2" d="M38 119 142 129 288 119 168 172Z" />
      <path fill="#173490" d="M75 123 176 135 247 122 159 149Z" />
      <path fill="#f8fbff" d="M89 140 146 83 193 141Z" />
      <path fill="#b6cbff" d="M146 83 211 141H174Z" />
      <path fill="#fff" d="M38 119 179 143 156 180 90 177Z" />
      <path fill="#c3d6fc" d="M38 119 179 143 174 152Z" />
      <path fill="#1d3fae" d="M288 119 156 143 147 180 223 177Z" />
      <path fill="#09227c" d="M156 143 176 139 176 180H147Z" />
      <path fill="#ffad6d" d="M230 144 273 132 263 141 227 151Z" />
      <g transform="translate(151 78) rotate(-8 50 79) scale(.7)"><Hormiga /></g>
      <path fill="none" stroke="#f2f7ff" strokeWidth="3" strokeLinecap="round" d="M53 178H117M196 180H247M148 188H195" />
    </>
  )
}

function Brote() {
  return (
    <>
      <Pradera />
      <ellipse cx="117" cy="156" rx="55" ry="4" fill="#193380" opacity=".55" />
      <g transform="translate(67 88) scale(.85)"><Hormiga /></g>
      <path d="M160 165Q198 134 245 156L262 165Z" fill="#102772" />
      <path d="M208 151Q212 118 199 92" stroke="#102772" strokeWidth="5" fill="none" />
      <path fill="#3455ac" d="M206 114Q155 112 152 63Q203 70 206 114M207 128Q211 66 271 66Q272 120 207 128" />
      <path fill="#7c9ff7" d="M206 114 152 63Q203 70 206 114M207 128Q211 66 271 66Z" />
      <path fill="#ffa55b" d="M218 25Q219 41 233 42Q219 43 218 59Q217 43 203 42Q217 41 218 25M197 51Q198 60 206 61Q198 62 197 71Q196 62 188 61Q196 60 197 51"/>
    </>
  )
}

function Jardin() {
  return (
    <>
      <path fill="#385bab" d="M-800 220Q-140 188 19 149Q169 104 367 177L940 159V226H-800Z" />
      <path fill="#193680" d="M-800 105Q-110 116 45 176Q204 235 375 161L940 126V228H-800Z" />
      <g transform="translate(74 75) scale(.8)"><Hormiga /></g>
      <path fill="none" stroke="#193791" strokeWidth="4" d="M221 133Q208 100 227 66" />
      <path fill="#2b4eaa" d="M216 114Q181 112 177 74Q217 75 216 114M218 100Q222 58 268 61Q264 100 218 100" />
      <path fill="#7398ed" d="M216 114 177 74Q217 75 216 114M218 100Q222 58 268 61Z" />
      <path fill="#ff9b5c" d="M204 22Q216 23 225 33Q231 19 244 17Q248 33 241 44Q254 42 264 49Q256 71 225 68Q199 62 194 46L209 44Q201 35 204 22Z"/>
      <path fill="#ffbe75" d="M194 46Q227 37 242 67Q209 74 194 46" />
      <ellipse cx="119" cy="139" rx="45" ry="3" fill="#0e2274" opacity=".4" />
      <path fill="#122e88" d="M194 118H245L240 152Q216 160 199 152Z"/>
      <path fill="#5378d7" d="M194 118H217L213 155 199 152Z" />
      <rect x="190" y="112" width="58" height="11" fill="#2448ad" rx="3"/>
      <g transform="translate(26 163) scale(.8)"><Pasto /></g>
    </>
  )
}

function Portatil() {
  return (
    <>
      <path fill="#203780" d="M-800 188Q-204 149 33 147H302L940 173V225H-800Z" />
      <path fill="#304eae" d="M-800 177Q-226 132 33 147H302L940 149V167H-800Z" />
      <ellipse cx="167" cy="152" rx="141" ry="6" fill="#172d77" />
      <g transform="translate(40 86) scale(.81)"><Hormiga /></g>
      <g transform="translate(157 51) skewX(-10)">
        <rect width="128" height="92" rx="9" fill="#122565" />
        <rect x="6" y="6" width="116" height="80" rx="5" fill="#e8f1ff" />
        <path fill="#fff" d="M11 6H102L50 86H11Q6 86 6 81V11Q6 6 11 6Z" />
        <path fill="#7593e2" d="M6 11Q6 6 11 6H117Q122 6 122 11V22H6Z"/>
        <path stroke="#fff6d7" strokeWidth="5" strokeLinecap="round" strokeDasharray=".1 9" d="M15 14H35"/>
        <path fill="none" stroke="#1e3b96" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" d="M47 40 32 53 47 65M82 40 97 53 82 65"/>
        <path stroke="#ff9253" strokeWidth="6" strokeLinecap="round" d="M70 35 58 72" />
      </g>
      <path fill="#c3d7ff" d="M117 141H290Q286 154 269 154H138Q120 154 117 141Z" />
      <path fill="#718cce" d="M185 141H223L219 147H190Z" />
      <g transform="translate(12 153) scale(.79)"><Pasto /></g>
    </>
  )
}

function Cuaderno() {
  return (
    <>
      <path fill="#273f8e" d="M-800 172Q-90 123 60 157Q218 175 376 160Q476 121 940 155V225H-800Z" />
      <path fill="#112970" d="M17 155 153 169 299 154 246 190 160 176 58 190Z" />
      <path fill="#b4cafa" d="M19 141H300L285 161Q220 154 160 176Q96 155 36 161Z" />
      <path fill="white" d="M17 141Q103 114 160 158Q211 115 302 141L283 155Q210 144 160 172Q100 144 39 155Z" />
      <path fill="#e0eaff" d="M160 158Q211 115 302 141L283 155Q210 144 160 172Z" />
      <g transform="translate(56 72) scale(.8) rotate(7 53 79)"><Hormiga /></g>
      <g transform="translate(150 146) rotate(-49)">
        <path fill="#f8cf9f" d="M0 0 31-13H144V13H31Z" />
        <path fill="#101c5f" d="M0 0 13-6V6Z" />
        <path fill="#ff974e" d="M31-13H140V13H31L37 4 31-4 37-8Z" />
        <path fill="#ffd787" d="M31-13H140V-5H32L37-8Z" />
        <path fill="#e16d49" d="M37 4H140V13H31Z" />
        <rect fill="#12318f" x="128" y="-13" width="26" height="26" rx="6" />
        <path fill="#a6bfff" d="M120-13H133V13H120Z"/>
      </g>
    </>
  )
}

function Conversacion() {
  return (
    <>
      <Pradera />
      <g transform="translate(57 95) scale(.7)"><Hormiga /></g>
      <g transform="translate(263 95) scale(-.7 .7)"><Hormiga /></g>
      <path fill="var(--activo)" d="M101 30H151Q163 30 163 42V63Q163 76 151 76H128L111 90V76H101Q88 76 88 63V42Q88 30 101 30Z" />
      <path fill="white" d="M176 47H214Q226 47 226 59V72Q226 84 214 84H209V97L193 84H176Q164 84 164 72V59Q164 47 176 47Z"/>
      <path stroke="white" strokeWidth="5" strokeLinecap="round" d="M106 47H145M106 59H127"/>
      <path stroke="#4c6ac1" strokeWidth="6" strokeLinecap="round" strokeDasharray=".1 12" d="M183 66H210" />
    </>
  )
}

function Faro() {
  return (
    <>
      <path fill="#2a438b" d="M-800 134 27 152 72 191 6 193 74 220H-800ZM940 114 360 128 310 153 203 148 165 180 237 190 940 171Z"/>
      <path fill="#fff6ce" opacity=".75" d="M241 58-132 5V99Z"/>
      <path fill="#fff" d="M222 158 231 67H254L264 158Z"/>
      <path fill="#ff9862" d="M225 124 260 112 263 136 223 149ZM230 80 254 72 257 92 228 102Z" />
      <path fill="#15297b" opacity=".26" d="M254 67 264 158H248L246 67Z" />
      <path fill="#143379" d="M216 46 242 27 269 46ZM219 67H265V74H219Z M237 158V139A6 6 0 0 1 249 139V158Z" />
      <path fill="#ffe697" stroke="#143379" strokeWidth="4" d="M227 46H257V67H227Z"/>
      <circle fill="white" cx="242" cy="57" r="8" />
      <path fill="var(--profundo)" d="M-800 126 32 125 127 127 147 142 128 160 137 171 105 220H-800Z" />
      <g transform="translate(44 70) scale(.72)"><Hormiga /></g>
    </>
  )
}

const escenas = {
  enviada: SobreRecibido,
  cumbre: Cumbre,
  puerta: Puerta,
  oficina: Oficina,
  llave: Llave,
  explorar: Mirador,
  puesto: Cruce,
  postular: Buzon,
  procesos: Sendero,
  proceso: Barco,
  registro: Brote,
  perfil: Jardin,
  escribir: Cuaderno,
  tecnica: Portatil,
  conversar: Conversacion,
  faro: Faro,
  empresa: Colinas,
  refugio: Laguna,
}
export type Escena = keyof typeof escenas

export function EscenaDePortada({ escena }: { escena: Escena }) {
  const Figura = escenas[escena]
  const urbana = ['explorar', 'puesto', 'empresa', 'tecnica', 'oficina'].includes(escena)
  const agua = ['proceso', 'faro', 'perfil', 'registro', 'puerta', 'llave'].includes(escena)
  return (
    <svg viewBox="0 0 320 220" focusable="false">
      <Amanecer sol={urbana ? 213 : agua ? 161 : 126} />
      {urbana ? <Ciudad /> : <Cordillera />}
      {agua && <Laguna />}
      {['postular', 'escribir', 'conversar'].includes(escena) && <Colinas />}
      <Figura />
    </svg>
  )
}
