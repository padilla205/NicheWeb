import { useMemo } from 'react'
import { PageTitle } from '@/components/PageTitle'
import { useAllItems } from '@/hooks/useItems'
import { useOutfits } from '@/hooks/useOutfits'
import { useProfile } from '@/hooks/useProfile'
import { comboKey, piecesOf } from '@/lib/outfits'
import { mobileHeroClass, mobileSheetClass } from '@/lib/styles'
import { OutfitChat } from './OutfitChat'

// Outfits es una sola columna dedicada al chat del asistente; Sorprendeme vive dentro de la caja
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
        <div className="mx-auto max-w-4xl">
          <PageTitle title="Outfits" className="max-md:hidden" />
          {isPending ? <OutfitChatSkeleton /> : <OutfitChat items={items ?? []} savedKeys={savedKeys} />}
        </div>
      </div>
    </>
  )
}

// Mismo marco y proporciones que el chat real, para que al terminar de cargar no brinque la vista
function OutfitChatSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-[calc(100dvh-var(--nav-h)-11.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[26rem] flex-col overflow-hidden rounded-3xl border-2 border-border bg-card md:h-[calc(100dvh-11rem)] md:min-h-[32rem]"
    >
      <div className="flex items-center gap-3 border-b border-border px-4 py-3 md:px-5 md:py-3.5">
        <div className="size-8 animate-pulse rounded-full bg-muted" />
        <div className="flex flex-col gap-1.5">
          <div className="h-3.5 w-32 animate-pulse rounded-full bg-muted" />
          <div className="h-2.5 w-24 animate-pulse rounded-full bg-muted" />
        </div>
      </div>
      <div className="mx-auto my-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6 md:px-6">
        <div className="size-12 animate-pulse rounded-2xl bg-muted" />
        <div className="h-8 w-56 animate-pulse rounded-xl bg-muted" />
        <div className="h-10 max-w-md animate-pulse rounded-xl bg-muted" />
        <div className="grid gap-2.5 sm:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-16 animate-pulse rounded-[20px] bg-muted" />
          ))}
        </div>
      </div>
      <div className="border-t border-border px-3 py-3 md:px-4 md:py-3.5">
        <div className="h-24 animate-pulse rounded-3xl bg-muted" />
      </div>
    </div>
  )
}
