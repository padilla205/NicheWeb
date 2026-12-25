import { type MouseEvent, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'niche-theme'

// Tema guardado por el usuario o, si nunca eligio, el del sistema operativo
function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Si el navegador bloquea localStorage, se usa el tema del sistema
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// Un solo tema para toda la app: el boton de la barra y el de Mas opciones siempre coinciden
let theme = getInitialTheme()
document.documentElement.classList.toggle('dark', theme === 'dark')
const listeners = new Set<() => void>()

function applyTheme(next: Theme) {
  theme = next
  document.documentElement.classList.toggle('dark', theme === 'dark')
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Sin localStorage el tema funciona igual, solo no se recuerda
  }
  listeners.forEach((listener) => listener())
}

// Cambia el tema al instante sin que cada elemento haga una transicion desigual por su cuenta
function swapWithoutSmear(next: Theme) {
  const root = document.documentElement
  root.classList.add('theme-switching')
  applyTheme(next)
  void root.offsetHeight
  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.classList.remove('theme-switching'))
  })
}

// Punto desde donde nace la ola circular: donde tocaste o el centro del boton si usaste teclado
function getOrigin(event?: MouseEvent<HTMLElement>) {
  if (event) {
    if (event.clientX !== 0 || event.clientY !== 0) return { x: event.clientX, y: event.clientY }
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  return { x: window.innerWidth - 32, y: 32 }
}

// Cambio de tema con ola circular fluida (View Transitions API); si el navegador no la soporta o
// el usuario prefiere menos movimiento, cambia directo y limpio sin barrido
function setTheme(next: Theme, event?: MouseEvent<HTMLElement>) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion || typeof document.startViewTransition !== 'function') {
    swapWithoutSmear(next)
    return
  }

  const root = document.documentElement
  const { x, y } = getOrigin(event)
  const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

  root.classList.add('theme-transitioning', 'theme-switching')
  const transition = document.startViewTransition(() => {
    flushSync(() => applyTheme(next))
  })

  transition.ready
    .then(() => {
      root.classList.remove('theme-switching')
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`] },
        { duration: 450, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {
      // Si se interrumpe con otro clic rapido, el tema nuevo ya quedo aplicado
    })

  transition.finished.finally(() => {
    root.classList.remove('theme-transitioning', 'theme-switching')
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useTheme() {
  const current = useSyncExternalStore(subscribe, () => theme)
  return {
    theme: current,
    toggleTheme: (event?: MouseEvent<HTMLElement>) => setTheme(current === 'dark' ? 'light' : 'dark', event),
  }
}
