import { ArrowLeft, ChevronRight, FileText, LogOut, MessageSquareText, Moon, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { PageTitle } from '@/components/PageTitle'
import { Button } from '@/components/ui/button'
import { useSignOut } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { CONTACT_EMAIL } from '@/pages/legal/LegalPage'
import { DeleteAccountDialog } from './DeleteAccountDialog'

const rowClass =
  'flex items-center gap-3 rounded-xl p-3.5 text-[15px] font-medium transition-colors duration-150 hover:bg-accent md:p-3 md:text-sm'

// Opciones de la cuenta que no se usan a diario: cerrar sesion, aviso de privacidad, terminos y borrar la cuenta
export function MoreOptionsPage() {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const signOut = useSignOut()
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <Button variant="ghost" size="sm" className="-mb-4 -ml-2 self-start" onClick={() => navigate(-1)}>
        <ArrowLeft />
        Volver
      </Button>
      <PageTitle title="Mas opciones" />

      <section aria-labelledby="apariencia" className="flex flex-col gap-1 rounded-2xl border bg-card p-1.5">
        <h2 id="apariencia" className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
          Apariencia
        </h2>
        <button type="button" role="switch" aria-checked={isDark} onClick={(event) => toggleTheme(event)} className={`${rowClass} text-left`}>
          <Moon className="size-4 text-muted-foreground" />
          <span className="flex-1">Modo oscuro</span>
          {/* Interruptor: la bolita se recorre a la derecha cuando esta encendido */}
          <span
            aria-hidden
            className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150 ${isDark ? 'bg-foreground' : 'bg-muted'}`}
          >
            <span
              className={`size-5 rounded-full bg-background shadow transition-transform duration-150 ${isDark ? 'translate-x-4' : ''}`}
            />
          </span>
        </button>
      </section>

      <section aria-labelledby="sesion" className="flex flex-col gap-1 rounded-2xl border bg-card p-1.5">
        <h2 id="sesion" className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
          Sesion
        </h2>
        {/* Al cerrar sesion, RequireAuth te manda a /login */}
        <button
          type="button"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
          className={`${rowClass} text-left disabled:opacity-50`}
        >
          <LogOut className="size-4 text-muted-foreground" />
          <span className="flex-1">{signOut.isPending ? 'Cerrando sesion' : 'Cerrar sesion'}</span>
        </button>
      </section>

      {/* Beta: un correo ya con asunto y preguntas, para que reportar un error sea rapido */}
      <section aria-labelledby="ayuda" className="flex flex-col gap-1 rounded-2xl border bg-card p-1.5">
        <h2 id="ayuda" className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
          Ayuda
        </h2>
        <a href={feedbackLink()} className={rowClass}>
          <MessageSquareText className="size-4 text-muted-foreground" />
          <span className="flex flex-1 flex-col">
            Enviar comentarios
            <span className="text-xs font-normal text-muted-foreground">Cuentanos un error o una idea</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </a>
      </section>

      <section aria-labelledby="legal" className="flex flex-col gap-1 rounded-2xl border bg-card p-1.5">
        <h2 id="legal" className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
          Legal
        </h2>
        <Link to="/privacidad" className={rowClass}>
          <ShieldCheck className="size-4 text-muted-foreground" />
          <span className="flex-1">Aviso de privacidad</span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <Link to="/terminos" className={rowClass}>
          <FileText className="size-4 text-muted-foreground" />
          <span className="flex-1">Terminos de uso</span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      </section>

      <section aria-labelledby="cuenta" className="flex flex-col gap-1 rounded-2xl border border-destructive/40 bg-card p-1.5">
        <h2 id="cuenta" className="px-3 pt-2 pb-1 text-xs font-medium text-destructive">
          Cuenta
        </h2>
        <button type="button" onClick={() => setDeleting(true)} className={`${rowClass} text-left text-destructive`}>
          <Trash2 className="size-4" />
          <span className="flex-1">Borrar mi cuenta</span>
          <ChevronRight className="size-4" />
        </button>
      </section>

      <DeleteAccountDialog open={deleting} onClose={() => setDeleting(false)} />
    </div>
  )
}

// Correo para comentarios con el celular o navegador, para poder reproducir el error
function feedbackLink() {
  const body = [
    'Que paso o que idea tienes:',
    '',
    '',
    'En que pantalla estabas:',
    '',
    '',
    '---',
    `Dispositivo: ${navigator.userAgent}`,
  ].join('\n')
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Comentarios de la beta de Niche')}&body=${encodeURIComponent(body)}`
}
