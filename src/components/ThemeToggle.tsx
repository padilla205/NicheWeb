import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { topBarIconClass } from '@/lib/styles'
import { cn } from '@/lib/utils'

// Boton de modo claro/oscuro con la misma forma que los demas iconos de la barra:
// el sol y la luna giran y se cruzan al cambiar, y el cambio de tema se expande desde aqui
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Modo oscuro"
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
      onClick={(event) => toggleTheme(event)}
      className={topBarIconClass}
    >
      <Sun
        aria-hidden
        className={cn(
          'absolute size-5 transition-[transform,opacity,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none',
          isDark ? '-rotate-90 scale-[0.25] opacity-0 blur-[4px]' : 'rotate-0 scale-100 opacity-100 blur-0',
        )}
      />
      <Moon
        aria-hidden
        className={cn(
          'absolute size-5 transition-[transform,opacity,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none',
          isDark ? 'rotate-0 scale-100 opacity-100 blur-0' : 'rotate-90 scale-[0.25] opacity-0 blur-[4px]',
        )}
      />
    </button>
  )
}
