import { LogOut, Plus, Sparkles, Store } from 'lucide-react'
import { MotionConfig, motion } from 'motion/react'
import { Link, NavLink } from 'react-router'
import { useSignOut } from '@/hooks/useAuth'
import { sections } from '@/lib/sections'
import { cn } from '@/lib/utils'

const shortcutClass =
  'flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground'

export function SideNav() {
  const signOut = useSignOut()
  return (
    <nav
      aria-label="Secciones"
      className="side-nav-ceramic sticky top-16 hidden h-[calc(100vh-4rem)] w-56 shrink-0 border-l-2 p-3 md:block"
    >
      {/* La pastilla de la seccion elegida es una sola: al elegir otra se desliza hasta ella */}
      <MotionConfig reducedMotion="user">
        <ul className="flex flex-col gap-1">
          {sections.map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <NavLink
                to={path}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground',
                    isActive && 'text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="side-nav-active"
                        transition={{ type: 'spring', visualDuration: 0.3, bounce: 0.15 }}
                        style={{ borderRadius: 999 }}
                        className="side-nav-pill absolute inset-0"
                      />
                    )}
                    <Icon className="relative size-4" />
                    <span className="relative">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </MotionConfig>

      {/* Atajos, solo en escritorio grande: llevan a funciones que ya existen */}
      <div className="mt-6 hidden border-t pt-4 lg:block">
        <h2 className="px-3 pb-2 text-xs font-medium text-muted-foreground">Atajos</h2>
        <ul className="flex flex-col gap-1">
          <li>
            {/* Abre "Agregar prenda" en el closet; la ventana crece desde este atajo */}
            <Link to="/closet" state={{ addItem: true }} data-shortcut="agregar-prenda" className={shortcutClass}>
              <Plus className="size-4" />
              Agregar prenda
            </Link>
          </li>
          <li>
            <Link to="/outfits" className={shortcutClass}>
              <Sparkles className="size-4" />
              Crear outfit
            </Link>
          </li>
          <li>
            <Link to="/marketplace" className={shortcutClass}>
              <Store className="size-4" />
              Explorar marketplace
            </Link>
          </li>
          <li>
            {/* Al cerrar sesion, RequireAuth te manda a /login */}
            <button
              type="button"
              disabled={signOut.isPending}
              onClick={() => signOut.mutate()}
              className={cn(shortcutClass, 'w-full text-left disabled:opacity-50')}
            >
              <LogOut className="size-4" />
              {signOut.isPending ? 'Cerrando sesion' : 'Cerrar sesion'}
            </button>
          </li>
        </ul>
      </div>
    </nav>
  )
}
