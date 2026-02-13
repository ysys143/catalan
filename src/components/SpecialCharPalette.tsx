import type { RefObject } from 'react'

const CHARS = [
  'à','è','é','í','ï','ò','ó','ú','ü','ç','ñ','l·l',
  'À','È','É','Í','Ï','Ò','Ó','Ú','Ü','Ç','Ñ',
  '¿','¡',
]

interface SpecialCharPaletteProps {
  inputRef: RefObject<HTMLInputElement | null>
}

function insertAtCursor(input: HTMLInputElement, text: string) {
  const start = input.selectionStart ?? input.value.length
  const end = input.selectionEnd ?? input.value.length
  const val = input.value

  input.value = val.substring(0, start) + text + val.substring(end)
  const newPos = start + text.length
  input.setSelectionRange(newPos, newPos)

  // Fire input event so React picks up value changes
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

export default function SpecialCharPalette({ inputRef }: SpecialCharPaletteProps) {
  const handleClick = (char: string) => {
    const el = inputRef.current
    if (!el) return
    insertAtCursor(el, char)
    el.focus()
  }

  return (
    <div className="flex flex-wrap gap-1 justify-center p-2 bg-slate-100 dark:bg-slate-700/50 rounded-lg mb-3">
      {CHARS.map((char) => (
        <button
          key={char}
          type="button"
          className="min-w-[40px] h-10 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:border-catalan active:scale-95 transition text-sm font-medium select-none"
          onClick={() => handleClick(char)}
        >
          {char}
        </button>
      ))}
    </div>
  )
}
