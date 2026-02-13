/**
 * Progress types matching the existing localStorage schema from js/progress.js.
 * Key: "catalan-progress", version: 1
 */

/** Per-exercise result record stored inside a lesson. */
export interface ExerciseRecord {
  correct: boolean
  points: number
  attempts: number
  lastAttempt: string   // ISO-8601
}

/** Per-lesson progress record. */
export interface LessonRecord {
  status: 'not_started' | 'in_progress' | 'completed'
  score: number
  totalPoints: number
  bestScore: number
  attempts: number
  exerciseResults: Record<string, ExerciseRecord>
}

/** Root progress data persisted in localStorage. */
export interface ProgressData {
  version: number
  totalPoints: number
  lessonsCompleted: number
  lessons: Record<string, LessonRecord>
  createdAt: string     // ISO-8601
  updatedAt: string     // ISO-8601
}

/** Computed overview returned by getOverview(). */
export interface ProgressOverview {
  totalPoints: number
  lessonsCompleted: number
  totalLessons: number
  percentage: number
}

/** An item in the review queue (incorrectly answered exercises). */
export interface ReviewItem {
  lessonId: string
  exerciseId: string
  attempts: number
  lastAttempt: string
}

/** Actions that can modify the progress state via the reducer. */
export type ProgressAction =
  | { type: 'LOAD'; data: ProgressData }
  | { type: 'RECORD_EXERCISE'; lessonId: string; exerciseId: string; correct: boolean; points: number }
  | { type: 'COMPLETE_LESSON'; lessonId: string; score: number; totalPoints: number }
  | { type: 'RESET_LESSON'; lessonId: string }
