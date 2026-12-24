// Funcion del servidor del asistente de outfits: el usuario pregunta como vestirse y Gemini responde
// usando SOLO las prendas de su closet y las ventas activas del marketplace.
// Vive aqui (y no en la app) para que la clave de Gemini nunca llegue al navegador.
// No guarda la platica: la app manda los ultimos mensajes en cada pregunta y aqui solo se cuenta
// cuantas preguntas hizo cada quien (para el limite diario).
import { createClient } from 'npm:@supabase/supabase-js@2'

// El mismo modelo del escaneo, en su nivel gratis
const MODEL = 'gemini-3.5-flash-lite'
// Preguntas por usuario en 24 horas
const USER_DAILY_LIMIT = 20
// Tope de toda la app al dia, para dejarle cupo gratis al escaneo de prendas (usan la misma clave)
const GLOBAL_DAILY_LIMIT = 400
// Lo que se le manda a la IA: suficiente para elegir bien sin gastar de mas
const MAX_CLOSET = 250
const MAX_LISTINGS = 60
const MAX_HISTORY = 10
const MAX_MESSAGE = 500
const MAX_HISTORY_TEXT = 1200

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

type Turn = { role: 'user' | 'assistant'; text: string }
type Weather = { temperature: number; sky: string; city: string }
type Body = { message?: unknown; history?: unknown; weather?: unknown; city?: unknown }

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Metodo no permitido' }, 405)

  // Solo usuarios con sesion
  const authorization = req.headers.get('Authorization') ?? ''
  const { data: auth } = await admin.auth.getUser(authorization.replace('Bearer ', ''))
  const user = auth.user
  if (!user) return json({ error: 'Inicia sesion para usar el asistente' }, 401)

  let body: Body
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Datos invalidos' }, 400)
  }
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, MAX_MESSAGE) : ''
  if (!message) return json({ error: 'Escribe una pregunta' }, 400)
  const history = readHistory(body.history)
  const weather = readWeather(body.weather)
  const city = typeof body.city === 'string' ? body.city.slice(0, 60) : ''

  // Limites: 20 preguntas por usuario en 24 horas y un tope diario para toda la app
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const [mine, everyone] = await Promise.all([
    admin.from('outfit_chat_uses').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('ok', true).gte('created_at', dayAgo),
    admin.from('outfit_chat_uses').select('id', { count: 'exact', head: true }).gte('created_at', dayAgo),
  ])
  const used = mine.count ?? 0
  if (used >= USER_DAILY_LIMIT) {
    return json({ error: 'limite', message: `Ya usaste tus ${USER_DAILY_LIMIT} preguntas de hoy. Mientras, prueba con Sorprendeme.` }, 429)
  }
  if ((everyone.count ?? 0) >= GLOBAL_DAILY_LIMIT) {
    return json({ error: 'tope', message: 'El asistente esta muy ocupado. Vuelve mañana o prueba con Sorprendeme.' }, 429)
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY')
  if (!apiKey) return json({ error: 'El asistente aun no esta configurado' }, 503)

  // Se lee con la sesion del usuario: la base aplica sus reglas (su closet, ventas visibles para el)
  const asUser = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
  })
  const [closetRes, listingsRes] = await Promise.all([
    asUser
      .from('items')
      .select('id, name, type, seasons, colors, brand, team, decade')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })
      .limit(MAX_CLOSET),
    asUser
      .from('listings')
      .select('id, title, type, brand, price, size, seasons, colors, condition, city')
      .eq('status', 'disponible')
      .neq('seller_id', user.id)
      .order('created_at', { ascending: false })
      .limit(MAX_LISTINGS * 2),
  ])
  if (closetRes.error || listingsRes.error) {
    console.error('Lectura', closetRes.error ?? listingsRes.error)
    return json({ error: 'No se pudo leer tu closet. Intenta de nuevo.' }, 500)
  }
  // Primero las ventas de su ciudad
  const listingRows = [...(listingsRes.data ?? [])]
    .sort((a, b) => Number(b.city === city) - Number(a.city === city))
    .slice(0, MAX_LISTINGS)

  // Ids cortos (p1, v1...) en lugar de los largos: menos texto para la IA y solo puede elegir de aqui
  const closetIds = new Map<string, string>()
  const closet = (closetRes.data ?? []).map((item, index) => {
    const short = `p${index + 1}`
    closetIds.set(short, item.id)
    return compact({ id: short, nombre: item.name, tipo: item.type, temporadas: item.seasons, colores: item.colors, marca: item.brand, equipo: item.team, decada: item.decade })
  })
  const listingIds = new Map<string, string>()
  const listings = listingRows.map((row, index) => {
    const short = `v${index + 1}`
    listingIds.set(short, row.id)
    return compact({ id: short, titulo: row.title, tipo: row.type, marca: row.brand, precio: row.price, talla: row.size, estado: row.condition, temporadas: row.seasons, colores: row.colors, ciudad: row.city })
  })

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      model: MODEL,
      system_instruction: instructions({ closet, listings, weather, city }),
      input: [{ type: 'text', text: conversation(history, message) }],
      response_format: { type: 'text', mime_type: 'application/json', schema },
    }),
  })

  if (!response.ok) {
    console.error('Gemini', response.status, await response.text())
    await admin.from('outfit_chat_uses').insert({ user_id: user.id, ok: false })
    if (response.status === 429) {
      return json({ error: 'tope', message: 'El asistente esta muy ocupado en este momento. Intenta en un rato o prueba con Sorprendeme.' }, 429)
    }
    return json({ error: 'El asistente no pudo responder. Intenta de nuevo.' }, 502)
  }

  const interaction = await response.json()
  let answer: RawAnswer
  try {
    answer = JSON.parse(readText(interaction))
  } catch {
    console.error('Respuesta no es JSON')
    await admin.from('outfit_chat_uses').insert({ user_id: user.id, ok: false })
    return json({ error: 'El asistente no pudo responder. Intenta de nuevo.' }, 502)
  }

  // Solo pasan prendas y ventas que existen: si la IA inventara un id, se descarta
  const outfits = (answer.outfits ?? [])
    .slice(0, 3)
    .map((outfit) => ({
      title: String(outfit.titulo ?? '').slice(0, 60),
      itemIds: unique((outfit.prendas ?? []).map((id) => closetIds.get(id)).filter((id): id is string => !!id)).slice(0, 8),
    }))
    .filter((outfit) => outfit.itemIds.length >= 2)
  const listingMatches = unique((answer.ventas ?? []).map((id) => listingIds.get(id)).filter((id): id is string => !!id)).slice(0, 4)

  await admin.from('outfit_chat_uses').insert({ user_id: user.id, ok: true })
  return json({
    reply: String(answer.respuesta ?? '').slice(0, 1500),
    outfits,
    listingIds: listingMatches,
    suggestions: (answer.sugerencias ?? []).map((s) => String(s).slice(0, 60)).slice(0, 3),
    remaining: USER_DAILY_LIMIT - used - 1,
  })
})

type RawAnswer = {
  respuesta?: string
  outfits?: { titulo?: string; prendas?: string[] }[]
  ventas?: string[]
  sugerencias?: string[]
}

const schema = {
  type: 'object',
  properties: {
    respuesta: { type: 'string', description: 'Lo que le dices al usuario, corto y amable' },
    outfits: {
      type: 'array',
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          titulo: { type: 'string', description: 'Nombre corto del outfit, ej. "Casual de domingo"' },
          prendas: { type: 'array', items: { type: 'string' }, description: 'Ids de prendas del closet (p1, p2...)' },
        },
        required: ['titulo', 'prendas'],
      },
    },
    ventas: { type: 'array', maxItems: 4, items: { type: 'string' }, description: 'Ids de ventas del marketplace (v1, v2...)' },
    sugerencias: { type: 'array', maxItems: 3, items: { type: 'string' }, description: 'Preguntas cortas que el usuario podria hacer despues' },
  },
  required: ['respuesta', 'outfits', 'ventas', 'sugerencias'],
}

function instructions({ closet, listings, weather, city }: { closet: object[]; listings: object[]; weather: Weather | null; city: string }) {
  const today = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' })
  return `Eres el asistente de estilo de Niche, una app mexicana de closet digital y reventa de ropa entre personas.
Ayudas al usuario a armar outfits con SU ropa, le das ideas de estilo y le recomiendas prendas del marketplace cuando le falta algo.

Reglas:
- Los outfits solo pueden usar prendas del CLOSET, por su id (p1, p2...). Nunca inventes prendas ni ids.
- Un outfit lleva: una prenda de arriba y una de abajo (o una prenda completa como vestido, jumpsuit u overol), y zapatos si tiene. Puede sumar chamarra, gorra, bolsa o mochila y un accesorio cuando tenga sentido. Nunca dos prendas del mismo tipo de lugar (por ejemplo dos pantalones).
- Respeta temporada, clima y la ocasion que pida. Si una prenda no tiene temporadas, sirve para todas.
- Si le falta algo para el outfit que pide (por ejemplo no tiene zapatos), dilo con naturalidad y, si hay, recomienda ventas del MARKETPLACE por su id (v1, v2...). Recomienda ventas tambien cuando pregunte que comprar o que le falta. No recomiendes ventas si no vienen al caso.
- Si el closet esta vacio, explicale que primero agregue prendas en Closet y, si sirve, recomienda ventas.
- Si pregunta algo que no tiene que ver con ropa, moda o la app, responde amable que solo puedes ayudar con outfits y estilo.
- Mas de un outfit solo si pide opciones; normalmente uno o dos.
- En la respuesta menciona las prendas por su nombre, nunca por su id. Maximo 3 frases cortas, tono cercano de amigo que sabe de moda, sin exagerar.
- Escribe en español sin acentos, pero con ñ donde la palabra la lleva (Otoño, mañana). Sin signos de apertura (¿ ¡) y sin emojis.
- sugerencias: 2 o 3 preguntas cortas que podria hacer despues, escritas como el usuario (ej. "Algo mas formal", "Cambia los zapatos").

Hoy es ${today}.${weather ? ` Clima ahora en ${weather.city}: ${weather.temperature} grados, ${weather.sky}.` : ''}${city && !weather ? ` Vive en ${city}.` : ''}

CLOSET (${closet.length} prendas):
${JSON.stringify(closet)}

MARKETPLACE (ventas disponibles de otras personas, primero las de su ciudad):
${JSON.stringify(listings)}`
}

// La platica reciente en texto, para que la IA entienda "cambia los zapatos" o "otro mas formal"
function conversation(history: Turn[], message: string) {
  const lines = history.map((turn) => `${turn.role === 'user' ? 'Usuario' : 'Asistente'}: ${turn.text}`)
  return `${lines.length ? `Platica hasta ahora:\n${lines.join('\n')}\n\n` : ''}Usuario: ${message}`
}

function readHistory(value: unknown): Turn[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((turn): turn is Turn => (turn?.role === 'user' || turn?.role === 'assistant') && typeof turn?.text === 'string')
    .slice(-MAX_HISTORY)
    .map((turn) => ({ role: turn.role, text: turn.text.slice(0, MAX_HISTORY_TEXT) }))
}

function readWeather(value: unknown): Weather | null {
  const w = value as Partial<Weather> | null
  if (!w || typeof w.temperature !== 'number' || typeof w.sky !== 'string') return null
  return { temperature: Math.round(w.temperature), sky: w.sky.slice(0, 20), city: String(w.city ?? '').slice(0, 60) }
}

// deno-lint-ignore no-explicit-any -- la respuesta de la API de Gemini no trae tipos en Deno
function readText(interaction: any): string {
  if (typeof interaction.output_text === 'string') return interaction.output_text
  let text = ''
  for (const step of interaction.steps ?? []) {
    if (step.type !== 'model_output') continue
    for (const block of step.content ?? []) if (block.type === 'text') text += block.text ?? ''
  }
  return text
}

// Quita campos vacios para mandar menos texto
function compact(record: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(record).filter(([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)),
  )
}

function unique<T>(list: T[]) {
  return [...new Set(list)]
}
