import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useSession } from '@/hooks/useAuth'
import { feedUserFromRow } from '@/hooks/usePosts'
import { useProfile } from '@/hooks/useProfile'
import type { Season } from '@/lib/clothing'
import type { Tables } from '@/lib/database.types'
import type { UserLocation } from '@/lib/locations'
import type {
  Delivery,
  Listing,
  ListingCondition,
  ListingFilters,
  ListingSort,
  ListingStatus,
} from '@/lib/marketplace'
import { deletePhotos, photoUrl, savePhotos } from '@/lib/photos'
import { supabase } from '@/lib/supabase'

// Ventas por bloque antes de "Ver mas"
const PAGE_SIZE = 12

export type NewListing = {
  photos: File[]
  title: string
  price: number
  size: string
  location: UserLocation
  delivery?: Delivery
  condition: ListingCondition
  type: string
  brand: string
  seasons: Season[]
  colors: string[]
  team?: string
  description: string
}

export type ListingRow = Tables<'listings'> & {
  seller: Pick<Tables<'profiles'>, 'username' | 'name' | 'avatar_path'>
}
type ListingsPage = { items: Listing[]; total: number }

// Fila de la base de datos (con su vendedor) -> lo que usan las pantallas
export function listingFromRow(row: ListingRow): Listing {
  return {
    id: row.id,
    seller: feedUserFromRow(row.seller),
    sellerId: row.seller_id,
    title: row.title,
    price: row.price,
    previousPrice: row.previous_price ?? undefined,
    size: row.size,
    location: { country: row.country, city: row.city },
    delivery:
      row.delivery_lat !== null && row.delivery_lng !== null
        ? { lat: row.delivery_lat, lng: row.delivery_lng, radiusKm: row.delivery_radius_km ?? undefined }
        : undefined,
    condition: row.condition as ListingCondition,
    status: row.status as ListingStatus,
    type: row.type,
    brand: row.brand,
    seasons: row.seasons as Season[],
    colors: row.colors,
    team: row.team ?? undefined,
    description: row.description,
    photoPaths: row.photos,
    photoUrls: row.photos.map((path) => photoUrl(path)),
    thumbUrl: row.photos[0] ? photoUrl(row.photos[0], true) : '',
    createdAt: new Date(row.created_at),
  }
}

// Columnas de la venta mas el usuario, nombre y foto del vendedor. Se nombra la llave (seller_id)
// porque ventas y perfiles tambien se conectan a traves de los chats, y Supabase no sabria cual usar
export const WITH_SELLER = '*, seller:profiles!listings_seller_id_fkey(username, name, avatar_path)'

export type ListingSearch = {
  query: string
  filters: ListingFilters
  // Solo ventas de esta ciudad
  onlyCity: UserLocation | null
  sort: ListingSort
  // Tu ubicacion y el centro de tu ciudad, para ordenar por cercania
  near: UserLocation | null
  center: { lat: number; lng: number } | null
}

// Busqueda del marketplace: Supabase filtra, ordena y manda de 12 en 12
export function useListings(search: ListingSearch) {
  const query = useInfiniteQuery({
    queryKey: ['listings', 'search', search],
    // Mientras llega la nueva busqueda se siguen viendo los resultados anteriores
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<ListingsPage> => {
      const { query: text, filters, onlyCity, sort, near, center } = search
      const { data, error } = await supabase.rpc('search_listings', {
        search: text,
        min_price: filters.minPrice,
        max_price: filters.maxPrice,
        sizes: filters.sizes,
        conditions: filters.conditions,
        colors: filters.colors,
        seasons: filters.seasons,
        brands: filters.brands,
        only_country: onlyCity?.country,
        only_city: onlyCity?.city,
        near_country: near?.country,
        near_city: near?.city,
        near_lat: center?.lat,
        near_lng: center?.lng,
        sort,
        page_offset: pageParam,
        page_limit: PAGE_SIZE,
      })
      if (error) throw error
      const result = data as { items: ListingRow[]; total: number }
      return { items: result.items.map(listingFromRow), total: result.total }
    },
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0)
      return loaded < last.total ? loaded : undefined
    },
  })

  return {
    listings: query.data?.pages.flatMap((page) => page.items) ?? [],
    total: query.data?.pages[0]?.total ?? 0,
    isPending: query.isPending,
    loadMore: () => {
      if (!query.isFetchingNextPage) query.fetchNextPage()
    },
  }
}

// Ventas de un perfil, de 12 en 12. Sin sellerId son las tuyas, incluidas las vendidas (solo tu las ves)
export function useMyListings(sellerId?: string) {
  const { id: myId } = useProfile()
  const userId = sellerId ?? myId
  const query = useInfiniteQuery({
    queryKey: ['listings', 'seller', userId],
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<ListingsPage> => {
      const { data, error, count } = await supabase
        .from('listings')
        .select(WITH_SELLER, { count: 'exact' })
        .eq('seller_id', userId)
        .order('created_at', { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1)
      if (error) throw error
      return { items: (data as ListingRow[]).map(listingFromRow), total: count ?? 0 }
    },
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0)
      return loaded < last.total ? loaded : undefined
    },
  })

  return {
    listings: query.data?.pages.flatMap((page) => page.items) ?? [],
    total: query.data?.pages[0]?.total ?? 0,
    isPending: query.isPending,
    loadMore: () => {
      if (!query.isFetchingNextPage) query.fetchNextPage()
    },
  }
}

// Una sola venta por su id; null si no existe (o ya se vendio y no es tuya). Funciona sin sesion
export function useListing(id: string | undefined) {
  return useQuery({
    queryKey: ['listings', 'one', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('listings').select(WITH_SELLER).eq('id', id!).maybeSingle()
      if (error) throw error
      return data ? listingFromRow(data as ListingRow) : null
    },
  })
}

// Varias ventas por id, en el mismo orden (las que recomienda el asistente de outfits). Las vendidas
// o que ya no existen no aparecen
export function useListingsByIds(ids: string[]) {
  return useQuery({
    queryKey: ['listings', 'ids', ids],
    enabled: ids.length > 0,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from('listings').select(WITH_SELLER).in('id', ids).neq('status', 'vendida')
      if (error) throw error
      const byId = new Map((data as ListingRow[]).map((row) => [row.id, listingFromRow(row)]))
      return ids.map((id) => byId.get(id)).filter((listing) => listing !== undefined)
    },
  })
}

// "Mas de este vendedor": sus otras ventas que aun no se venden (funciona sin sesion)
export function useMoreFromSeller(listing: Listing | null | undefined) {
  return useQuery({
    queryKey: ['listings', 'more', listing?.id],
    enabled: !!listing,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select(WITH_SELLER)
        .eq('seller_id', listing!.sellerId)
        .neq('id', listing!.id)
        .neq('status', 'vendida')
        .order('created_at', { ascending: false })
        .limit(8)
      if (error) throw error
      return (data as ListingRow[]).map(listingFromRow)
    },
  })
}

// "Te puede gustar": ventas disponibles del mismo tipo de prenda, de otras personas
export function useSimilarListings(listing: Listing | null | undefined) {
  return useQuery({
    queryKey: ['listings', 'similar', listing?.id],
    enabled: !!listing,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select(WITH_SELLER)
        .eq('type', listing!.type)
        .neq('seller_id', listing!.sellerId)
        .neq('status', 'vendida')
        .order('created_at', { ascending: false })
        .limit(8)
      if (error) throw error
      return (data as ListingRow[]).map(listingFromRow)
    },
  })
}

// Desde cuando esta el vendedor y cuantas ventas completo (lo cuenta la base de datos)
export function useSellerStats(sellerId: string | undefined) {
  return useQuery({
    queryKey: ['listings', 'seller-stats', sellerId],
    enabled: !!sellerId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('seller_stats', { seller: sellerId! })
      if (error) throw error
      const row = data[0]
      return row ? { memberSince: new Date(row.member_since), sold: Number(row.sold_count) } : null
    },
  })
}

// Tallas que existen en las ventas, para el filtro
export function useListingSizes() {
  return useQuery({
    queryKey: ['listings', 'sizes'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('listing_sizes')
      if (error) throw error
      return data.sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
    },
  }).data ?? []
}

// Marcas que existen en las ventas, para el filtro y las sugerencias al publicar
export function useListingBrands() {
  return useQuery({
    queryKey: ['listings', 'brands'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('listing_brands')
      if (error) throw error
      return data.sort((a, b) => a.localeCompare(b, 'es'))
    },
  }).data ?? []
}

// Cuantas personas vieron, guardaron y escribieron por tu venta (solo le responde al vendedor)
export function useListingStats(listingId: string) {
  return useQuery({
    queryKey: ['listings', 'stats', listingId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('listing_stats', { listing: listingId })
      if (error) throw error
      const row = data[0]
      return row ? { views: Number(row.views), saves: Number(row.saves), chats: Number(row.chats) } : null
    },
  })
}

// Cuenta tu visita a una venta ajena, una vez por persona: si ya la habias visto, la base de datos
// la rechaza como repetida y no pasa nada
export function useRecordListingView(listing: Listing | null | undefined) {
  const userId = useSession()?.user.id
  const listingId = listing && userId && listing.sellerId !== userId ? listing.id : undefined
  useEffect(() => {
    if (listingId) supabase.from('listing_views').insert({ listing_id: listingId }).then(() => {})
  }, [listingId])
}

// Datos del formulario ya limpios, como columnas de la tabla
function toRow({ title, description, size, type, brand, location, delivery, team, price, condition, seasons, colors }: NewListing) {
  return {
    title: title.trim(),
    description: description.trim(),
    size: size.trim(),
    type: type.trim(),
    brand: brand.trim(),
    price,
    condition,
    seasons,
    colors,
    team: team ?? null,
    country: location.country,
    city: location.city,
    delivery_lat: delivery?.lat ?? null,
    delivery_lng: delivery?.lng ?? null,
    delivery_radius_km: delivery?.radiusKm ?? null,
  }
}

// Despues de publicar, editar o borrar, las listas y la venta se vuelven a pedir
function useRefreshListings() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['listings'] })
}

export function useCreateListing() {
  const userId = useSession()?.user.id
  const refresh = useRefreshListings()

  return useMutation({
    mutationFn: async (data: NewListing) => {
      const paths = await savePhotos(data.photos, userId!)
      const { error } = await supabase.from('listings').insert({ ...toRow(data), photos: paths })
      if (error) {
        deletePhotos(paths).catch(() => {})
        throw error
      }
    },
    onSuccess: refresh,
  })
}

export function useUpdateListing() {
  const userId = useSession()?.user.id
  const refresh = useRefreshListings()

  return useMutation({
    mutationFn: async ({ listing, data }: { listing: Listing; data: NewListing }) => {
      // Las fotos que ya tenia se conservan tal cual; solo se suben las nuevas
      const paths = await savePhotos(data.photos, userId!, listing.photoPaths)
      const { error } = await supabase
        .from('listings')
        .update({ ...toRow(data), photos: paths })
        .eq('id', listing.id)
      if (error) {
        deletePhotos(paths.filter((path) => !listing.photoPaths.includes(path))).catch(() => {})
        throw error
      }
      // Las fotos que se quitaron ya no se usan
      deletePhotos(listing.photoPaths.filter((path) => !paths.includes(path))).catch(() => {})
    },
    onSuccess: refresh,
  })
}

export function useSetListingStatus() {
  const queryClient = useQueryClient()
  const refresh = useRefreshListings()

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ListingStatus }) => {
      const { error } = await supabase.from('listings').update({ status }).eq('id', id)
      if (error) throw error
    },
    // Optimista: la etiqueta cambia al instante en la pagina de la venta y regresa si falla
    onMutate: async ({ id, status }) => {
      const key = ['listings', 'one', id]
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Listing | null>(key)
      queryClient.setQueryData<Listing | null>(key, (current) => current && { ...current, status })
      return { previous }
    },
    onError: (_error, { id }, context) => queryClient.setQueryData(['listings', 'one', id], context?.previous),
    onSettled: refresh,
  })
}

export function useDeleteListing() {
  const refresh = useRefreshListings()

  return useMutation({
    mutationFn: async (listing: Listing) => {
      const { error } = await supabase.from('listings').delete().eq('id', listing.id)
      if (error) throw error
      deletePhotos(listing.photoPaths).catch(() => {})
    },
    onSuccess: refresh,
  })
}
