import { MotionConfig } from 'motion/react'
import { Outlet } from 'react-router'
import { MobileNav } from '@/components/MobileNav'
import { SideNav } from '@/components/SideNav'
import { TopBar } from '@/components/TopBar'

export function AppLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar />
      <div className="flex">
        <main className="min-w-0 flex-1 p-4 pb-[calc(var(--nav-h)+1rem+env(safe-area-inset-bottom))] md:p-6">
          {/* Al cambiar de seccion el contenido aparece de inmediato, como las pestañas de una app. Antes
              entraba con un fundido desde transparente: se alcanzaba a ver el fondo gris antes de la
              cabecera negra y parecia un parpadeo */}
          <MotionConfig reducedMotion="user">
            {/* En computadora el contenido no pasa de 1280 px y va centrado, para que no se vea esparcido */}
            <div className="md:mx-auto md:max-w-7xl">
              <Outlet />
            </div>
          </MotionConfig>
        </main>
        <SideNav />
      </div>
      <MobileNav />
    </div>
  )
}
