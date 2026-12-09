import { Bookmark, Shirt } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { CircleAction } from '@/components/CircleAction'
import { PageTitle } from '@/components/PageTitle'
import { useAllItems } from '@/hooks/useItems'
import { useOutfits } from '@/hooks/useOutfits'
import { useProfile } from '@/hooks/useProfile'
import { comboKey, type Outfit, piecesOf } from '@/lib/outfits'
import { mobileHeroClass, mobileSheetClass } from '@/lib/styles'
import { PublishPostDialog } from '@/pages/feed/PublishPostDialog'
import { EmptyTab } from '@/pages/profile/EmptyTab'
import { OutfitCard } from './OutfitCard'
import { OutfitGenerator } from './OutfitGenerator'

export function OutfitsPage() {
  const me = useProfile()
  const { data: items, isPending } = useAllItems()
  const { data: outfits } = useOutfits(me.id)
  // Outfit que se esta publicando y el boton que abrio la ventana
  const [publishing, setPublishing] = useState<{ outfit: Outfit; origin: HTMLElement } | null>(null)
  const closePublish = useCallback(() => setPublishing(null), [])
  const savedKeys = useMemo(() => (outfits ?? []).map((outfit) => comboKey(piecesOf(outfit.items))), [outfits])
  const navigate = useNavigate()

  return (
    <>
    {/* Celular: cabecera negra con el titulo y atajos; el generador va en la hoja que sube encima */}
    <div className={mobileHeroClass}>
      <h1 className="text-[32px] leading-tight font-bold tracking-tight">Outfits</h1>
      <p className="text-sm text-muted-foreground">Arma tu look con tus prendas</p>
      <div className="mt-6 flex gap-4">
        <CircleAction icon={Shirt} label="Closet" onClick={() => navigate('/closet')} />
        <CircleAction
          icon={Bookmark}
          label="Mis outfits"
          badge={outfits?.length || undefined}
          onClick={() => document.getElementById('my-outfits')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        />
      </div>
    </div>
    <div className={mobileSheetClass}>
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <div>
        <PageTitle title="Outfits" className="max-md:hidden" />
        {isPending ? (
          <div aria-hidden className="mx-auto aspect-[3/4] w-full max-w-md animate-pulse rounded-3xl bg-muted" />
        ) : items && items.length > 0 ? (
          <OutfitGenerator items={items} savedKeys={savedKeys} />
        ) : (
          <EmptyTab>Agrega prendas a tu closet para empezar a armar outfits.</EmptyTab>
        )}
      </div>

      <section aria-labelledby="my-outfits" className="flex flex-col gap-4">
        <h2 id="my-outfits" className="scroll-mt-20 text-lg font-semibold tracking-tight">
          Mis outfits <span className="text-muted-foreground tabular-nums">{outfits?.length ?? 0}</span>
        </h2>
        {outfits?.length === 0 ? (
          <EmptyTab>Cuando guardes un outfit aparecera aqui.</EmptyTab>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {outfits?.map((outfit) => (
              <li key={outfit.id}>
                <OutfitCard outfit={outfit} onPublish={(origin) => setPublishing({ outfit, origin })} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <PublishPostDialog origin={publishing?.origin ?? null} outfit={publishing?.outfit} onClose={closePublish} />
    </div>
    </div>
    </>
  )
}
