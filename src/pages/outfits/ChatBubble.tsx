import { RotateCcw } from 'lucide-react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'
import type { ClosetItem } from '@/lib/clothing'
import type { ChatMessage, SendOrigin } from '@/lib/outfitChat'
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
    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
      <BrandMark className="size-5" />
    </span>
  )
}

// Un mensaje de la platica: tus preguntas a la derecha en negro; las respuestas a la izquierda
// con sus outfits y ventas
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
        <div className="flex flex-col items-start gap-2 pt-1">
          <p className="text-muted-foreground">{message.text}</p>
          {message.retry && (
            <Button variant="outline" size="sm" className="rounded-full" disabled={disabled} onClick={(event) => onAsk(message.retry!, event.currentTarget.getBoundingClientRect())}>
              <RotateCcw />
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
      <div className="flex min-w-0 flex-1 flex-col gap-4 pt-1">
        <p className="whitespace-pre-line">{message.text}</p>
        {message.outfits.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {message.outfits.map((outfit, index) => (
              <ChatOutfitCard key={index} outfit={outfit} items={items} />
            ))}
          </div>
        )}
        {message.listingIds.length > 0 && <ChatListings ids={message.listingIds} />}
        {isLast && message.suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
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
        className="max-w-[85%] rounded-3xl rounded-br-lg bg-foreground px-4 py-2.5 whitespace-pre-line text-background will-change-transform"
      >
        {text}
      </p>
    </div>
  )
}

// Mientras el asistente piensa: tres puntos que laten (en lugar de un spinner)
export function ChatTyping() {
  return (
    <div role="status" aria-label="El asistente esta escribiendo" className="flex items-center gap-3">
      <AssistantAvatar />
      <span className="flex gap-1">
        {[0, 150, 300].map((delay) => (
          <span key={delay} className="size-2 animate-pulse rounded-full bg-muted-foreground/60" style={{ animationDelay: `${delay}ms` }} />
        ))}
      </span>
    </div>
  )
}
