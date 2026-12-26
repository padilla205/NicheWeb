// Botones de icono de la barra de arriba (buscar, notificaciones, mensajes, tema): cuadrados con
// esquinas suaves, mismo tamano y respuesta al tocar, para que se vean como un solo grupo
// (topbar-icon: en modo claro se vuelven circulos blancos, ver "Estilo ceramica" en index.css)
export const topBarIconClass =
  'topbar-icon relative flex size-10 max-md:size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-[color,background-color,scale] duration-150 outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-[0.94] motion-reduce:transition-none'

// Cabecera negra de las pantallas en celular (closet, feed): lleva la clase dark para que todo lo de
// adentro se pinte en modo oscuro aunque la app este en claro
export const mobileHeroClass = 'dark -mx-4 -mt-4 bg-black px-4 pt-3 pb-12 text-foreground md:hidden'

// Hoja que sube sobre la cabecera negra en celular, con las esquinas de arriba redondeadas. Llega
// hasta abajo de la pantalla (cubre el espacio que se deja para la barra). En modo claro es blanca
// con cuadritos gris claro (ver .sheet en index.css)
export const mobileSheetClass =
  'sheet max-md:relative max-md:-mx-4 max-md:-mt-6 max-md:-mb-[calc(var(--nav-h)+1rem+env(safe-area-inset-bottom))] max-md:rounded-t-[2rem] max-md:bg-background max-md:px-4 max-md:pt-5 max-md:pb-[calc(var(--nav-h)+1rem+env(safe-area-inset-bottom))] dark:max-md:border-t dark:max-md:border-white/10'

// Marco del chat. En computadora: caja con borde bajo el titulo. En celular: de orilla a orilla y
// exactamente del alto que queda entre la barra de arriba (4rem) y la de abajo, sin titulo encima,
// para que haya mas espacio para leer y escribir (los margenes negativos anulan el relleno de la pagina)
export const chatFrameClass =
  'flex flex-col overflow-hidden bg-card max-md:-mx-4 max-md:-mt-4 max-md:-mb-4 max-md:h-[calc(100dvh-4rem-var(--nav-h)-env(safe-area-inset-top)-env(safe-area-inset-bottom))] md:h-[calc(100dvh-11rem)] md:min-h-[32rem] md:rounded-3xl md:border-2 md:border-border'
