import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useSession } from '@/hooks/useAuth'
import { useProfileQuery } from '@/hooks/useProfile'
import { sections } from '@/lib/sections'
import { cn } from '@/lib/utils'
import { AddItemDialog } from '@/pages/closet/AddItemDialog'
import { UserAvatar } from '@/pages/feed/UserAvatar'
import { PublishPostDialog } from '@/pages/feed/PublishPostDialog'
import { CreateListingDialog } from '@/pages/marketplace/CreateListingDialog'

type Creating = 'item' | 'listing' | 'post'

// Barra de secciones para celular, pegada al borde de abajo y siempre a la vista: cada seccion con su
// icono y su nombre chico debajo; la elegida en negro (blanco en modo oscuro) y las demas en gris.
// Perfil lleva tu foto. A la derecha, un boton "+" para crear segun la seccion. Debajo deja libre la
// zona del gesto del iPhone
export function MobileNav() {
  const { pathname } = useLocation()
  const session = useSession()
  const profile = useProfileQuery().data
  const activeIndex = sections.findIndex((s) => pathname.startsWith(s.path))
  const navigate = useNavigate()
  // Mientras arrastras el dedo, la seccion que queda debajo (null si no estas arrastrando)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const dragged = useRef(false)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  // La pastilla va a la seccion bajo el dedo, o a la activa
  const shownIndex = dragIndex ?? activeIndex

  // Seccion cuyo centro queda mas cerca del dedo
  function indexAt(clientX: number) {
    let best = 0
    let bestDistance = Infinity
    itemRefs.current.forEach((item, i) => {
      if (!item) return
      const rect = item.getBoundingClientRect()
      const distance = Math.abs(clientX - (rect.left + rect.width / 2))
      if (distance < bestDistance) {
        bestDistance = distance
        best = i
      }
    })
    return best
  }

  function endDrag() {
    if (dragIndex !== null && dragIndex !== activeIndex) navigate(sections[dragIndex].path)
    setDragIndex(null)
  }
  // Que se esta creando y el boton "+" de donde crece la ventana
  const [creating, setCreating] = useState<{ kind: Creating; origin: HTMLElement } | null>(null)
  const closeCreate = useCallback(() => setCreating(null), [])

  // El "+" crea lo que corresponde a la seccion: prenda en el closet, venta en el marketplace y
  // publicacion en las demas
  const kind: Creating = pathname.startsWith('/closet')
    ? 'item'
    : pathname.startsWith('/marketplace')
      ? 'listing'
      : 'post'
  const createLabel = { item: 'Agregar prenda', listing: 'Crear venta', post: 'Crear publicacion' }[kind]

  return (
    <>
      <div className="nav-docked fixed inset-x-0 bottom-0 z-10 pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="flex h-(--nav-h) items-center gap-1 px-2">
        {/* Arrastrar el dedo sobre la barra mueve la pastilla; al soltar lleva a esa seccion */}
        <motion.nav
          aria-label="Secciones"
          onPointerDown={() => (dragged.current = false)}
          onPanStart={(_, info) => {
            dragged.current = true
            setDragIndex(indexAt(info.point.x - window.scrollX))
          }}
          onPan={(_, info) => setDragIndex(indexAt(info.point.x - window.scrollX))}
          onPanEnd={endDrag}
          style={{ touchAction: 'none' }}
          className="relative flex min-w-0 flex-1 items-center justify-between"
        >
          {sections.map(({ path, label, shortLabel, icon: Icon }, i) => {
            const active = i === activeIndex
            // La seccion elegida (o la que esta bajo el dedo al arrastrar) se ve en negro
            const shown = i === shownIndex
            const isProfile = path === '/profile' && profile
            return (
              <div
                key={path}
                ref={(element) => {
                  itemRefs.current[i] = element
                }}
                className="flex-1"
              >
                <Link
                  to={path}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  // Despues de arrastrar, al soltar ya se navego: el toque no cuenta como clic
                  onClick={(event) => dragged.current && event.preventDefault()}
                  draggable={false}
                  className={cn(
                    'flex h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] outline-none select-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-95',
                    shown ? 'font-semibold text-neutral-950 dark:text-white' : 'font-medium text-neutral-500 dark:text-neutral-400',
                  )}
                >
                  {isProfile ? (
                    // Tu foto, con un anillo cuando estas en tu perfil
                    <UserAvatar
                      user={profile}
                      className={cn(
                        'size-6 text-[10px] ring-offset-2 ring-offset-[var(--cer-raised)] transition-shadow duration-150',
                        shown ? 'ring-2 ring-neutral-950 dark:ring-white' : 'ring-1 ring-neutral-300 dark:ring-neutral-700',
                      )}
                    />
                  ) : (
                    <Icon className="size-[22px] shrink-0" strokeWidth={shown ? 2.4 : 1.8} />
                  )}
                  <span className="whitespace-nowrap">{shortLabel ?? label}</span>
                </Link>
              </div>
            )
          })}
        </motion.nav>

        {/* Sin sesion (paginas publicas) no hay nada que crear */}
        {session && (
          // Mientras la ventana esta abierta el boton se esconde (la ventana sale de el). Al cerrar,
          // cuando la ventana termina de encogerse sobre el, la "recoge": aparece chico, se infla
          // un poco de mas y se acomoda, y el + da un cuarto de vuelta de regreso.
          // Escondido conserva su tamano (scale 1) porque la ventana lo mide para saber a donde regresar
          <motion.button
            type="button"
            aria-label={createLabel}
            title={createLabel}
            onClick={(event) => setCreating({ kind, origin: event.currentTarget })}
            whileTap={{ scale: 0.92 }}
            initial={false}
            animate={
              creating
                ? { opacity: 0, scale: 1, transition: { duration: 0 } }
                : {
                    opacity: 1,
                    scale: [0.7, 1.12, 0.97, 1],
                    transition: {
                      opacity: { delay: 0.2, duration: 0.08 },
                      scale: { delay: 0.2, duration: 0.42, ease: 'easeOut', times: [0, 0.45, 0.75, 1] },
                    },
                  }
            }
            className={cn(
              'liquid-glass nav-ceramic-create relative flex size-12 shrink-0 items-center justify-center rounded-2xl text-white dark:text-black outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              creating && 'pointer-events-none',
            )}
          >
            <motion.span
              initial={false}
              animate={creating ? { rotate: 90 } : { rotate: 0 }}
              transition={creating ? { duration: 0 } : { delay: 0.2, type: 'spring', visualDuration: 0.4, bounce: 0.3 }}
              className="flex"
            >
              <Plus className="size-6" />
            </motion.span>
          </motion.button>
        )}
        </div>
      </div>

      <AddItemDialog origin={creating?.kind === 'item' ? creating.origin : null} onClose={closeCreate} />
      <CreateListingDialog origin={creating?.kind === 'listing' ? creating.origin : null} onClose={closeCreate} />
      <PublishPostDialog origin={creating?.kind === 'post' ? creating.origin : null} onClose={closeCreate} />
    </>
  )
}
