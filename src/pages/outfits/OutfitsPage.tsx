import { useMemo } from 'react'
import { PageTitle } from '@/components/PageTitle'
import { useAllItems } from '@/hooks/useItems'
import { useOutfits } from '@/hooks/useOutfits'
import { useProfile } from '@/hooks/useProfile'
import { comboKey, piecesOf } from '@/lib/outfits'
import { mobileHeroClass, mobileSheetClass } from '@/lib/styles'
import { OutfitChat } from './OutfitChat'

// Outfits es solo el chat del asistente; Sorprendeme vive dentro de la caja para escribir
export function OutfitsPage() {
  const me = useProfile()
  const { data: items, isPending } = useAllItems()
  const { data: outfits } = useOutfits(me.id)
  const savedKeys = useMemo(() => (outfits ?? []).map((outfit) => comboKey(piecesOf(outfit.items))), [outfits])

  return (
    <>
      {/* Celular: cabecera negra solo con el titulo */}
      <div className={mobileHeroClass}>
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">Outfits</h1>
      </div>
      <div className={mobileSheetClass}>
        <div className="mx-auto max-w-3xl">
          <PageTitle title="Outfits" className="max-md:hidden" />
          {isPending ? (
            <div aria-hidden className="flex flex-col gap-4 py-6">
              <div className="size-8 animate-pulse rounded-full bg-muted" />
              <div className="h-8 w-56 animate-pulse rounded-xl bg-muted" />
              <div className="h-12 max-w-md animate-pulse rounded-xl bg-muted" />
            </div>
          ) : (
            <OutfitChat items={items ?? []} savedKeys={savedKeys} />
          )}
        </div>
      </div>
    </>
  )
}
