import { Link } from 'react-router-dom'
import type { LessonMeta } from '../types/lesson'
import type { LessonRecord } from '../types/progress'

interface LessonCardProps {
  lesson: LessonMeta
  progress: LessonRecord | null
}

export default function LessonCard({ lesson, progress }: LessonCardProps) {
  const status = progress?.status ?? 'not_started'
  const bestScore = progress?.bestScore ?? 0

  // Status through visual tone
  const borderConfig = {
    not_started: '',
    in_progress: 'border-l-4 border-l-catalan',
    completed: 'border-l-4 border-l-emerald-500',
  }

  const opacityConfig = {
    not_started: '',
    in_progress: '',
    completed: 'opacity-90',
  }

  return (
    <Link
      to={`/lesson/${lesson.id}`}
      className={`
        group relative block
        bg-white dark:bg-slate-800
        rounded-xl border border-slate-200 dark:border-slate-700
        shadow-sm hover:shadow-lg
        transition-all duration-300
        overflow-hidden
        ${borderConfig[status]}
        ${opacityConfig[status]}
      `}
    >
      {/* Completed checkmark indicator */}
      {status === 'completed' && (
        <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}

      {/* Main content area */}
      <div className="p-5 pb-4">
        {/* Language badge - smaller and subtler */}
        <div className="mb-3">
          <span className={`
            inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider
            ${lesson.language === 'catalan'
              ? 'bg-catalan/10 text-catalan dark:bg-catalan/20'
              : 'bg-spanish/10 text-spanish dark:bg-spanish/20'}
          `}>
            {lesson.language === 'catalan' ? 'CA' : 'ES'}
          </span>
        </div>

        {/* Title - strong hierarchy */}
        <h3 className="font-bold text-lg mb-1.5 leading-tight text-slate-900 dark:text-slate-100 group-hover:text-catalan dark:group-hover:text-catalan transition-colors">
          {lesson.title}
        </h3>

        {/* Subtitle - minimal and light */}
        <p className="text-xs text-slate-400 dark:text-slate-500 mb-4 line-clamp-2 leading-relaxed">
          {lesson.subtitle}
        </p>

        {/* Best score - only if exists, subtle and right-aligned */}
        {bestScore > 0 && (
          <div className="flex justify-end">
            <span className="text-xs text-slate-400 dark:text-slate-500">
              최고 점수 <span className="font-semibold text-slate-600 dark:text-slate-400">{bestScore}</span>
            </span>
          </div>
        )}
      </div>

      {/* Hover-reveal action bar */}
      <div className="
        absolute bottom-0 left-0 right-0
        translate-y-full group-hover:translate-y-0
        transition-transform duration-300 ease-out
        bg-gradient-to-t from-slate-50 via-slate-50 to-transparent
        dark:from-slate-900 dark:via-slate-900 dark:to-transparent
        pt-8 pb-4 px-5
      ">
        <div className="flex items-center gap-2">
          {/* Primary action - outline style */}
          <div
            className="flex-1 text-center border-2 border-catalan text-catalan hover:bg-catalan hover:text-white rounded-lg px-3 py-2 text-sm font-semibold transition-all cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          >
            레슨 보기
          </div>

          {/* Secondary action - filled blue */}
          {lesson.exercisePath && (
            <Link
              to={`/quiz/${lesson.id}`}
              className="flex-1 text-center bg-catalan hover:bg-catalan-dark text-white rounded-lg px-3 py-2 text-sm font-semibold transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              퀴즈 시작
            </Link>
          )}
        </div>
      </div>

      {/* Spacer to prevent content jump on hover */}
      <div className="h-0 group-hover:h-16 transition-all duration-300" />
    </Link>
  )
}
