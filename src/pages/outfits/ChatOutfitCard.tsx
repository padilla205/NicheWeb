import { Bookmark } from 'lucide-react'
import { useState } from 'react'
import { OutfitBoard } from '@/components/OutfitBoard'
import { Button } from '@/components/ui/button'
import { type ClosetItem, getTypeInfo } from '@/lib/clothing'
import type { ChatOutfit } from '@/lib/outfitChat'
import { piecesOf } from '@/lib/outfits'
import { SaveOutfitDialog } from './SaveOutfitDialog'

type ChatOutfitCardProps = {
  outfit: ChatOutfit
  // Todo el closet, para encontrar las prendas por id
  items: ClosetItem[]
}

// Outfit que propone el asistente: las fotos acomodadas como en el generador y un boton para guardarlo
export function ChatOutfitCard({ outfit, items }: ChatOutfitCardProps) {
  const [saving, setSaving] = useState(false)
  // Si borraste una prenda despues de la respuesta, ya no aparece
  const chosen = outfit.itemIds.map((id) => items.find((item) => item.id === id)).filter((item) => item !== undefined)
  if (chosen.length < 2) return null

  return (
    // Las fotos a la izquierda y el nombre con el boton a la derecha, para que no ocupe toda la pantalla
    <article className="flex overflow-hidden rounded-3xl border bg-card">
      <OutfitBoard pieces={piecesOf(chosen)} compact className="w-36 shrink-0 content-center bg-muted/40 sm:w-40" />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate font-semibold tracking-tight">{outfit.title || 'Outfit'}</h3>
          <p className="mt-0.5 line-clamp-3 text-sm text-muted-foreground">
            {chosen.map((item) => item.name || getTypeInfo(item.type).label).join(' · ')}
          </p>
        </div>
        <Button variant="outline" size="sm" className="self-start rounded-full" onClick={() => setSaving(true)}>
          <Bookmark />
          Guardar
        </Button>
      </div>
      <SaveOutfitDialog open={saving} itemIds={chosen.map((item) => item.id)} onClose={() => setSaving(false)} />
    </article>
  )
}
