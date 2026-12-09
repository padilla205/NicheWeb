import { ChevronLeft, ChevronRight, Lock, LockOpen, Plus } from 'lucide-react'
import { AnimatePresence, motion, type PanInfo } from 'motion/react'
import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { type ClosetItem, getTypeInfo } from '@/lib/clothing'
import { type OutfitSlot, slotLabels } from '@/lib/outfits'
import { cn } from '@/lib/utils'

// Cuanto hay que deslizar (px) o que tan rapido (px/s) para pasar a otra prenda
const SWIPE_DISTANCE = 60
const SWIPE_VELOCITY = 400

type OutfitPieceCardProps = {
  slot: OutfitSlot
  item?: ClosetItem
  // Lugar de la prenda entre las que se pueden elegir (para "2 de 5") y cuantas hay
  index: number
  total: number
  locked: boolean
  onToggleLock: () => void
  // -1 la anterior, 1 la siguiente
  onChange: (direction: -1 | 1) => void
  // Carrete de tragamonedas mientras se genera; null si esta quieta
  reel: ReactNode
  // Sin prenda: que decir (no hay de ese tipo, o no hay de esa temporada)
  emptyText: string
}

// Una prenda del outfit, como renglon de una tienda: la foto a la izquierda y a la derecha el lugar,
// el nombre, el candado y flechas para cambiarla por otra del mismo lugar. Tambien se cambia deslizando
export function OutfitPieceCard({ slot, item, index, total, locked, onToggleLock, onChange, reel, emptyText }: OutfitPieceCardProps) {
  // Hacia donde entra la foto nueva (la siguiente llega desde la derecha)
  const [direction, setDirection] = useState<-1 | 1>(1)
  const canChange = !!item && !locked && total > 1 && !reel

  function change(next: -1 | 1) {
    setDirection(next)
    onChange(next)
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) change(1)
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) change(-1)
  }

  if (!item) {
    return (
      <Link
        to="/closet"
        className="flex items-center gap-3 rounded-2xl bg-card p-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex size-24 shrink-0 items-center justify-center rounded-xl border border-dashed text-muted-foreground">
          <Plus className="size-6" />
        </span>
        <span className="flex flex-col gap-1">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{slotLabels[slot]}</span>
          <span className="text-sm text-pretty">{emptyText}</span>
        </span>
      </Link>
    )
  }

  const title = item.name || getTypeInfo(item.type).label
  const detail = [item.brand, item.name ? getTypeInfo(item.type).label : undefined].filter(Boolean).join(' · ')

  return (
    <motion.div
      drag={canChange ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.25}
      dragSnapToOrigin
      onDragEnd={onDragEnd}
      // Deja desplazar la pagina hacia arriba y abajo; solo el gesto de lado mueve la tarjeta
      style={{ touchAction: 'pan-y' }}
      className={cn('flex gap-3 rounded-2xl bg-card p-2.5', locked && 'ring-2 ring-foreground')}
    >
      <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-28">
        {reel ?? (
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.img
              key={item.id}
              src={item.thumbUrl}
              alt=""
              draggable={false}
              custom={direction}
              variants={{
                enter: (d: number) => ({ x: d * 40, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d * -40, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="size-full object-cover text-transparent"
            />
          </AnimatePresence>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{slotLabels[slot]}</p>
            {/* Mientras gira el carrete no se sabe aun cual sale: el texto aparece al detenerse */}
            <p className={cn('mt-0.5 line-clamp-2 font-semibold text-pretty transition-opacity', reel && 'opacity-0')}>{title}</p>
            {detail && <p className={cn('truncate text-xs text-muted-foreground', reel && 'opacity-0')}>{detail}</p>}
          </div>
          <Button
            type="button"
            variant={locked ? 'default' : 'outline'}
            size="icon"
            className="size-9 shrink-0 rounded-full"
            onClick={onToggleLock}
            aria-pressed={locked}
            aria-label={locked ? `Desbloquear ${slotLabels[slot]}` : `Bloquear ${slotLabels[slot]}`}
          >
            {locked ? <Lock /> : <LockOpen />}
          </Button>
        </div>

        {/* Cambiar por otra prenda del mismo lugar, sin tocar las demas */}
        <div className="mt-auto flex items-center justify-end gap-2 pt-2">
          <span className="mr-auto text-xs text-muted-foreground tabular-nums">
            {total > 1 ? `${index + 1} de ${total}` : locked ? 'Fija' : 'Unica'}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 rounded-full"
            disabled={!canChange}
            onClick={() => change(-1)}
            aria-label={`${slotLabels[slot]} anterior`}
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 rounded-full"
            disabled={!canChange}
            onClick={() => change(1)}
            aria-label={`Siguiente ${slotLabels[slot].toLowerCase()}`}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
