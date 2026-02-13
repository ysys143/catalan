import type { ExerciseResult } from '../types/exercise'
import SpeakButton from './SpeakButton'
import { isKorean } from '../lib/textUtils'

interface QuizSummaryProps {
  results: ExerciseResult[]
  totalScore: number
  maxScore: number
  onRetryAll: () => void
  onRetryWrong: () => void
  onDashboard: () => void
  language: 'catalan' | 'spanish'
}

export default function QuizSummary({
  results,
  totalScore,
  maxScore,
  onRetryAll,
  onRetryWrong,
  onDashboard,
  language,
}: QuizSummaryProps) {
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0

  let correctCount = 0
  let partialCount = 0
  let incorrectCount = 0
  const wrongItems: ExerciseResult[] = []

  for (const r of results) {
    if (r.result.correct && !r.result.partial) {
      correctCount++
    } else if (r.result.partial) {
      partialCount++
    } else {
      incorrectCount++
    }
    if (!r.result.correct) {
      wrongItems.push(r)
    }
  }

  // Praise tiers
  let praise: string
  if (percentage >= 90) {
    praise = '완벽합니다!'
  } else if (percentage >= 70) {
    praise = '잘했습니다!'
  } else if (percentage >= 50) {
    praise = '좋은 시작입니다!'
  } else {
    praise = '다시 도전해 보세요!'
  }

  // Score color
  let scoreColorClass: string
  if (percentage >= 90) scoreColorClass = 'text-green-600 dark:text-green-400'
  else if (percentage >= 70) scoreColorClass = 'text-catalan'
  else if (percentage >= 50) scoreColorClass = 'text-yellow-600 dark:text-yellow-400'
  else scoreColorClass = 'text-red-600 dark:text-red-400'

  return (
    <div className="flex justify-center py-8 animate-scale-in">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 w-full max-w-lg text-center">
        {/* Title */}
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
          퀴즈 결과
        </h2>

        {/* Score display */}
        <div className="flex items-baseline justify-center gap-1 mb-2">
          <span className={`text-5xl font-bold ${scoreColorClass}`}>
            {totalScore}
          </span>
          <span className="text-2xl text-slate-400 font-light">/</span>
          <span className="text-2xl text-slate-500 dark:text-slate-400 font-semibold">
            {maxScore}
          </span>
          <span className="text-lg text-slate-500 dark:text-slate-400 ml-1">점</span>
        </div>

        {/* Percentage */}
        <p className="text-xl font-bold text-slate-500 dark:text-slate-400 mb-2">
          {percentage}%
        </p>

        {/* Praise */}
        <p className="text-base text-slate-600 dark:text-slate-300 mb-6">
          {praise}
        </p>

        {/* Stats */}
        <div className="flex justify-center gap-6 mb-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
            <span className="text-slate-600 dark:text-slate-300">정답: {correctCount}개</span>
          </div>
          {partialCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
              <span className="text-slate-600 dark:text-slate-300">부분 정답: {partialCount}개</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-slate-600 dark:text-slate-300">오답: {incorrectCount}개</span>
          </div>
        </div>

        {/* Wrong answer review */}
        {wrongItems.length > 0 && (
          <div className="text-left mb-6">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3">
              틀린 문제 복습
            </h3>
            <div className="space-y-3 max-h-48 overflow-y-auto">
              {wrongItems.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg text-sm"
                >
                  <p className="font-medium text-slate-800 dark:text-slate-200 mb-1">
                    {item.exercise.prompt || item.exercise.sentence || ''}
                  </p>
                  <p className="text-red-600 dark:text-red-400">
                    내 답: {item.userAnswer || '(미입력)'}
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="text-green-700 dark:text-green-400">
                      정답: {item.result.correctAnswer}
                    </p>
                    {!isKorean(item.result.correctAnswer) && (
                      <SpeakButton text={item.result.correctAnswer} language={language} size="sm" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRetryAll}
            className="w-full sm:w-auto px-6 py-2.5 bg-catalan text-white font-semibold rounded-lg hover:bg-catalan-dark transition"
          >
            다시 풀기
          </button>
          <button
            type="button"
            onClick={onDashboard}
            className="w-full sm:w-auto px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 transition"
          >
            대시보드로 돌아가기
          </button>
          {wrongItems.length > 0 && (
            <button
              type="button"
              onClick={onRetryWrong}
              className="w-full sm:w-auto px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 transition"
            >
              틀린 문제만 다시 풀기
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
