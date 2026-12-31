import { useState } from 'react'
import type { Candidato } from '@/panel/api/informeGeneral'
import { Button } from '@/ui/shadcn/button'
import { Checkbox } from '@/ui/shadcn/checkbox'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/ui/shadcn/dialog'

const MINIMO = 2
const MAXIMO = 5

const sonLosMismos = (a: number[], b: number[]) => a.length === b.length && a.every((id) => b.includes(id))

interface Props {
  abierto: boolean
  cerrar: () => void
  /** Todos los calificados de la vacante, en su orden. */
  candidatos: Candidato[]
  elegidos: number[]
  primeros: number[]
  /** Nulo si se vuelve a los primeros. */
  guardar: (personas: number[] | null) => void
}

/** Quitar a una persona y poner a otra. No usa la IA: solo cambia a quiénes se compara. */
export function CambiarPersonas({ abierto, cerrar, ...resto }: Props) {
  return (
    <Dialog open={abierto} onOpenChange={(v) => !v && cerrar()}>
      <DialogContent>
        {/* Se monta al abrir: lo marcado y no guardado no sobrevive a cerrar. */}
        <Lista {...resto} />
      </DialogContent>
    </Dialog>
  )
}

function Lista({ candidatos, elegidos, primeros, guardar }: Omit<Props, 'abierto' | 'cerrar'>) {
  const [ids, setIds] = useState(elegidos)
  const lleno = ids.length >= MAXIMO
  const comparar = () => {
    // En el orden de la vacante, no en el que se marcaron.
    const enOrden = candidatos.map((c) => c.postulacionId).filter((id) => ids.includes(id))
    guardar(sonLosMismos(enOrden, primeros) ? null : enOrden)
  }
  return (
    <>
      <div className="flex flex-col gap-1 border-b border-border p-5 pr-14">
        <DialogTitle>Cambiar personas</DialogTitle>
        <DialogDescription>Elige de 2 a 5. Para agregar a alguien, primero quita a otra persona.</DialogDescription>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {candidatos.map((c) => {
          const puesto = ids.includes(c.postulacionId)
          const noCabe = !puesto && lleno
          return (
            <li key={c.postulacionId}>
              <label
                className={`flex min-h-14 items-center gap-3 rounded-md px-3 ${noCabe ? 'opacity-50' : 'cursor-pointer hover:bg-accent'}`}
              >
                <Checkbox
                  checked={puesto}
                  disabled={noCabe}
                  onCheckedChange={(marcar) =>
                    setIds(marcar ? [...ids, c.postulacionId] : ids.filter((id) => id !== c.postulacionId))
                  }
                />
                <span className="w-8 text-sm text-muted-foreground">{c.lugar}.º</span>
                <span className="min-w-0 flex-1 text-[15px] [overflow-wrap:anywhere]">
                  {c.nombre}
                  {c.falta && <small className="block text-[13px] text-muted-foreground">{c.falta}</small>}
                </span>
                <span className="text-[15px] font-medium tabular-nums">{c.ponderada}</span>
              </label>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-border p-4">
        <span className="mr-auto text-sm" role="status">
          {ids.length} de {MAXIMO}
        </span>
        <Button variant="link" className="h-11" onClick={() => setIds(primeros)}>
          Volver a los {primeros.length} primeros
        </Button>
        <DialogClose asChild>
          <Button variant="outline" className="h-11">
            Cancelar
          </Button>
        </DialogClose>
        <Button className="h-11" disabled={ids.length < MINIMO || sonLosMismos(ids, elegidos)} onClick={comparar}>
          Comparar
        </Button>
      </div>
    </>
  )
}
