import { Cloud, CloudRain, Snowflake, SquarePen, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useCityCenter } from '@/hooks/useCityCenter'
import { useChatMessagesLeft, useOutfitChat } from '@/hooks/useOutfitChat'
import { useUserLocation } from '@/hooks/useUserLocation'
import { useWeather, type Weather } from '@/hooks/useWeather'
import type { ClosetItem } from '@/lib/clothing'
import { getCityLabel } from '@/lib/locations'
import type { ChatOutfit, SendOrigin } from '@/lib/outfitChat'
import { generateOutfit, type OptionalSlot, weatherSuggestion } from '@/lib/outfits'
import { AssistantAvatar, ChatBubble } from './ChatBubble'
import { ChatComposer } from './ChatComposer'
import { ChatThinking } from './ChatThinking'
import { ChatWelcome } from './ChatWelcome'

type OutfitChatProps = {
  items: ClosetItem[]
  // Combinaciones ya guardadas, para que Sorprendeme no las repita
  savedKeys: string[]
}

const skyIcons: Record<Weather['sky'], typeof Sun> = {
  despejado: Sun,
  nublado: Cloud,
  lluvia: CloudRain,
  nieve: Snowflake,
}

// Misma forma que comboKey: los ids ordenados
const keyOf = (ids: string[]) => [...ids].sort().join('|')

// Asistente de outfits enmarcado como espacio propio: cabecera fija con contexto del closet y
// clima, zona de platica con scroll interno y caja de escritura integrada abajo
export function OutfitChat({ items, savedKeys }: OutfitChatProps) {
  const { messages, send, isSending, reset, addLocal } = useOutfitChat()
  const { data: remaining } = useChatMessagesLeft()
  // El clima de tu ciudad (si la elegiste) ayuda a contestar "que me pongo hoy"
  const location = useUserLocation()
  const { data: weather } = useWeather(useCityCenter(location))
  const city = location ? getCityLabel(location) : undefined
  const endRef = useRef<HTMLDivElement>(null)
  // De donde sale el ultimo mensaje que mandaste (para que su burbuja suba desde ahi)
  const [origin, setOrigin] = useState<SendOrigin | null>(null)
  const lastUserId = [...messages].reverse().find((m) => m.role === 'user')?.id

  // Cada mensaje nuevo se trae a la vista dentro del contenedor del chat
  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, isSending])

  function ask(text: string, from?: SendOrigin) {
    if (isSending) return
    setOrigin(from ?? null)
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
      outfits: [{ title: 'Al azar', itemIds, random: true }],
      listingIds: [],
      suggestions: ['Otro parecido', 'Hazlo mas formal'],
    })
  }

  // "Otra opcion" en una tarjeta: si salio al azar se vuelve a tirar (sin gastar preguntas); si la
  // armo la IA, se le pide otra combinacion en lugar de esa
  function another(outfit: ChatOutfit, from: SendOrigin) {
    if (outfit.random) surprise(from)
    else ask(`Dame otra opcion en lugar de "${outfit.title || 'ese outfit'}"`, from)
  }

  const blocked = isSending || remaining === 0
  const WeatherIcon = weather ? skyIcons[weather.sky] : null
  const closetSummary =
    items.length === 0
      ? 'Agrega prendas a tu closet'
      : `${items.length} ${items.length === 1 ? 'prenda' : 'prendas'} en tu closet`

  return (
    <section
      aria-label="Asistente de outfits"
      className="flex h-[calc(100dvh-var(--nav-h)-11.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[26rem] flex-col overflow-hidden rounded-3xl border-2 border-border bg-card md:h-[calc(100dvh-11rem)] md:min-h-[32rem]"
    >
      {/* Cabecera del chat: identidad, resumen del closet, clima y reinicio de platica */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 md:px-5 md:py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <AssistantAvatar />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold tracking-tight">Asistente de outfits</h2>
            <p className="truncate text-xs text-muted-foreground tabular-nums">{closetSummary}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {weather && city && WeatherIcon && (
            <span
              className="hidden items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground tabular-nums sm:inline-flex"
              title={`Clima en ${city}`}
            >
              <WeatherIcon aria-hidden className="size-3.5 shrink-0" strokeWidth={1.5} />
              <span>{weather.temperature}°C</span>
              <span aria-hidden className="text-border">
                ·
              </span>
              <span className="max-w-28 truncate">{city}</span>
            </span>
          )}
          {messages.length > 0 && (
            <Button variant="outline" size="sm" className="rounded-full" onClick={reset} disabled={isSending}>
              <SquarePen strokeWidth={1.75} />
              Nueva platica
            </Button>
          )}
        </div>
      </header>

      {/* Zona de mensajes con scroll propio */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-5 md:px-6 md:py-6">
        {messages.length === 0 ? (
          <ChatWelcome onAsk={ask} disabled={blocked} hasItems={items.length > 0} />
        ) : (
          <div className="flex flex-col gap-5" aria-live="polite">
            {messages.map((message, index) => (
              <ChatBubble
                key={message.id}
                message={message}
                items={items}
                isLast={index === messages.length - 1}
                onAsk={ask}
                onAnother={another}
                disabled={blocked}
                flyFrom={message.id === lastUserId ? origin : null}
              />
            ))}
            {isSending && <ChatThinking items={items} />}
          </div>
        )}
        <div ref={endRef} className="h-px shrink-0 scroll-mb-4" />
      </div>

      {/* Pie del chat con la caja de escritura integrada */}
      <div className="shrink-0 border-t border-border bg-card px-3 py-3 md:px-4 md:py-3.5">
        <ChatComposer onSend={ask} onSurprise={surprise} disabled={isSending} remaining={remaining} />
      </div>
    </section>
  )
}
