import { ShoppingBag } from 'lucide-react'
import { useListingsByIds } from '@/hooks/useListings'
import { ListingCard } from '@/pages/marketplace/ListingCard'

// Ventas del marketplace que recomienda el asistente, enmarcadas con las tarjetas del marketplace
export function ChatListings({ ids }: { ids: string[] }) {
  const { data: listings, isPending } = useListingsByIds(ids)

  if (isPending) {
    return (
      <div aria-hidden className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-background/60 p-3 sm:grid-cols-3">
        {ids.map((id) => (
          <div key={id} className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    )
  }
  if (!listings?.length) return null

  return (
    <section aria-label="En el marketplace" className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background/60 p-3">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <ShoppingBag aria-hidden className="size-3.5 shrink-0" strokeWidth={1.5} />
        En el marketplace
      </h3>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {listings.map((listing) => (
          <li key={listing.id}>
            <ListingCard listing={listing} />
          </li>
        ))}
      </ul>
    </section>
  )
}
