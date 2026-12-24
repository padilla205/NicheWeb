import { ArrowUp } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CHAT_MAX_LENGTH } from '@/lib/outfitChat'

type ChatComposerProps = {
  onSend: (text: string) => void
  disabled: boolean
  // Preguntas que quedan hoy; undefined mientras se cuenta
  remaining?: number
}

// Caja para escribir: Enter manda, Shift + Enter hace otro renglon. Crece hasta 5 renglones
export function ChatComposer({ onSend, disabled, remaining }: ChatComposerProps) {
  const [text, setText] = useState('')
  const empty = text.trim().length === 0
  const out = remaining === 0

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (empty || disabled || out) return
    onSend(text.trim())
    setText('')
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2 rounded-[1.75rem] border bg-card p-1.5 pl-5 shadow-sm focus-within:ring-3 focus-within:ring-ring/50">
        <textarea
          aria-label="Pregunta al asistente"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKey}
          placeholder={out ? 'Ya no te quedan preguntas hoy' : 'Pregunta como combinar tu ropa'}
          maxLength={CHAT_MAX_LENGTH}
          rows={1}
          disabled={out}
          className="field-sizing-content max-h-36 min-h-10 flex-1 resize-none bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        <Button type="submit" size="icon" aria-label="Enviar" className="size-10 shrink-0 rounded-full" disabled={empty || disabled || out}>
          <ArrowUp />
        </Button>
      </div>
      {remaining !== undefined && (
        <p className="px-4 text-xs text-muted-foreground">
          {out ? 'Mañana tendras preguntas nuevas. Mientras, prueba con Sorprendeme.' : `Te quedan ${remaining} preguntas hoy`}
        </p>
      )}
    </form>
  )
}
