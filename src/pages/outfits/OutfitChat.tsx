import { SquarePen } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { useCityCenter } from '@/hooks/useCityCenter'
import { useChatMessagesLeft, useOutfitChat } from '@/hooks/useOutfitChat'
import { useUserLocation } from '@/hooks/useUserLocation'
import { useWeather } from '@/hooks/useWeather'
import type { ClosetItem } from '@/lib/clothing'
import { getCityLabel } from '@/lib/locations'
import { ChatBubble, ChatTyping } from './ChatBubble'
import { ChatComposer } from './ChatComposer'
import { ChatWelcome } from './ChatWelcome'

// Asistente de outfits: platica con la IA que arma outfits con tu closet y recomienda ventas
export function OutfitChat({ items }: { items: ClosetItem[] }) {
  const { messages, send, isSending, reset } = useOutfitChat()
  const { data: remaining } = useChatMessagesLeft()
  // El clima de tu ciudad (si la elegiste) ayuda a contestar "que me pongo hoy"
  const location = useUserLocation()
  const { data: weather } = useWeather(useCityCenter(location))
  const endRef = useRef<HTMLDivElement>(null)

  // Cada mensaje nuevo se trae a la vista
  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, isSending])

  function ask(text: string) {
    if (isSending) return
    const city = location ? getCityLabel(location) : undefined
    send({ text, items, city, weather: weather && city ? { ...weather, city } : undefined })
  }

  const blocked = isSending || remaining === 0

  return (
    <section aria-label="Asistente de outfits" className="flex flex-col gap-6">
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
              />
            ))}
            {isSending && <ChatTyping />}
          </div>
        </>
      )}
      <div ref={endRef} className="scroll-mb-40" />
      {/* Pegada abajo: en celular arriba de la barra de navegacion */}
      <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[1] -mx-1 rounded-[2rem] bg-background/90 p-1 backdrop-blur-md md:bottom-4">
        <ChatComposer onSend={ask} disabled={isSending} remaining={remaining} />
      </div>
    </section>
  )
}
