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
  // SVG circle properties for progress ring
  const radius = 28
  const strokeWidth = 4
  const normalizedRadius = radius - strokeWidth / 2
  const circumference = normalizedRadius * 2 * Math.PI
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-850 border border-slate-200/60 dark:border-slate-700/60 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/30">
      {/* Subtle decorative gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/[0.02] to-transparent dark:from-blue-400/[0.03] pointer-events-none" />

      <div className="relative flex items-center justify-between gap-8 px-8 py-6">
        {/* Stat 1: Total Points */}
        <div className="flex flex-col items-start gap-1 min-w-0">
          <span className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">
            {totalPoints.toLocaleString()}
          </span>
          <span className="text-xs font-medium tracking-wide uppercase text-slate-400 dark:text-slate-500">
            총 점수
          </span>
        </div>

        {/* Divider */}
        <div className="w-px h-12 bg-gradient-to-b from-transparent via-slate-300 to-transparent dark:via-slate-600 shrink-0" aria-hidden="true" />

        {/* Stat 2: Lessons Completed */}
        <div className="flex flex-col items-start gap-1 min-w-0">
          <span className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">
            {lessonsCompleted}
            <span className="text-slate-400 dark:text-slate-500 font-bold">/{totalLessons}</span>
          </span>
          <span className="text-xs font-medium tracking-wide uppercase text-slate-400 dark:text-slate-500">
            완료한 레슨
          </span>
        </div>

        {/* Divider */}
        <div className="w-px h-12 bg-gradient-to-b from-transparent via-slate-300 to-transparent dark:via-slate-600 shrink-0" aria-hidden="true" />

        {/* Stat 3: Progress Ring (Visual Centerpiece) */}
        <div className="flex flex-col items-center gap-2 shrink-0">
          <div className="relative flex items-center justify-center">
            {/* Background glow effect */}
            <div className="absolute inset-0 bg-blue-500/10 dark:bg-blue-400/10 rounded-full blur-xl" />

            {/* SVG Progress Ring */}
            <svg
              height={radius * 2}
              width={radius * 2}
              className="transform -rotate-90 drop-shadow-sm"
            >
              {/* Background circle */}
              <circle
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-700"
                fill="transparent"
                strokeWidth={strokeWidth}
                r={normalizedRadius}
                cx={radius}
                cy={radius}
              />
              {/* Progress circle */}
              <circle
                stroke="currentColor"
                className="text-blue-600 dark:text-blue-500 transition-all duration-700 ease-out"
                fill="transparent"
                strokeWidth={strokeWidth}
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                r={normalizedRadius}
                cx={radius}
                cy={radius}
              />
            </svg>

            {/* Percentage number centered inside ring */}
            <span className="absolute inset-0 flex items-center justify-center text-xl font-black text-slate-900 dark:text-white">
              {percentage}
              <span className="text-xs ml-0.5 font-bold text-slate-500 dark:text-slate-400">%</span>
            </span>
          </div>

          <span className="text-xs font-medium tracking-wide uppercase text-slate-400 dark:text-slate-500">
            진행률
          </span>
        </div>
      </div>
    </div>
  )
}
