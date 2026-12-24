import { MotionConfig, motion } from 'motion/react'
import { Outlet, useLocation } from 'react-router'
import { MobileNav } from '@/components/MobileNav'
import { SideNav } from '@/components/SideNav'
import { TopBar } from '@/components/TopBar'

export function AppLayout() {
  // Solo la seccion: abrir un chat (/chat/:id) no vuelve a animar toda la pagina
  const section = useLocation().pathname.split('/')[1]

  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar />
      <div className="flex">
        <main className="min-w-0 flex-1 p-4 pb-[calc(var(--nav-h)+1rem+env(safe-area-inset-bottom))] md:p-6">
          {/* Al cambiar de seccion el contenido aparece con un fundido corto, sin moverse: si subia, los
              buscadores y titulos se veian bajar y regresar a su lugar */}
          <MotionConfig reducedMotion="user">
            {/* En computadora el contenido no pasa de 1280 px y va centrado, para que no se vea esparcido */}
            <motion.div
              className="md:mx-auto md:max-w-7xl"
              key={section}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </MotionConfig>
        </main>
        <SideNav />
      </div>
      <MobileNav />
    </div>
  )
}
