import { useState } from 'react'
import type { NormalizedExercise, CheckResult } from '../types/exercise'
import { normalizeAnswer, isKorean } from '../lib/textUtils'
import SpeakButton from './SpeakButton'

interface MultipleChoiceExerciseProps {
  exercise: NormalizedExercise
  onSubmit: (answer: string) => void
  onHint: () => void
  hintUsed: boolean
  phase: 'answering' | 'feedback' | 'summary'
  lastResult: CheckResult | null
  language: 'catalan' | 'spanish'
}

export default function MultipleChoiceExercise({
  exercise,
  onSubmit,
  onHint,
  hintUsed,
  phase,
  lastResult,
  language,
}: MultipleChoiceExerciseProps) {
  const options = exercise.options ?? []
  const disabled = phase === 'feedback'
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)

  const correctAnswerText = lastResult?.correctAnswer ?? ''

  const handleClick = (opt: string, idx: number) => {
    if (disabled) return
    setSelectedIdx(idx)
    onSubmit(opt)
  }

  const getOptionClass = (opt: string, idx: number) => {
    const base =
      'w-full text-left p-4 rounded-lg border transition flex items-center gap-3'

    if (!disabled) {
      return `${base} border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer`
    }

    const isCorrect = normalizeAnswer(opt) === normalizeAnswer(correctAnswerText)
    const isSelected = idx === selectedIdx

    if (isCorrect) {
      return `${base} border-green-500 bg-green-50 dark:bg-green-500/15`
    }
    if (isSelected && !isCorrect) {
      return `${base} border-red-500 bg-red-50 dark:bg-red-500/15`
    }
    return `${base} border-slate-200 dark:border-slate-600 opacity-60`
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-sm">
      {/* Type label */}
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
        객관식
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

      {/* Options */}
      <div className="flex flex-col gap-2 mb-4">
        {options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => handleClick(opt, idx)}
            className={getOptionClass(opt, idx)}
          >
            <span className="w-8 h-8 flex items-center justify-center rounded bg-slate-100 dark:bg-slate-600 text-sm font-bold text-slate-500 dark:text-slate-300 flex-shrink-0">
              {String.fromCharCode(65 + idx)}
            </span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {opt}
            </span>
            {!isKorean(opt) && (
              <SpeakButton text={opt} language={language} size="sm" />
            )}
          </button>
        ))}
      </div>

      {/* Hint */}
      {exercise.hint && !hintUsed && !disabled && (
        <div className="flex">
          <button
            type="button"
            onClick={onHint}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            힌트 보기 (-2점)
          </button>
        </div>
      )}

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
