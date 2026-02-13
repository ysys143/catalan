export interface Category {
  id: string
  title: string
  icon: string
  lessons: RawLessonMeta[]
}

export interface RawLessonMeta {
  id: string
  title: string
  subtitle: string
  language: 'catalan' | 'spanish'
  contentPath: string
  exercisePath: string
  order: number
}

export interface LessonMeta extends RawLessonMeta {
  category: string
  categoryTitle: string
  categoryIcon: string
}
