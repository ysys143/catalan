interface StatsBarProps {
  totalPoints: number
  lessonsCompleted: number
  totalLessons: number
  percentage: number
}

export default function StatsBar({
  totalPoints,
  lessonsCompleted,
  totalLessons,
  percentage,
}: StatsBarProps) {
  return (
    <div className="flex items-center justify-center gap-6 md:gap-8 p-4 md:px-8 my-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
      <div className="flex flex-col items-center gap-1">
        <span className="text-2xl md:text-3xl font-bold">{totalPoints}</span>
        <span className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
          총 점수
        </span>
      </div>

      <div className="w-px h-8 bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />

      <div className="flex flex-col items-center gap-1">
        <span className="text-2xl md:text-3xl font-bold">
          {lessonsCompleted}/{totalLessons}
        </span>
        <span className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
          완료한 레슨
        </span>
      </div>

      <div className="w-px h-8 bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />

      <div className="flex flex-col items-center gap-1">
        <span className="text-2xl md:text-3xl font-bold">{percentage}%</span>
        <span className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
          진행률
        </span>
      </div>
    </div>
  )
}
