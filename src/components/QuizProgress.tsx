interface QuizProgressProps {
  currentIndex: number
  total: number
  totalScore: number
  maxScore: number
}

export default function QuizProgress({
  currentIndex,
  total,
  totalScore,
}: QuizProgressProps) {
  const pct = total > 0 ? Math.round((currentIndex / total) * 100) : 0

  return (
    <div className="mb-6">
      {/* Progress bar */}
      <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-3">
        <div
          className="h-full bg-catalan rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Counter + score */}
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-slate-500 dark:text-slate-400">
          문제 {currentIndex + 1} / {total}
        </span>
        <span className="font-semibold text-slate-500 dark:text-slate-400">
          점수: {totalScore}
        </span>
      </div>
    </div>
  )
}
