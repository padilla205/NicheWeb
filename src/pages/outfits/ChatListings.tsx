import { useListingsByIds } from '@/hooks/useListings'
import { ListingCard } from '@/pages/marketplace/ListingCard'

// Ventas del marketplace que recomienda el asistente, con las mismas tarjetas del marketplace
export function ChatListings({ ids }: { ids: string[] }) {
  const { data: listings, isPending } = useListingsByIds(ids)

  if (isPending) {
    return (
      <div aria-hidden className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ids.map((id) => (
          <div key={id} className="aspect-[3/4] animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    )
  }
  if (!listings?.length) return null

  return (
    <section aria-label="En el marketplace" className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">En el marketplace</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {listings.map((listing) => (
          <li key={listing.id}>
            <ListingCard listing={listing} />
          </li>
        ))}
      </ul>
    </section>
  )
}
