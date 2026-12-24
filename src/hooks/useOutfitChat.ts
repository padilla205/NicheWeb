import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { useCallback } from 'react'
import { useSession } from '@/hooks/useAuth'
import type { Weather } from '@/hooks/useWeather'
import { type ClosetItem, getTypeInfo } from '@/lib/clothing'
import { CHAT_MESSAGES_PER_DAY, type ChatMessage, type ChatReply } from '@/lib/outfitChat'
import { supabase } from '@/lib/supabase'

// La platica se guarda en la cache de la app (no en la base): sigue ahi si cambias de seccion y
// regresas, y se borra al recargar o al tocar "Nueva platica"
const CHAT_KEY = ['outfit-chat'] as const
// Mensajes recientes que se mandan para que el asistente entienda "cambia los zapatos"
const HISTORY_SIZE = 10

type SendInput = {
  text: string
  // Para describir los outfits anteriores por nombre
  items: ClosetItem[]
  weather?: Weather & { city: string }
  city?: string
}

const newId = () => crypto.randomUUID()

// Un mensaje anterior en texto: las respuestas incluyen los outfits por nombre de prenda
function toTurn(message: ChatMessage, items: ClosetItem[]) {
  if (message.role === 'user') return { role: 'user' as const, text: message.text }
  if (message.role !== 'assistant') return null
  const names = new Map(items.map((item) => [item.id, item.name || getTypeInfo(item.type).label]))
  const outfits = message.outfits.map(
    (outfit) => ` [Outfit "${outfit.title}": ${outfit.itemIds.map((id) => names.get(id) ?? 'prenda').join(', ')}]`,
  )
  return { role: 'assistant' as const, text: message.text + outfits.join('') }
}

// Manda una pregunta a la funcion asistente-outfits; el servidor lee el closet y el marketplace
async function askAssistant(input: SendInput, previous: ChatMessage[]): Promise<ChatReply> {
  const history = previous
    .slice(-HISTORY_SIZE)
    .map((message) => toTurn(message, input.items))
    .filter((turn) => turn !== null)
  const { data, error } = await supabase.functions.invoke('asistente-outfits', {
    body: { message: input.text, history, weather: input.weather, city: input.city },
  })
  if (error) {
    // El servidor explica que paso (limite diario, tope, etc.)
    const detail = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
    throw new Error(detail?.message ?? detail?.error ?? 'No se pudo contactar al asistente. Revisa tu conexion e intenta de nuevo.')
  }
  return data as ChatReply
}

export function useOutfitChat() {
  const queryClient = useQueryClient()
  const { data: messages = [] } = useQuery<ChatMessage[]>({
    queryKey: CHAT_KEY,
    queryFn: () => [],
    initialData: [],
    staleTime: Infinity,
    gcTime: Infinity,
  })
  const setMessages = useCallback(
    (update: (current: ChatMessage[]) => ChatMessage[]) =>
      queryClient.setQueryData<ChatMessage[]>(CHAT_KEY, (current = []) => update(current)),
    [queryClient],
  )

  const mutation = useMutation({
    mutationFn: (input: SendInput) => {
      // La historia es lo que habia antes de esta pregunta (sin errores)
      const previous = (queryClient.getQueryData<ChatMessage[]>(CHAT_KEY) ?? []).filter((m) => m.role !== 'error')
      setMessages((current) => [...current.filter((m) => m.role !== 'error'), { id: newId(), role: 'user', text: input.text }])
      return askAssistant(input, previous)
    },
    onSuccess: (reply) => {
      setMessages((current) => [
        ...current,
        { id: newId(), role: 'assistant', text: reply.reply, outfits: reply.outfits, listingIds: reply.listingIds, suggestions: reply.suggestions },
      ])
      queryClient.setQueryData(['chat-messages-left'], Math.max(0, reply.remaining))
    },
    onError: (error: Error, input) => {
      // Se quita la pregunta que fallo para poder reintentarla sin que quede repetida
      setMessages((current) => {
        const last = current[current.length - 1]
        const rest = last?.role === 'user' && last.text === input.text ? current.slice(0, -1) : current
        return [...rest, { id: newId(), role: 'error', text: error.message, retry: input.text }]
      })
      queryClient.invalidateQueries({ queryKey: ['chat-messages-left'] })
    },
  })

  const reset = useCallback(() => queryClient.setQueryData<ChatMessage[]>(CHAT_KEY, []), [queryClient])

  // Pregunta y respuesta que arma la app sola, sin la IA (Sorprendeme): no gasta preguntas del dia
  const addLocal = useCallback(
    (question: string, answer: Omit<Extract<ChatMessage, { role: 'assistant' }>, 'id' | 'role'>) =>
      setMessages((current) => [
        ...current.filter((m) => m.role !== 'error'),
        { id: newId(), role: 'user', text: question },
        { id: newId(), role: 'assistant', ...answer },
      ]),
    [setMessages],
  )

  return { messages, send: mutation.mutate, isSending: mutation.isPending, reset, addLocal }
}

// Cuantas preguntas le quedan hoy al usuario (cuenta las que salieron bien en las ultimas 24 horas)
export function useChatMessagesLeft() {
  const userId = useSession()?.user.id
  return useQuery({
    queryKey: ['chat-messages-left'],
    enabled: !!userId,
    queryFn: async () => {
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
      const { count, error } = await supabase
        .from('outfit_chat_uses')
        .select('id', { count: 'exact', head: true })
        .eq('ok', true)
        .gte('created_at', since)
      if (error) throw error
      return Math.max(0, CHAT_MESSAGES_PER_DAY - (count ?? 0))
    },
  })
}
