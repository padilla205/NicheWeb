import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { type KeyboardEvent, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { ClosetItem } from '@/lib/clothing'
import type { ChatOutfit, SendOrigin } from '@/lib/outfitChat'
import { cn } from '@/lib/utils'
import { ChatOutfitCard } from './ChatOutfitCard'

type ChatOutfitCarouselProps = {
  outfits: ChatOutfit[]
  items: ClosetItem[]
  onAnother: (outfit: ChatOutfit, origin: SendOrigin) => void
  disabled: boolean
}

// Los outfits de una respuesta en fila: se deslizan de lado y cada uno se centra solo al soltar
// (scroll-snap del navegador, con su inercia natural). Arriba, cual estas viendo y flechas para
// computadora; con el teclado, las flechas izquierda y derecha
export function ChatOutfitCarousel({ outfits, items, onAnother, disabled }: ChatOutfitCarouselProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const reduceMotion = useReducedMotion()
  // Solo los outfits que aun tienen al menos 2 prendas en tu closet (pudiste borrar alguna)
  const shown = outfits.filter((outfit) => outfit.itemIds.filter((id) => items.some((item) => item.id === id)).length >= 2)

  if (shown.length === 0) return null
  if (shown.length === 1) {
    return (
      <div className="max-w-lg">
        <ChatOutfitCard outfit={shown[0]} items={items} onAnother={onAnother} disabled={disabled} />
      </div>
    )
  }

  // Que tarjeta quedo al frente segun cuanto se deslizo la fila
  function handleScroll() {
    const list = listRef.current
    const first = list?.firstElementChild as HTMLElement | null
    if (!list || !first) return
    const step = first.offsetWidth + parseFloat(getComputedStyle(list).columnGap || '0')
    const atEnd = list.scrollLeft >= list.scrollWidth - list.clientWidth - 2
    setActive(atEnd ? shown.length - 1 : Math.min(shown.length - 1, Math.round(list.scrollLeft / step)))
  }

  function goTo(index: number) {
    const list = listRef.current
    const target = list?.children[index] as HTMLElement | undefined
    if (!list || !target) return
    list.scrollTo({ left: target.offsetLeft - list.offsetLeft - 4, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.target !== event.currentTarget) return
    if (event.key === 'ArrowRight') goTo(Math.min(shown.length - 1, active + 1))
    else if (event.key === 'ArrowLeft') goTo(Math.max(0, active - 1))
    else return
    event.preventDefault()
  }

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <p className="text-xs font-medium text-muted-foreground tabular-nums" aria-live="polite">
            Outfit {active + 1} de {shown.length}
          </p>
          {/* Puntos: el del outfit al frente se estira como pastilla */}
          <div className="flex items-center gap-1">
            {shown.map((outfit, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Ver outfit ${index + 1}: ${outfit.title || 'Outfit'}`}
                aria-current={index === active}
                onClick={() => goTo(index)}
                className="flex h-6 items-center px-0.5"
              >
                <span
                  className={cn(
                    'block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out',
                    index === active ? 'w-5 bg-foreground' : 'w-1.5 bg-muted-foreground/35',
                  )}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="hidden items-center gap-1 sm:flex">
          <Button variant="outline" size="icon-sm" className="rounded-full" aria-label="Outfit anterior" disabled={active === 0} onClick={() => goTo(active - 1)}>
            <ChevronLeft strokeWidth={1.75} />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            className="rounded-full"
            aria-label="Siguiente outfit"
            disabled={active === shown.length - 1}
            onClick={() => goTo(active + 1)}
          >
            <ChevronRight strokeWidth={1.75} />
          </Button>
        </div>
      </div>
      <div
        ref={listRef}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Outfits sugeridos"
        tabIndex={0}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        className="-mx-1 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain rounded-2xl px-1 pb-1 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-scrollbar]:hidden"
      >
        {shown.map((outfit, index) => (
          <div
            key={index}
            role="group"
            aria-roledescription="outfit"
            aria-label={`${index + 1} de ${shown.length}`}
            className={cn(
              // Ancho en porcentaje: nunca caben todas, asi cada una puede quedar al frente
              'flex w-[88%] shrink-0 snap-start transition-opacity duration-200 ease-out sm:w-[70%] lg:w-[60%] [&>article]:w-full',
              index !== active && 'opacity-60',
            )}
          >
            <ChatOutfitCard outfit={outfit} items={items} onAnother={onAnother} disabled={disabled} />
          </div>
        ))}
      </div>
    </div>
  )
}
