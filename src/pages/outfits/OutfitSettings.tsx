import { Plus, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { ChoicePill } from '@/components/ChoicePill'
import { MorphDialog } from '@/components/MorphDialog'
import { Button } from '@/components/ui/button'
import { type Season, seasons } from '@/lib/clothing'
import { type OptionalSlot, slotLabels, type weatherSuggestion } from '@/lib/outfits'
import { WeatherCard } from './WeatherCard'

export const optionalSlots: OptionalSlot[] = ['cabeza', 'chamarra', 'bolsa', 'accesorio']

type OutfitSettingsProps = {
  selectedSeasons: Season[]
  onToggleSeason: (season: Season) => void
  optional: OptionalSlot[]
  onToggleOptional: (slot: OptionalSlot) => void
  onWeather: (suggestion: ReturnType<typeof weatherSuggestion>) => void
}

// Lugares extra del outfit (cabeza, chamarra, bolsa o mochila, accesorio): se agregan o quitan con un toque
export function OutfitExtras({ optional, onToggleOptional }: Pick<OutfitSettingsProps, 'optional' | 'onToggleOptional'>) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">Agregar al outfit</h3>
      <div className="flex flex-wrap gap-2">
        {optionalSlots.map((slot) => (
          <ChoicePill key={slot} active={optional.includes(slot)} onClick={() => onToggleOptional(slot)}>
            {!optional.includes(slot) && <Plus />}
            {slotLabels[slot]}
          </ChoicePill>
        ))}
      </div>
    </section>
  )
}

// Clima y temporada
function SettingsFields({ selectedSeasons, onToggleSeason, onWeather }: OutfitSettingsProps) {
  return (
    <>
      <WeatherCard onSuggest={onWeather} />
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">Temporada</h3>
        <div className="flex flex-wrap gap-2">
          {seasons.map(({ value, label }) => (
            <ChoicePill key={value} active={selectedSeasons.includes(value)} onClick={() => onToggleSeason(value)}>
              {label}
            </ChoicePill>
          ))}
        </div>
      </section>
    </>
  )
}

// Celular y tableta: un boton "Ajustes" que abre los ajustes a pantalla completa (como los filtros
// del closet), para que el outfit tenga toda la pantalla; los lugares extra van a la vista, debajo de
// las prendas (ver OutfitGenerator). Escritorio: todo a la vista
export function OutfitSettings(props: OutfitSettingsProps) {
  const [origin, setOrigin] = useState<HTMLElement | null>(null)
  const active = props.selectedSeasons.length

  return (
    <>
      <Button variant="outline" className="rounded-full lg:hidden" onClick={(event) => setOrigin(event.currentTarget)}>
        <SlidersHorizontal />
        Ajustes
        {active > 0 && <span className="ml-1 rounded-full bg-primary px-1.5 text-xs text-primary-foreground tabular-nums">{active}</span>}
      </Button>
      <MorphDialog
        swipeUpToClose
        fullscreenOnMobile
        origin={origin}
        onClose={() => setOrigin(null)}
        title="Ajustes del outfit"
        description="Temporada y clima."
      >
        <SettingsFields
          {...props}
          // "Outfit para hoy" arma el outfit y regresa a verlo
          onWeather={(suggestion) => {
            props.onWeather(suggestion)
            setOrigin(null)
          }}
        />
        <div className="sticky -bottom-[calc(1rem+env(safe-area-inset-bottom))] -mx-4 -mb-[calc(1rem+env(safe-area-inset-bottom))] mt-auto border-t bg-popover p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Button className="w-full rounded-full" onClick={() => setOrigin(null)}>
            Ver outfit
          </Button>
        </div>
      </MorphDialog>
      <div className="hidden flex-col gap-5 lg:flex">
        <SettingsFields {...props} />
        <OutfitExtras optional={props.optional} onToggleOptional={props.onToggleOptional} />
      </div>
    </>
  )
}
