import { AlertCircle, RotateCcw } from 'lucide-react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'
import type { ClosetItem } from '@/lib/clothing'
import type { ChatMessage, SendOrigin } from '@/lib/outfitChat'
import { cn } from '@/lib/utils'
import { ChatListings } from './ChatListings'
import { ChatOutfitCard } from './ChatOutfitCard'

type ChatBubbleProps = {
  message: ChatMessage
  items: ClosetItem[]
  // Solo el ultimo mensaje muestra las preguntas para seguir
  isLast: boolean
  onAsk: (text: string, origin?: SendOrigin) => void
  disabled: boolean
  // Solo en el mensaje que acabas de mandar: de donde sale volando
  flyFrom?: SendOrigin | null
}

// El circulo con la chamarra de Niche junto a lo que dice el asistente
export function AssistantAvatar() {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background ring-1 ring-border"
    >
      <BrandMark className="size-4" />
    </span>
  )
}

// Un mensaje de la platica: tus preguntas a la derecha en alto contraste; las respuestas del
// asistente a la izquierda dentro de una burbuja con borde, seguidas de outfits y ventas
export function ChatBubble({ message, items, isLast, onAsk, disabled, flyFrom }: ChatBubbleProps) {
  const reduceMotion = useReducedMotion()
  const enter = reduceMotion
    ? {}
    : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2, ease: 'easeOut' as const } }

  if (message.role === 'user') return <UserBubble text={message.text} flyFrom={reduceMotion ? null : flyFrom} />

  if (message.role === 'error') {
    return (
      <motion.div {...enter} role="alert" className="flex items-start gap-3">
        <AssistantAvatar />
        <div className="flex max-w-[90%] flex-col items-start gap-2.5 rounded-2xl rounded-tl-md border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="flex items-start gap-2 text-sm text-foreground">
            <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" strokeWidth={1.75} />
            <span>{message.text}</span>
          </p>
          {message.retry && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={disabled}
              onClick={(event) => onAsk(message.retry!, event.currentTarget.getBoundingClientRect())}
            >
              <RotateCcw strokeWidth={1.75} />
              Intentar de nuevo
            </Button>
          )}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div {...enter} className="flex items-start gap-3">
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="max-w-[92%] self-start rounded-3xl rounded-tl-md border border-border bg-background px-4 py-3 text-[15px] leading-relaxed whitespace-pre-line md:text-sm">
          {message.text}
        </div>
        {message.outfits.length > 0 && (
          <div className={cn('grid gap-3', message.outfits.length > 1 ? 'sm:grid-cols-2' : 'max-w-lg')}>
            {message.outfits.map((outfit, index) => (
              <ChatOutfitCard key={index} outfit={outfit} items={items} />
            ))}
          </div>
        )}
        {message.listingIds.length > 0 && <ChatListings ids={message.listingIds} />}
        {isLast && message.suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-0.5">
            {message.suggestions.map((suggestion) => (
              <Button
                key={suggestion}
                variant="outline"
                size="sm"
                className="touch-target rounded-full"
                disabled={disabled}
                onClick={(event) => onAsk(suggestion, event.currentTarget.getBoundingClientRect())}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

// Resorte de la burbuja al subir: rapido, sin rebotar de mas
const rise = { type: 'spring', visualDuration: 0.3, bounce: 0.18 } as const

// Tu mensaje. Al mandarlo nace donde estaba el texto (la caja de abajo o el boton que tocaste) y
// sube hasta su lugar en la platica, como si el texto se despegara de la caja
function UserBubble({ text, flyFrom }: { text: string; flyFrom?: SendOrigin | null }) {
  const ref = useRef<HTMLParagraphElement>(null)

  // Antes de pintar: se mide donde quedo y se mueve de regreso al lugar de origen, para animar desde ahi
  useLayoutEffect(() => {
    const bubble = ref.current
    if (!bubble || !flyFrom) return
    // Se mide sin ningun movimiento puesto (en desarrollo React corre esto dos veces)
    bubble.style.transform = 'none'
    const end = bubble.getBoundingClientRect()
    // Alineada a la derecha y por abajo con el origen
    const x = flyFrom.right - end.right
    const y = flyFrom.bottom - end.bottom
    // Se coloca en el origen ya mismo (motion empieza a mover en el siguiente cuadro y se veria un
    // parpadeo en su lugar final)
    bubble.style.transform = `translateX(${x}px) translateY(${y}px) scale(0.92)`
    bubble.style.opacity = '0.4'
    animate(bubble, { x: [x, 0], y: [y, 0], scale: [0.92, 1], opacity: [0.4, 1] }, rise)
    // Solo al nacer: si despues cambia flyFrom, la burbuja ya esta en su lugar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex justify-end">
      <p
        ref={ref}
        style={{ transformOrigin: 'bottom right' }}
        className="max-w-[85%] rounded-3xl rounded-br-md bg-foreground px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line text-background will-change-transform md:text-sm"
      >
        {text}
      </p>
    </div>
  )
}

// Mientras el asistente piensa: tres puntos que laten dentro de una burbuja con borde
export function ChatTyping() {
  return (
    <div role="status" aria-label="El asistente esta escribiendo" className="flex items-center gap-3">
      <AssistantAvatar />
      <span className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-border bg-background px-4 py-3.5">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </div>
  )
}
