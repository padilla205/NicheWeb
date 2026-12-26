import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import type { ClosetItem } from '@/lib/clothing'
import { photoUrl } from '@/lib/photos'
import { AssistantAvatar } from './ChatBubble'

// Lo que va diciendo mientras espera la respuesta (cambia cada poco tiempo, sin regresar)
const steps = ['Revisando tu closet', 'Armando combinaciones', 'Casi listo']
const STEP_MS = 2200

// Fotos en la bolita: suficientes para que se vea llena aunque tengas pocas prendas
const TILES = 20
const RADIUS = 19
// Angulo dorado: reparte los puntos parejo sobre la esfera sin que se amontonen en los polos
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

// Mientras el asistente piensa: una bolita 3D hecha con fotos de tus prendas que gira, y un texto
// que cuenta que esta haciendo. Si tienes menos de 4 prendas con foto, tres puntos que laten
export function ChatThinking({ items }: { items: ClosetItem[] }) {
  const [step, setStep] = useState(0)
  const reduceMotion = useReducedMotion()
  const photos = useMemo(
    () => items.filter((item) => item.photoPaths[0]).slice(0, TILES).map((item) => photoUrl(item.photoPaths[0], true)),
    [items],
  )

  useEffect(() => {
    if (step >= steps.length - 1) return
    const timer = setTimeout(() => setStep((current) => current + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [step])

  return (
    <div role="status" aria-label={`El asistente esta pensando: ${steps[step]}`} className="flex items-center gap-3">
      <AssistantAvatar />
      <span className="inline-flex items-center gap-3 rounded-2xl rounded-tl-md border border-border bg-background py-2 pr-4 pl-2">
        {photos.length >= 4 ? <ClosetOrb photos={photos} /> : <Dots />}
        <span className="relative grid text-sm text-muted-foreground">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={step}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, filter: 'blur(2px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(2px)' }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="col-start-1 row-start-1 whitespace-nowrap"
            >
              {steps[step]}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
    </div>
  )
}

// Las fotos acomodadas sobre una esfera (CSS 3D), recortada en circulo; la esfera gira sola
function ClosetOrb({ photos }: { photos: string[] }) {
  const tiles = Array.from({ length: TILES }, (_, i) => {
    const y = 1 - (i / (TILES - 1)) * 2
    return {
      src: photos[i % photos.length],
      lat: (Math.asin(y) * 180) / Math.PI,
      lon: ((GOLDEN * i * 180) / Math.PI) % 360,
    }
  })
  return (
    <span aria-hidden className="relative size-11 shrink-0 overflow-hidden rounded-full bg-muted [perspective:160px]">
      <span className="chat-orb absolute inset-0 [transform-style:preserve-3d]">
        {tiles.map((tile, i) => (
          <img
            key={i}
            src={tile.src}
            alt=""
            decoding="async"
            className="absolute top-1/2 left-1/2 -mt-[9px] -ml-[9px] size-[18px] rounded-[4px] object-cover [backface-visibility:hidden]"
            style={{ transform: `rotateY(${tile.lon}deg) rotateX(${tile.lat}deg) translateZ(${RADIUS}px)` }}
          />
        ))}
      </span>
      {/* Sombra interior: la bolita se ve redonda, con luz arriba */}
      <span className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_-6px_10px_rgb(0_0_0/0.25),inset_0_4px_8px_rgb(255_255_255/0.25)]" />
    </span>
  )
}

function Dots() {
  return (
    <span className="inline-flex items-center gap-1.5 py-1.5 pl-2">
      {[0, 150, 300].map((delay) => (
        <span key={delay} className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </span>
  )
}
