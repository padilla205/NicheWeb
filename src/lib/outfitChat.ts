// Mensajes del asistente de outfits. La platica vive solo en la memoria de la app: no se guarda
// en la base de datos y se borra al recargar la pagina

export type ChatOutfit = {
  title: string
  // Prendas del closet del usuario (ya revisadas por el servidor)
  itemIds: string[]
  // Lo armo Sorprendeme (sin IA): "Otra opcion" vuelve a tirar al azar en vez de preguntar
  random?: boolean
}

export type ChatMessage =
  | { id: string; role: 'user'; text: string }
  | {
      id: string
      role: 'assistant'
      text: string
      outfits: ChatOutfit[]
      // Ventas del marketplace que recomienda
      listingIds: string[]
      // Preguntas que el usuario puede tocar para seguir
      suggestions: string[]
    }
  // Algo salio mal (limite diario, sin conexion...). retry = la pregunta que se puede reintentar
  | { id: string; role: 'error'; text: string; retry?: string }

// Lo que responde la funcion asistente-outfits
export type ChatReply = {
  reply: string
  outfits: ChatOutfit[]
  listingIds: string[]
  suggestions: string[]
  remaining: number
}

// Lugar de la pantalla de donde sale un mensaje al enviarlo (la caja, Sorprendeme o una sugerencia):
// la burbuja nueva arranca ahi y sube hasta su lugar en la platica
export type SendOrigin = DOMRect

// Preguntas que el asistente puede contestar por dia (el servidor tiene el mismo numero)
export const CHAT_MESSAGES_PER_DAY = 20

// Largo maximo de una pregunta (el servidor corta en el mismo numero)
export const CHAT_MAX_LENGTH = 500
