import { useEffect, useRef } from 'react'
import type { CheckResult } from '../types/exercise'
import SpeakButton from './SpeakButton'
import { isKorean } from '../lib/textUtils'
import { useTts } from '../hooks/useTts'

interface FeedbackCardProps {
  result: CheckResult
  isLast: boolean
  onNext: () => void
  language: 'catalan' | 'spanish'
}

export default function FeedbackCard({ result, isLast, onNext, language }: FeedbackCardProps) {
  const { correct, partial, points, maxPoints, message, correctAnswer, hintPenalty } = result
  const { speak, settings } = useTts()
  const autoPlayedRef = useRef(false)

  useEffect(() => {
    if (settings.autoPlay && correctAnswer && !isKorean(correctAnswer) && !autoPlayedRef.current) {
      autoPlayedRef.current = true
      speak(correctAnswer, language)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [correctAnswer, language])

  // Determine style variant
  let wrapperClass: string
  let icon: string
  let title: string

  if (correct && !partial) {
    wrapperClass = 'bg-green-50 dark:bg-green-500/10 border border-green-300 dark:border-green-500/30 rounded-xl p-6'
    icon = '[O]'
    title = '정확합니다!'
  } else if (partial) {
    wrapperClass = 'bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-300 dark:border-yellow-500/30 rounded-xl p-6'
    icon = '[\u25B3]'
    title = message
  } else {
    wrapperClass = 'bg-red-50 dark:bg-red-500/10 border border-red-300 dark:border-red-500/30 rounded-xl p-6'
    icon = '[X]'
    title = '아쉽습니다.'
  }

  return (
    <div className={`${wrapperClass} mt-4 animate-slide-up`}>
      {/* Icon */}
      <p className="text-3xl mb-2 text-center">{icon}</p>

      {/* Title / message */}
      <p className={`text-lg font-bold text-center mb-2 ${
        correct && !partial
          ? 'text-green-700 dark:text-green-400'
          : partial
            ? 'text-yellow-700 dark:text-yellow-400'
            : 'text-red-700 dark:text-red-400'
      }`}>
        {title}
      </p>

      {/* Points */}
      <p className="text-center text-sm font-semibold text-slate-600 dark:text-slate-300 mb-1">
        {points} / {maxPoints} 점
      </p>

      {/* Hint penalty note */}
      {hintPenalty && (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mb-2">
          힌트 사용으로 -2점
        </p>
      )}

      {/* Correct answer (shown when wrong) */}
      {!correct && (
        <div className="flex items-center justify-center gap-2 mb-3">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            정답: <strong className="font-bold">{correctAnswer}</strong>
          </p>
          {!isKorean(correctAnswer) && (
            <SpeakButton text={correctAnswer} language={language} size="md" />
          )}
        </div>
      )}

      {/* Next button */}
      <div className="flex justify-center mt-4">
        <button
          type="button"
          onClick={onNext}
          autoFocus
          className="px-6 py-2.5 bg-catalan text-white font-semibold rounded-lg hover:bg-catalan-dark transition"
        >
          {isLast ? '결과 보기' : '다음 문제'}
        </button>
      </div>
    </div>
  )
}
