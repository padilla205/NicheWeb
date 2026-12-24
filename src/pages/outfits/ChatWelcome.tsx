import { ArrowUpRight, Briefcase, Heart, type LucideIcon, ShoppingBag, Sun } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { BrandMark } from '@/components/BrandMark'
import type { SendOrigin } from '@/lib/outfitChat'

const starters: { icon: LucideIcon; text: string; hint: string }[] = [
  { icon: Sun, text: 'Outfit para hoy segun el clima', hint: 'Adaptado al clima actual' },
  { icon: Heart, text: 'Algo para una cita', hint: 'Combinacion cuidada con tu ropa' },
  { icon: Briefcase, text: 'Un look para la oficina', hint: 'Comodo y presentable' },
  { icon: ShoppingBag, text: 'Que me falta comprar', hint: 'Opciones del marketplace' },
]

type ChatWelcomeProps = {
  onAsk: (text: string, origin?: SendOrigin) => void
  disabled: boolean
  // Sin prendas: avisa que agregue al closet (igual puede preguntar y ver ventas)
  hasItems: boolean
}

// Antes de la primera pregunta: bienvenida enmarcada y 4 ideas para empezar con un toque
export function ChatWelcome({ onAsk, disabled, hasItems }: ChatWelcomeProps) {
  const reduceMotion = useReducedMotion()
  const itemVariants = reduceMotion
    ? undefined
    : {
        hidden: { opacity: 0, y: 10, filter: 'blur(4px)' },
        visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.25, ease: 'easeOut' as const } },
      }

  return (
    <motion.div
      initial={reduceMotion ? false : 'hidden'}
      animate="visible"
      variants={reduceMotion ? undefined : { visible: { transition: { staggerChildren: 0.08 } } }}
      className="mx-auto my-auto flex w-full max-w-2xl flex-col gap-6 py-2"
    >
      <motion.div variants={itemVariants} className="flex flex-col items-start gap-3">
        {/* Marco concentrico: 16px afuera (rounded-2xl), 6px de padding, 10px adentro */}
        <span
          aria-hidden
          className="inline-flex size-12 items-center justify-center rounded-2xl border border-border bg-background p-1.5"
        >
          <span className="flex size-full items-center justify-center rounded-[10px] bg-foreground text-background">
            <BrandMark className="size-5" />
          </span>
        </span>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-2xl font-bold tracking-tight md:text-3xl">Que te pones hoy?</h3>
          <p className="max-w-lg text-sm leading-relaxed text-muted-foreground md:text-[15px]">
            {hasItems
              ? 'Preguntame como combinar tu ropa. Armo outfits con las prendas de tu closet y, si te falta algo, te enseño opciones del marketplace.'
              : 'Agrega prendas a tu closet para que arme outfits con tu ropa. Mientras, puedo enseñarte opciones del marketplace.'}
            {hasItems && ' Toca Sorprendeme para uno al azar.'}
          </p>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="flex flex-col gap-2.5">
        <p className="text-xs font-medium text-muted-foreground">Ideas para empezar</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {starters.map(({ icon: Icon, text, hint }) => (
            <button
              key={text}
              type="button"
              disabled={disabled}
              onClick={(event) => onAsk(text, event.currentTarget.getBoundingClientRect())}
              // Radios concentricos: 20px afuera, 10px de padding (p-2.5), 10px en el recuadro del icono
              className="group flex items-center gap-3 rounded-[20px] border border-border bg-background p-2.5 pr-3.5 text-left transition-[background-color,border-color,scale] duration-150 outline-none hover:border-foreground/25 hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50"
            >
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-card text-foreground shadow-none ring-1 ring-border transition-colors duration-150 group-hover:bg-foreground group-hover:text-background group-hover:ring-foreground"
              >
                <Icon className="size-[18px]" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{text}</span>
                <span className="block truncate text-xs text-muted-foreground">{hint}</span>
              </span>
              <ArrowUpRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground/60 transition-[color,translate] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                strokeWidth={1.5}
              />
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}
