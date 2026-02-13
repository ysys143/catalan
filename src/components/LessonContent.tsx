interface LessonContentProps {
  html: string
}

export default function LessonContent({ html }: LessonContentProps) {
  return (
    <article
      className="lesson-content bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-6 md:p-10 mb-8"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
