import { Briefcase, Heart, type LucideIcon, ShoppingBag, Sun } from 'lucide-react'
import type { SendOrigin } from '@/lib/outfitChat'
import { AssistantAvatar } from './ChatBubble'

const starters: { icon: LucideIcon; text: string }[] = [
  { icon: Sun, text: 'Outfit para hoy segun el clima' },
  { icon: Heart, text: 'Algo para una cita' },
  { icon: Briefcase, text: 'Un look para la oficina' },
  { icon: ShoppingBag, text: 'Que me falta comprar' },
]

type ChatWelcomeProps = {
  onAsk: (text: string, origin?: SendOrigin) => void
  disabled: boolean
  // Sin prendas: avisa que agregue al closet (igual puede preguntar y ver ventas)
  hasItems: boolean
}

// Antes de la primera pregunta: saludo y preguntas para empezar con un toque
export function ChatWelcome({ onAsk, disabled, hasItems }: ChatWelcomeProps) {
  return (
    <div className="flex flex-col gap-6 py-6 md:py-10">
      <div className="flex flex-col items-start gap-3">
        <AssistantAvatar />
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Que te pones hoy?</h2>
        <p className="max-w-md text-muted-foreground">
          {hasItems
            ? 'Preguntame como combinar tu ropa. Armo outfits con las prendas de tu closet y, si te falta algo, te enseño opciones del marketplace.'
            : 'Agrega prendas a tu closet para que arme outfits con tu ropa. Mientras, puedo enseñarte opciones del marketplace.'}
          {hasItems && ' Toca Sorprendeme para uno al azar.'}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {starters.map(({ icon: Icon, text }) => (
          <button
            key={text}
            type="button"
            disabled={disabled}
            onClick={(event) => onAsk(text, event.currentTarget.getBoundingClientRect())}
            className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 text-left text-sm font-medium transition-[background-color,scale] duration-150 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98] disabled:opacity-50"
          >
            <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}
