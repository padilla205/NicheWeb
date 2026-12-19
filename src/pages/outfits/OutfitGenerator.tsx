import { Save, Shuffle } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { ClosetItem, Season } from '@/lib/clothing'
import {
  comboKey,
  generateOutfit,
  missingSlots,
  type OptionalSlot,
  type OutfitPieces,
  type OutfitSlot,
  slotLabels,
  slotOf,
  slotPool,
  type weatherSuggestion,
} from '@/lib/outfits'
import { OutfitPieceCard } from './OutfitPieceCard'
import { OutfitExtras, OutfitSettings } from './OutfitSettings'
import { SaveOutfitDialog } from './SaveOutfitDialog'
import { REEL_SECONDS, REEL_STAGGER_SECONDS, SlotReel } from './SlotReel'

type OutfitGeneratorProps = {
  items: ClosetItem[]
  // Combinaciones ya guardadas, para no volver a sugerirlas
  savedKeys: string[]
}

// Arma outfits al azar con tus prendas: una por lugar, con candados y filtro de temporada
export function OutfitGenerator({ items, savedKeys }: OutfitGeneratorProps) {
  const [selectedSeasons, setSelectedSeasons] = useState<Season[]>([])
  const [optional, setOptional] = useState<OptionalSlot[]>([])
  const [pieces, setPieces] = useState<OutfitPieces>({})
  const [locked, setLocked] = useState<OutfitSlot[]>([])
  const [repeated, setRepeated] = useState(false)
  const [saving, setSaving] = useState(false)
  // Lo que ya salio en esta visita
  const seen = useRef(new Set<string>())
  const reduceMotion = useReducedMotion()
  // Lugares girando como tragaperras; round hace que cada tirada empiece de nuevo
  const [spin, setSpin] = useState<{ round: number; slots: OutfitSlot[] }>({ round: 0, slots: [] })

  // Las fotos se cargan antes para que los carretes no giren en blanco
  useEffect(() => {
    items.slice(0, 60).forEach((item) => {
      if (item.thumbUrl) new Image().src = item.thumbUrl
    })
  }, [items])

  // Cuando se detiene el ultimo carrete (mas un momento para el rebote), se ven los nombres
  useEffect(() => {
    if (spin.slots.length === 0) return
    const seconds = REEL_SECONDS + (spin.slots.length - 1) * REEL_STAGGER_SECONDS + 0.3
    const timer = window.setTimeout(() => setSpin((current) => ({ ...current, slots: [] })), seconds * 1000)
    return () => window.clearTimeout(timer)
  }, [spin.round, spin.slots.length])

  const generate = useCallback(
    (options: { seasons?: Season[]; optional?: OptionalSlot[]; lock?: OutfitSlot[]; still?: boolean } = {}) => {
      const lock = options.lock ?? locked
      const lockedPieces: OutfitPieces = Object.fromEntries(lock.map((slot) => [slot, pieces[slot]]).filter(([, item]) => item))
      const result = generateOutfit({
        items,
        seasons: options.seasons ?? selectedSeasons,
        optional: options.optional ?? optional,
        locked: lockedPieces,
        seen: new Set([...seen.current, ...savedKeys]),
      })
      seen.current.add(comboKey(result.pieces))
      setPieces(result.pieces)
      setRepeated(result.repeated)
      // Giran solo las prendas nuevas: las que tienen candado se quedan quietas
      if (!options.still && !reduceMotion) {
        const spinning = (Object.keys(result.pieces) as OutfitSlot[]).filter((slot) => !lock.includes(slot))
        setSpin((current) => ({ round: current.round + 1, slots: spinning }))
      }
    },
    [items, locked, pieces, selectedSeasons, optional, savedKeys, reduceMotion],
  )

  // El primer outfit sale solo en cuanto llegan las prendas
  const started = useRef(false)
  useEffect(() => {
    if (started.current || items.length === 0) return
    started.current = true
    generate({ still: true })
  }, [items, generate])

  function toggleSeason(season: Season) {
    const next = selectedSeasons.includes(season)
      ? selectedSeasons.filter((s) => s !== season)
      : [...selectedSeasons, season]
    setSelectedSeasons(next)
    generate({ seasons: next })
  }

  // Agregar un lugar opcional solo llena ese lugar; quitarlo lo vacia
  function toggleOptional(slot: OptionalSlot) {
    if (optional.includes(slot)) {
      setOptional(optional.filter((s) => s !== slot))
      setLocked(locked.filter((s) => s !== slot))
      setPieces(({ [slot]: _removed, ...rest }) => rest)
      return
    }
    const next = [...optional, slot]
    setOptional(next)
    generate({ optional: next, lock: Object.keys(pieces) as OutfitSlot[] })
  }

  // Outfit para hoy: temporadas segun la temperatura y chamarra si hace frio o llueve
  function suggestForWeather({ seasons: next, jacket }: ReturnType<typeof weatherSuggestion>) {
    const nextOptional: OptionalSlot[] = jacket && !optional.includes('chamarra') ? [...optional, 'chamarra'] : optional
    setSelectedSeasons(next)
    setOptional(nextOptional)
    generate({ seasons: next, optional: nextOptional })
  }

  function toggleLock(slot: OutfitSlot) {
    setLocked(locked.includes(slot) ? locked.filter((s) => s !== slot) : [...locked, slot])
  }

  // Cambia una sola prenda por la anterior o la siguiente de su lugar (con la temporada elegida)
  function changePiece(slot: OutfitSlot, direction: -1 | 1) {
    const pool = slotPool(items, slot, selectedSeasons)
    if (pool.length < 2) return
    const index = pool.findIndex((item) => item.id === pieces[slot]?.id)
    const next = { ...pieces, [slot]: pool[(index + direction + pool.length) % pool.length] }
    seen.current.add(comboKey(next))
    setPieces(next)
    setRepeated(false)
  }

  const main: OutfitSlot[] = pieces.completo ? ['completo'] : ['arriba', 'abajo']
  const slots: OutfitSlot[] = [...main, 'zapatos', ...optional]
  const missing = missingSlots(items, optional)
  const chosen = Object.values(pieces)

  return (
    // Celular: las prendas como renglones de una tienda y los botones pegados abajo; los ajustes en
    // una ventana. Escritorio: las prendas a la izquierda; ajustes y botones a la derecha
    <section
      aria-label="Generador de outfits"
      className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-10"
    >
      <div className="flex w-full flex-col gap-2.5 lg:row-span-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight">Tu outfit</h2>
          <div className="lg:hidden">
            <OutfitSettings
              selectedSeasons={selectedSeasons}
              onToggleSeason={toggleSeason}
              optional={optional}
              onToggleOptional={toggleOptional}
              onWeather={suggestForWeather}
            />
          </div>
        </div>
        {slots.map((slot) => {
          const item = pieces[slot]
          const pool = slotPool(items, slot, selectedSeasons)
          const order = spin.slots.indexOf(slot)
          return (
            <OutfitPieceCard
              key={slot}
              slot={slot}
              item={item}
              index={pool.findIndex((candidate) => candidate.id === item?.id)}
              total={pool.length}
              locked={locked.includes(slot)}
              onToggleLock={() => toggleLock(slot)}
              onChange={(direction) => changePiece(slot, direction)}
              reel={
                item && order !== -1 ? (
                  <SlotReel
                    key={`${spin.round}-${slot}`}
                    item={item}
                    pool={items.filter((candidate) => slotOf(candidate.type) === slot)}
                    order={order}
                  />
                ) : null
              }
              emptyText={
                missing.includes(slot) ? `Agrega ${slotLabels[slot].toLowerCase()} a tu closet` : 'Sin prendas de esta temporada'
              }
            />
          )
        })}
        {/* Celular y tableta: agregar bolsa, accesorio, etc. sin entrar a Ajustes */}
        <div className="px-1 py-1.5 lg:hidden">
          <OutfitExtras optional={optional} onToggleOptional={toggleOptional} />
        </div>
        <p className="px-1 text-xs text-muted-foreground">
          Desliza una prenda o usa las flechas para cambiarla. El candado la deja fija al generar.
        </p>
        {repeated && (
          <p className="px-1 text-sm text-muted-foreground">
            Ya salieron todas las combinaciones posibles; esta se repite. Agrega mas prendas o quita candados.
          </p>
        )}
      </div>

      {/* Escritorio: ajustes a la vista */}
      <div className="hidden min-w-0 flex-col gap-5 lg:flex">
        <OutfitSettings
          selectedSeasons={selectedSeasons}
          onToggleSeason={toggleSeason}
          optional={optional}
          onToggleOptional={toggleOptional}
          onWeather={suggestForWeather}
        />
      </div>

      {/* Como en una tienda: Generar grande en negro y Guardar en blanco, pegados abajo en celular */}
      <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[1] md:bottom-4 lg:static lg:col-start-2">
        <div className="flex gap-2 rounded-full bg-background/90 p-1.5 backdrop-blur-md lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <Button
            size="lg"
            className="h-12 flex-1 rounded-full text-base"
            onClick={() => generate()}
            disabled={items.length === 0 || spin.slots.length > 0}
          >
            <Shuffle />
            Generar outfit
          </Button>
          <Button size="lg" variant="outline" className="h-12 rounded-full px-5" onClick={() => setSaving(true)} disabled={chosen.length < 2}>
            <Save />
            Guardar
          </Button>
        </div>
      </div>

      <SaveOutfitDialog
        open={saving}
        itemIds={chosen.map((item) => item!.id)}
        onClose={() => setSaving(false)}
      />
    </section>
  )
}
