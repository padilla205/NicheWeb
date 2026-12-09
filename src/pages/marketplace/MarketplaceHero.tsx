import { Heart, Plus } from 'lucide-react'
import { CircleAction } from '@/components/CircleAction'
import type { ListingFilters } from '@/lib/marketplace'
import { mobileHeroClass } from '@/lib/styles'
import { LocationButton } from './LocationButton'
import { MarketplaceFilters } from './MarketplaceFilters'

type MarketplaceHeroProps = {
  filters: ListingFilters
  onFiltersChange: (filters: ListingFilters) => void
  sizes: string[]
  brands: string[]
  showSaved: boolean
  onToggleSaved: () => void
  onCreate: (button: HTMLElement) => void
  // La ventana de crear venta esta abierta (salio del circulo de Vender)
  createOpen: boolean
}

// Cabecera negra del marketplace en celular: una fila de atajos en circulos.
// Debajo, las ventas van en una hoja que sube encima de ella (ver MarketplacePage)
export function MarketplaceHero(props: MarketplaceHeroProps) {
  return (
    <div className={mobileHeroClass}>
      {/* El nombre de la seccion ya esta en la barra de abajo: aqui solo para lectores de pantalla */}
      <h1 className="sr-only">Marketplace</h1>
      <div className="mt-2 flex justify-between">
        <CircleAction icon={Plus} label="Vender" hidden={props.createOpen} iconTurn={90} onClick={(event) => props.onCreate(event.currentTarget)} />
        <MarketplaceFilters value={props.filters} onChange={props.onFiltersChange} sizes={props.sizes} brands={props.brands} circle />
        <LocationButton circle />
        <CircleAction icon={Heart} label="Guardados" active={props.showSaved} aria-pressed={props.showSaved} onClick={props.onToggleSaved} />
      </div>
    </div>
  )
}
