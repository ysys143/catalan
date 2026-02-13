import { useRef, useEffect, useState } from 'react'
import type { NormalizedExercise } from '../types/exercise'
import SpecialCharPalette from './SpecialCharPalette'
import SpeakButton from './SpeakButton'
import { isKorean } from '../lib/textUtils'

interface TranslationExerciseProps {
  exercise: NormalizedExercise
  onSubmit: (answer: string) => void
  onHint: () => void
  hintUsed: boolean
  phase: 'answering' | 'feedback' | 'summary'
  language: 'catalan' | 'spanish'
}

export default function TranslationExercise({
  exercise,
  onSubmit,
  onHint,
  hintUsed,
  phase,
  language,
}: TranslationExerciseProps) {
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

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-sm">
      {/* Type label */}
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
        번역
      </p>

      {/* Prompt */}
      <div className="flex items-center gap-2 mb-2">
        <p className="text-xl font-bold text-slate-900 dark:text-slate-100 leading-relaxed">
          {exercise.prompt}
        </p>
        {!isKorean(exercise.prompt) && (
          <SpeakButton text={exercise.prompt} language={language} />
        )}
      </div>

      {/* Context */}
      {exercise.context && (
        <p className="text-sm text-slate-500 dark:text-slate-400 italic mb-4">
          {exercise.context}
        </p>
      )}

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
        placeholder="답을 입력하세요..."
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
