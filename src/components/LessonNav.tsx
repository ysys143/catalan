import { Link } from 'react-router-dom'
import Badge from './Badge'

interface LessonNavProps {
  lessonId: string
  title: string
  language: 'catalan' | 'spanish'
  showQuizButton?: boolean
}

export default function LessonNav({ lessonId, title, language, showQuizButton = false }: LessonNavProps) {
  return (
    <nav className="mb-6 flex items-center justify-between flex-wrap gap-3">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M12.5 15l-5-5 5-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          대시보드
        </Link>
        <Badge language={language} />
        <span className="font-semibold text-sm hidden sm:inline">{title}</span>
      </div>

      {showQuizButton && (
        <Link
          to={`/quiz/${lessonId}`}
          className="bg-catalan hover:bg-catalan-dark text-white rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
        >
          퀴즈 시작
        </Link>
      )}
    </nav>
  )
}
