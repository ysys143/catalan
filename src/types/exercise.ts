/** Canonical exercise types used throughout the app. */
export type ExerciseType = 'translation' | 'multiple-choice' | 'fill-blank'

/**
 * Raw exercise shape as found in the JSON files.
 * Grammar files use "question" + "context"; travel files use "prompt" + "context".
 * Types may appear in snake_case or camelCase variants.
 */
export interface RawExercise {
  id: string
  type: string
  question?: string
  prompt?: string
  context?: string
  sentence?: string
  answer: string | number
  alternatives?: string[]
  options?: string[]
  hint?: string
  explanation?: string
  direction?: string
  points?: number
}

/**
 * Normalized exercise with canonical field names.
 * - `prompt` is always populated (mapped from `question` if needed)
 * - `sentence` is populated for fill-blank (mapped from `context` if needed)
 * - `type` is one of the canonical ExerciseType values
 */
export interface NormalizedExercise {
  id: string
  type: ExerciseType
  prompt: string
  sentence?: string
  context?: string
  answer: string | number
  alternatives: string[]
  options?: string[]
  hint?: string
  explanation?: string
  direction?: string
  points: number
}

/** Result of checking a user's answer against an exercise. */
export interface CheckResult {
  correct: boolean
  partial: boolean
  points: number
  maxPoints: number
  message: string
  correctAnswer: string
  accentNote?: boolean
  hintPenalty?: boolean
}

/** A recorded answer for one exercise in a quiz session. */
export interface ExerciseResult {
  exercise: NormalizedExercise
  userAnswer: string
  result: CheckResult
}
