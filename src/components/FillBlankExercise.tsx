import { useRef, useEffect, useState } from 'react'
import type { NormalizedExercise } from '../types/exercise'
import SpecialCharPalette from './SpecialCharPalette'
import SpeakButton from './SpeakButton'
import { isKorean } from '../lib/textUtils'

interface FillBlankExerciseProps {
  exercise: NormalizedExercise
  onSubmit: (answer: string) => void
  onHint: () => void
  hintUsed: boolean
  phase: 'answering' | 'feedback' | 'summary'
  language: 'catalan' | 'spanish'
}

/** Replace blank markers in a sentence with a styled span. */
function renderSentenceWithBlank(sentence: string) {
  // Match common blank markers: ___, [...], (...)
  const parts = sentence.split(/(_{2,}|___+|\[\.\.\.\]|\(\.\.\.\))/g)
  return parts.map((part, i) => {
    if (/^_{2,}$|^___+$|^\[\.\.\.\]$|^\(\.\.\.\)$/.test(part)) {
      return (
        <span
          key={i}
          className="inline-block min-w-[80px] border-b-3 border-catalan bg-catalan-light dark:bg-catalan/15 rounded-t px-2 py-0.5 mx-1 text-center font-semibold text-catalan"
        >
          ______
        </span>
      )
    }
    return <span key={i}>{part}</span>
  })
}

export default function FillBlankExercise({
  exercise,
  onSubmit,
  onHint,
  hintUsed,
  phase,
  language,
}: FillBlankExerciseProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const disabled = phase === 'feedback'

  useEffect(() => {
    if (phase === 'answering') {
      setValue('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [exercise.id, phase])

  const handleSubmit = () => {
    if (!disabled) onSubmit(value)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  const sentence = exercise.sentence || exercise.prompt || ''

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-sm">
      {/* Type label */}
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
        빈칸 채우기
      </p>

      {/* Instruction / prompt (shown if both prompt and sentence exist) */}
      {exercise.prompt && exercise.sentence && (
        <p className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2 leading-relaxed">
          {exercise.prompt}
        </p>
      )}

      {/* Sentence with blank */}
      <div className="flex items-center justify-center gap-2 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg mb-4">
        <p className="text-lg text-slate-800 dark:text-slate-200 leading-loose text-center">
          {renderSentenceWithBlank(sentence)}
        </p>
        {!isKorean(sentence) && (
          <SpeakButton
            text={sentence.replace(/(_{2,}|___+|\[\.\.\.\]|\(\.\.\.\))/g, String(exercise.answer))}
            language={language}
          />
        )}
      </div>

      {/* Special character palette */}
      <SpecialCharPalette inputRef={inputRef} />

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder="빈칸에 들어갈 단어를 입력하세요..."
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-3 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-catalan outline-none disabled:opacity-60 mb-4"
      />

      {/* Actions */}
      <div className="flex items-center gap-3">
        {exercise.hint && !hintUsed && !disabled && (
          <button
            type="button"
            onClick={onHint}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            힌트 보기 (-2점)
          </button>
        )}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled}
          className="ml-auto px-6 py-2.5 bg-catalan text-white font-semibold rounded-lg hover:bg-catalan-dark disabled:opacity-50 transition"
        >
          확인
        </button>
      </div>

      {/* Hint area */}
      {hintUsed && exercise.hint && (
        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-300 dark:border-yellow-500/30 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-300">
            [힌트] {exercise.hint}
          </p>
        </div>
      )}
    </div>
  )
}
