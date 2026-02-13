/**
 * Lesson catalog derived from data/meta.json.
 * Flattens the category structure into a flat LessonMeta array
 * enriched with category info.
 */

import type { Category, LessonMeta } from '../types/lesson'
import meta from '../../data/meta.json'

/** The raw category list from meta.json. */
export const categories: Category[] = meta.categories as Category[]

/** Flat list of all lessons with category metadata attached. */
export const lessons: LessonMeta[] = categories.flatMap((cat) =>
  cat.lessons.map((lesson) => ({
    ...lesson,
    category: cat.id,
    categoryTitle: cat.title,
    categoryIcon: cat.icon,
  })),
)

/** Look up a single lesson by its id. */
export function getLessonMeta(lessonId: string): LessonMeta | undefined {
  return lessons.find((l) => l.id === lessonId)
}

/** Get all lessons for a given category id. */
export function getLessonsByCategory(categoryId: string): LessonMeta[] {
  return lessons.filter((l) => l.category === categoryId)
}
