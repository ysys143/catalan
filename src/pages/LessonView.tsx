import { useParams } from 'react-router-dom'
import { getLessonMeta } from '../data/catalog'
import { getLessonContent } from '../data/lessons'
import { parseMarkdown } from '../lib/markdown'
import LessonNav from '../components/LessonNav'
import LessonContent from '../components/LessonContent'

export default function LessonView() {
  const { lessonId } = useParams<{ lessonId: string }>()
  const lesson = lessonId ? getLessonMeta(lessonId) : undefined

  if (!lesson) {
    return (
      <div className="text-center py-20 text-slate-400 animate-fade-in">
        레슨을 찾을 수 없습니다.
      </div>
    )
  }

  const raw = getLessonContent(lesson.contentPath)
  const html = parseMarkdown(raw)

  return (
    <div className="animate-fade-in">
      <LessonNav
        lessonId={lesson.id}
        title={lesson.title}
        language={lesson.language}
        showQuizButton={!!lesson.exercisePath}
      />

      {/* Lesson header */}
      <header className="mb-8">
        <h2 className="text-2xl font-bold leading-tight tracking-tight mb-1">
          {lesson.title}
        </h2>
        <p className="text-base text-slate-500 dark:text-slate-400">
          {lesson.subtitle}
        </p>
      </header>

      {/* Rendered markdown content */}
      <LessonContent html={html} language={lesson.language} />

      {/* Bottom quiz action */}
      {lesson.exercisePath && (
        <div className="text-center mb-8">
          <a
            href={`#/quiz/${lesson.id}`}
            className="inline-flex items-center gap-2 bg-catalan hover:bg-catalan-dark text-white rounded-lg px-6 py-3 text-base font-semibold transition-colors"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path d="M6 4l10 6-10 6V4z" fill="currentColor" />
            </svg>
            퀴즈 시작
          </a>
        </div>
      )}
    </div>
  )
}
