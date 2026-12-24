import { SquarePen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useCityCenter } from '@/hooks/useCityCenter'
import { useChatMessagesLeft, useOutfitChat } from '@/hooks/useOutfitChat'
import { useUserLocation } from '@/hooks/useUserLocation'
import { useWeather } from '@/hooks/useWeather'
import type { ClosetItem } from '@/lib/clothing'
import type { SendOrigin } from '@/lib/outfitChat'
import { getCityLabel } from '@/lib/locations'
import { generateOutfit, type OptionalSlot, weatherSuggestion } from '@/lib/outfits'
import { ChatBubble, ChatTyping } from './ChatBubble'
import { ChatComposer } from './ChatComposer'
import { ChatWelcome } from './ChatWelcome'

type OutfitChatProps = {
  items: ClosetItem[]
  // Combinaciones ya guardadas, para que Sorprendeme no las repita
  savedKeys: string[]
}

// Misma forma que comboKey: los ids ordenados
const keyOf = (ids: string[]) => [...ids].sort().join('|')

// Asistente de outfits: platica con la IA que arma outfits con tu closet y recomienda ventas.
// Ocupa toda la seccion: los mensajes arriba y la caja para escribir pegada abajo
export function OutfitChat({ items, savedKeys }: OutfitChatProps) {
  const { messages, send, isSending, reset, addLocal } = useOutfitChat()
  const { data: remaining } = useChatMessagesLeft()
  // El clima de tu ciudad (si la elegiste) ayuda a contestar "que me pongo hoy"
  const location = useUserLocation()
  const { data: weather } = useWeather(useCityCenter(location))
  const endRef = useRef<HTMLDivElement>(null)
  // De donde sale el ultimo mensaje que mandaste (para que su burbuja suba desde ahi)
  const [origin, setOrigin] = useState<SendOrigin | null>(null)
  const lastUserId = [...messages].reverse().find((m) => m.role === 'user')?.id

  // Cada mensaje nuevo se trae a la vista
  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, isSending])

  function ask(text: string, from?: SendOrigin) {
    if (isSending) return
    setOrigin(from ?? null)
    const city = location ? getCityLabel(location) : undefined
    send({ text, items, city, weather: weather && city ? { ...weather, city } : undefined })
  }

  // Outfit al azar con tus prendas, sin la IA: segun el clima si lo hay y sin repetir lo que ya salio
  function surprise(from?: SendOrigin) {
    if (isSending) return
    setOrigin(from ?? null)
    const suggestion = weather ? weatherSuggestion(weather) : null
    const optional: OptionalSlot[] = suggestion?.jacket ? ['chamarra'] : []
    const shown = messages.flatMap((m) => (m.role === 'assistant' ? m.outfits.map((o) => keyOf(o.itemIds)) : []))
    const { pieces } = generateOutfit({
      items,
      seasons: suggestion?.seasons ?? [],
      optional,
      locked: {},
      seen: new Set([...shown, ...savedKeys]),
    })
    const itemIds = Object.values(pieces).map((item) => item!.id)
    if (itemIds.length < 2) {
      addLocal('Sorprendeme', {
        text: 'Necesito mas prendas para sorprenderte: agrega al menos algo de arriba y algo de abajo a tu closet.',
        outfits: [],
        listingIds: [],
        suggestions: [],
      })
      return
    }
    addLocal('Sorprendeme', {
      text: suggestion ? `Uno al azar con tu ropa. ${suggestion.label}, asi que lo arme para este clima.` : 'Uno al azar con tu ropa.',
      outfits: [{ title: 'Al azar', itemIds }],
      listingIds: [],
      suggestions: ['Otro parecido', 'Hazlo mas formal'],
    })
  }

  const blocked = isSending || remaining === 0

  return (
    <section
      aria-label="Asistente de outfits"
      className="flex min-h-[calc(100dvh-14rem)] flex-col gap-6 md:min-h-[calc(100dvh-11rem)]"
    >
      <div className="flex flex-1 flex-col gap-6">
        {messages.length === 0 ? (
          <ChatWelcome onAsk={ask} disabled={blocked} hasItems={items.length > 0} />
        ) : (
          <>
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={reset} disabled={isSending}>
                <SquarePen />
                Nueva platica
              </Button>
            </div>
            <div className="flex flex-col gap-6" aria-live="polite">
              {messages.map((message, index) => (
                <ChatBubble
                  key={message.id}
                  message={message}
                  items={items}
                  isLast={index === messages.length - 1}
                  onAsk={ask}
                  disabled={blocked}
                  flyFrom={message.id === lastUserId ? origin : null}
                />
              ))}
              {isSending && <ChatTyping />}
            </div>
          </>
        )}
        <div ref={endRef} className="scroll-mb-48" />
      </div>
      {/* Pegada abajo: en celular arriba de la barra de navegacion */}
      <div className="sticky bottom-[calc(var(--nav-h)+0.5rem+env(safe-area-inset-bottom))] z-[1] -mx-1 rounded-[2rem] bg-background/90 p-1 backdrop-blur-md md:bottom-4">
        <ChatComposer onSend={ask} onSurprise={surprise} disabled={isSending} remaining={remaining} />
      </div>
    </section>
  )
}
