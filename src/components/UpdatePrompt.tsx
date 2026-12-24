import { RefreshCw } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'

// Cada cuanto se pregunta si hay version nueva mientras la app sigue abierta
const CHECK_EVERY_MS = 30 * 60 * 1000

// Aviso "Hay una version nueva": la app guardada en el celular no se cambia sola a media pantalla.
// Revisa al volver a la app y cada 30 minutos; al aceptar, se recarga con la version nueva
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {})
      }
      window.setInterval(check, CHECK_EVERY_MS)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })

  return (
    <AnimatePresence>
      {needRefresh && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          // Celular: encima de la barra de abajo. Computadora: en la esquina
          className="fixed inset-x-3 bottom-[calc(var(--nav-h)+0.75rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-card p-3 pl-4 shadow-lg ring-1 ring-foreground/10 md:right-6 md:bottom-6 md:left-auto md:mx-0"
        >
          <RefreshCw className="size-5 shrink-0 text-muted-foreground" />
          <p className="flex-1 text-sm">
            <span className="font-semibold">Hay una version nueva</span>
            <span className="block text-muted-foreground">Actualiza para ver lo mas reciente.</span>
          </p>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => setNeedRefresh(false)}>
            Despues
          </Button>
          <Button size="sm" className="rounded-full" onClick={() => updateServiceWorker(true)}>
            Actualizar
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
