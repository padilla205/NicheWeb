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

// Outfit que propone el asistente: las fotos sobre superficie limpia, borde definido y boton para guardarlo
export function ChatOutfitCard({ outfit, items }: ChatOutfitCardProps) {
  const [saving, setSaving] = useState(false)
  // Si borraste una prenda despues de la respuesta, ya no aparece
  const chosen = outfit.itemIds.map((id) => items.find((item) => item.id === id)).filter((item) => item !== undefined)
  if (chosen.length < 2) return null

  return (
    <article className="flex overflow-hidden rounded-2xl border border-border bg-background">
      <OutfitBoard
        pieces={piecesOf(chosen)}
        compact
        className="w-36 shrink-0 content-center border-r border-border bg-card shadow-none sm:w-40 [&_img]:outline-1 [&_img]:-outline-offset-1 [&_img]:outline-black/10 dark:[&_img]:outline-white/10"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-3.5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground tabular-nums">{chosen.length} prendas</p>
          <h3 className="mt-0.5 truncate font-semibold tracking-tight">{outfit.title || 'Outfit'}</h3>
          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            {chosen.map((item) => item.name || getTypeInfo(item.type).label).join(' · ')}
          </p>
        </div>
        <Button variant="outline" size="sm" className="self-start rounded-full" onClick={() => setSaving(true)}>
          <Bookmark strokeWidth={1.75} />
          Guardar
        </Button>
      </div>
      <SaveOutfitDialog open={saving} itemIds={chosen.map((item) => item.id)} onClose={() => setSaving(false)} />
    </article>
  )
}
