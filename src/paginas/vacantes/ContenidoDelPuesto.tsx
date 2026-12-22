import { Link } from 'react-router-dom'
import type { RemuneracionPublica, VacantePublica } from '@/api/tipos'
import { IconoAviso, IconoEdificio, IconoMaletin, IconoObjetivo, IconoSello } from '@/ui/Iconos'
import { TextoPlano } from '@/ui/TextoPlano'
import { EnlacesDeLaEmpresa } from '@/ui/presentacion/EnlacesDeLaEmpresa'
import { RecuadroDeVideo } from '@/ui/presentacion/RecuadroDeVideo'
import type { PresentacionDeLaVacante } from './presentacionDeLaVacante'
import { normalizar, puntosDe, recortado } from './busqueda'
import estilos from './ContenidoDelPuesto.module.css'

/** La ficha y el panel de resultados tienen la misma información y distintos niveles de títulos. */
export function ContenidoDelPuesto({ vacante: v, presentacion, compacto = false }: {
  vacante: VacantePublica
  presentacion: PresentacionDeLaVacante
  compacto?: boolean
}) {
  const { sobre, arriba } = presentacion
  const Titulo = compacto ? 'h3' : 'h2'
  const proposito = recortado(v.proposito)
  const texto = proposito ?? recortado(v.descripcion)
  const requisitos = Array.isArray(v.requisitosObjetivos) ? v.requisitosObjetivos : []
  const yaDichos = {
    horario: Boolean(recortado(v.horario)),
    lugar: Boolean(v.ciudad?.nombre || recortado(v.ubicacion)),
    modalidad: Boolean(recortado(v.modalidad)),
    montos: montosDe(v.remuneracion),
  }

  return (
    <article className={compacto ? estilos.compacto : estilos.contenido}>
      {arriba && (
        <RecuadroDeVideo video={arriba.video} empresa={presentacion.empresa} titulo={arriba.titulo} />
      )}
      {texto && (
        <section className={estilos.bloque}>
          <Titulo className={estilos.titulo}>
            <IconoObjetivo tamano={23} />
            {proposito ? 'El resultado que esperamos' : 'Sobre el puesto'}
          </Titulo>
          <Descripcion texto={texto} yaDichos={yaDichos} Subtitulo={compacto ? 'h4' : 'h3'} />
        </section>
      )}
      {recortado(v.responsabilidades) && (
        <section className={estilos.bloque}>
          <Titulo className={estilos.titulo}><IconoMaletin tamano={23} />Lo que harás</Titulo>
          <Puntos texto={v.responsabilidades!} />
        </section>
      )}
      {recortado(v.requisitos) && (
        <section className={estilos.bloque}>
          <Titulo className={estilos.titulo}><IconoSello tamano={23} />Lo que buscamos</Titulo>
          <Puntos texto={v.requisitos!} />
        </section>
      )}
      {requisitos.length > 0 && (
        <section className={estilos.requisitos}>
          <Titulo className={estilos.titulo}><IconoAviso tamano={23} />Requisitos indispensables</Titulo>
          <p className={estilos.texto}>
            Al postular te pediremos que confirmes cada uno. Ten en cuenta que{' '}
            <b>no cumplir alguno cierra la postulación</b>.
          </p>
          <ul className={estilos.puntos} role="list">
            {requisitos.map((r) => <li className={estilos.punto} key={r.id}>{r.descripcion}</li>)}
          </ul>
        </section>
      )}
      {sobre && (
        <section className={estilos.bloque} aria-labelledby="sobre-la-empresa">
          <Titulo className={estilos.titulo} id="sobre-la-empresa">
            <IconoEdificio tamano={23} />Sobre {presentacion.empresa}
          </Titulo>
          {sobre.proposito && <p className={estilos.texto}>{sobre.proposito}</p>}
          {sobre.video && (
            <RecuadroDeVideo className={estilos.video} video={sobre.video.video}
              empresa={presentacion.empresa} titulo={sobre.video.titulo} />
          )}
          <EnlacesDeLaEmpresa className={estilos.enlaces} enlaces={sobre.enlaces} />
          {presentacion.perfil && (
            <Link className={estilos.perfil} to={presentacion.perfil}>
              Ver perfil de {presentacion.empresa} →
            </Link>
          )}
        </section>
      )}
    </article>
  )
}

/**
 * Una linea que es un titulo dentro del texto libre: «LO QUE OFRECEMOS»,
 * «HORARIO». Toda en mayusculas, corta y con al menos tres letras; un «S/ 3500»
 * o una sigla suelta no cuentan.
 */
function esTitulo(linea: string): boolean {
  const t = linea.trim().replace(/:$/, '')
  if (t.length < 3 || t.length > 60) return false
  const letras = t.replace(/[^\p{L}]/gu, '')
  return letras.length >= 3 && letras === letras.toLocaleUpperCase('es') && letras !== letras.toLocaleLowerCase('es')
}

/**
 * «LO QUE OFRECEMOS» → «Lo que ofrecemos». La mayúscula va en la primera letra,
 * no en el primer carácter: «¿QUÉ OFRECEMOS?» → «¿Qué ofrecemos?».
 */
function enFrase(linea: string): string {
  const t = linea.trim().replace(/:$/, '').toLocaleLowerCase('es')
  return t.replace(/\p{L}/u, (letra) => letra.toLocaleUpperCase('es'))
}

/** Lo que la tarjeta lateral ya dice, para no repetirlo en la descripcion. */
interface YaDichos {
  horario: boolean
  lugar: boolean
  modalidad: boolean
  /** Los montos de la remuneracion publicada, solo con sus cifras: «3500». */
  montos: string[]
}

function montosDe(r: RemuneracionPublica | null | undefined): string[] {
  if (!r || r.tipo === 'OCULTA') return []
  return [r.min, r.max].filter((n): n is number => typeof n === 'number').map((n) => String(Math.round(n)))
}

/** Los tramos cuyo titulo es un dato que ya esta en la tarjeta. */
function tramoRepetido(titulo: string, ya: YaDichos): boolean {
  const t = normalizar(titulo)
  if (ya.horario && /^(horario|horarios|jornada)( de trabajo| laboral)?$/.test(t)) return true
  if (ya.lugar && /^(ubicacion|lugar|lugar de trabajo|sede)$/.test(t)) return true
  if (ya.modalidad && /^modalidad( de trabajo)?$/.test(t)) return true
  if (ya.montos.length > 0 && /^(remuneracion|sueldo|salario)$/.test(t)) return true
  return false
}

/**
 * Una viñeta que empieza por el mismo monto de la tarjeta: se le quita el monto
 * y se queda lo demas («S/ 3,500 fijos + bonos por resultados» → «Bonos por
 * resultados.»). Si no queda nada, la linea sobra entera.
 */
function sinMontoRepetido(linea: string, montos: string[]): string | null {
  const m = /^([ \t]*[-•*][ \t]+)?S\/\.?\s*([\d.,\s]+)(.*)$/.exec(linea)
  if (!m) return linea
  const cifra = (m[2] ?? '').replace(/[^\d]/g, '')
  if (!montos.includes(cifra)) return linea
  const resto = (m[3] ?? '')
    .replace(/^\s*(fijos?|mensuales?|soles|netos?|brutos?)\b/i, '')
    .replace(/^\s*[+,;:·-]\s*/, '')
    .trim()
  if (!resto || /^[.\s]*$/.test(resto)) return null
  return `${m[1] ?? ''}${resto.charAt(0).toLocaleUpperCase('es')}${resto.slice(1)}`
}

/**
 * La descripcion, con sus titulos en mayusculas convertidos en subtitulos y sus
 * lineas «•» en listas. Si no trae titulos, se ve como parrafos. Lo que ya dice
 * la tarjeta lateral no se repite.
 */
function Descripcion({ texto, yaDichos, Subtitulo }: {
  texto: string
  yaDichos: YaDichos
  Subtitulo: 'h3' | 'h4'
}) {
  const tramos: { titulo: string | null; cuerpo: string[] }[] = [{ titulo: null, cuerpo: [] }]
  for (const linea of texto.split('\n')) {
    if (esTitulo(linea)) tramos.push({ titulo: enFrase(linea), cuerpo: [] })
    else {
      const limpia = sinMontoRepetido(linea, yaDichos.montos)
      if (limpia !== null) tramos.at(-1)!.cuerpo.push(limpia)
    }
  }
  return (
    <div className={estilos.descripcion}>
      {tramos.map((t, i) => {
        if (t.titulo && tramoRepetido(t.titulo, yaDichos)) {
          // El tramo repetido se va, pero no la frase de cierre que venga
          // despues de su primer parrafo (p. ej. «Postula y construye…»).
          const resto = t.cuerpo.join('\n').trim().split(/\n[ \t]*\n+/).slice(1).join('\n\n')
          return resto ? (
            <div className={estilos.tramo} key={i}>
              <TextoPlano texto={resto} listas className={estilos.texto} />
            </div>
          ) : null
        }
        const cuerpo = t.cuerpo.join('\n').trim()
        if (!t.titulo && !cuerpo) return null
        return (
          <div className={estilos.tramo} key={i}>
            {t.titulo && <Subtitulo className={estilos.subtitulo}>{t.titulo}</Subtitulo>}
            {cuerpo && <TextoPlano texto={cuerpo} listas className={estilos.texto} />}
          </div>
        )
      })}
    </div>
  )
}

/**
 * El backend manda estos campos como un texto con saltos de linea, uno por
 * punto. Pintarlo tal cual daba un parrafo largo donde deberia haber una lista.
 */
function Puntos({ texto }: { texto: string }) {
  const lineas = puntosDe(texto)
  if (lineas.length < 2) return <p className={estilos.texto}>{texto}</p>

  return (
    <ul className={estilos.puntos} role="list">
      {lineas.map((linea, i) => (
        <li className={estilos.punto} key={`${i}-${linea.slice(0, 20)}`}>
          {linea}
        </li>
      ))}
    </ul>
  )
}
