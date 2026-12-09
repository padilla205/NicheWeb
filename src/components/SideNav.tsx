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
      {/* Al elegir una seccion: el boton se hunde un poco al presionarlo, su pastilla aparece creciendo
          y el icono da un pequeño salto */}
      <MotionConfig reducedMotion="user">
        <ul className="flex flex-col gap-1">
          {sections.map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <NavLink
                to={path}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-[color,scale] duration-150 hover:text-foreground motion-safe:active:scale-[0.96]',
                    isActive && 'text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ type: 'spring', visualDuration: 0.25, bounce: 0.3 }}
                        className="side-nav-pill absolute inset-0 rounded-full"
                      />
                    )}
                    <motion.span
                      key={String(isActive)}
                      initial={isActive ? { scale: 0.6, rotate: -12 } : false}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', visualDuration: 0.3, bounce: 0.5 }}
                      className="relative flex"
                    >
                      <Icon className="size-4" />
                    </motion.span>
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
