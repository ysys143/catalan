import { Link } from 'react-router-dom'
import type { LessonMeta } from '../types/lesson'
import type { LessonRecord } from '../types/progress'
import Badge from './Badge'

interface LessonCardProps {
  lesson: LessonMeta
  progress: LessonRecord | null
}

function StatusBadge({ status }: { status: LessonRecord['status'] }) {
  const config = {
    not_started: { label: '시작 전', className: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
    in_progress: { label: '진행 중', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
    completed: { label: '완료', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  }
  const { label, className } = config[status]
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${className}`}>
      {label}
    </span>
  )
}

export default function LessonCard({ lesson, progress }: LessonCardProps) {
  const status = progress?.status ?? 'not_started'
  const bestScore = progress?.bestScore ?? 0

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-5 flex flex-col">
      {/* Header: language badge + status */}
      <div className="flex items-center justify-between mb-2">
        <Badge language={lesson.language} />
        <StatusBadge status={status} />
      </div>

      {/* Title & subtitle */}
      <h3 className="font-semibold text-base mb-1 leading-snug">{lesson.title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
        {lesson.subtitle}
      </p>

      {/* Best score */}
      <div className="flex items-center justify-between text-xs mb-4 mt-auto">
        <span className="text-slate-400 dark:text-slate-500">최고 점수</span>
        <span className="font-semibold text-slate-500 dark:text-slate-400">
          {bestScore > 0 ? bestScore : '-'}
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Link
          to={`/lesson/${lesson.id}`}
          className="flex-1 text-center bg-catalan hover:bg-catalan-dark text-white rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
        >
          레슨 보기
        </Link>
        {lesson.exercisePath && (
          <Link
            to={`/quiz/${lesson.id}`}
            className="flex-1 text-center bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
          >
            퀴즈 시작
          </Link>
        )}
      </div>
    </div>
  )
}
