import { ArrowUp, Shuffle } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CHAT_MAX_LENGTH, type SendOrigin } from '@/lib/outfitChat'

type ChatComposerProps = {
  // origin: donde estaba el texto, para que la burbuja suba desde ahi
  onSend: (text: string, origin: SendOrigin) => void
  // Outfit al azar con tus prendas, sin la IA
  onSurprise: (origin: SendOrigin) => void
  disabled: boolean
  // Preguntas que quedan hoy; undefined mientras se cuenta
  remaining?: number
}

// Caja para escribir: Enter manda, Shift + Enter hace otro renglon y crece hasta 5 renglones.
// Abajo a la izquierda va Sorprendeme y a la derecha el boton de enviar
export function ChatComposer({ onSend, onSurprise, disabled, remaining }: ChatComposerProps) {
  const [text, setText] = useState('')
  const empty = text.trim().length === 0
  const out = remaining === 0
  const fieldRef = useRef<HTMLTextAreaElement>(null)

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (empty || disabled || out) return
    onSend(text.trim(), fieldRef.current!.getBoundingClientRect())
    setText('')
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div className="flex flex-col gap-1 rounded-[1.75rem] border bg-card p-2 shadow-sm focus-within:ring-3 focus-within:ring-ring/50">
        <textarea
          ref={fieldRef}
          aria-label="Pregunta al asistente"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKey}
          placeholder={out ? 'Ya no te quedan preguntas hoy' : 'Pregunta como combinar tu ropa'}
          maxLength={CHAT_MAX_LENGTH}
          rows={1}
          disabled={out}
          className="field-sizing-content max-h-36 min-h-11 w-full resize-none bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="outline" className="h-10 rounded-full px-4" onClick={(event) => onSurprise(event.currentTarget.getBoundingClientRect())} disabled={disabled}>
            <Shuffle />
            Sorprendeme
          </Button>
          <Button type="submit" size="icon" aria-label="Enviar" className="size-10 shrink-0 rounded-full" disabled={empty || disabled || out}>
            <ArrowUp />
          </Button>
        </div>
      </div>
      {remaining !== undefined && (
        <p className="px-4 text-xs text-muted-foreground">
          {out ? 'Mañana tendras preguntas nuevas. Sorprendeme sigue funcionando.' : `Te quedan ${remaining} preguntas hoy`}
        </p>
      )}
    </form>
  )
}
