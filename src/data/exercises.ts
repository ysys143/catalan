/**
 * Exercise data loader.
 * Uses Vite's import.meta.glob to eagerly import all exercise JSON files.
 * Applies normalizeExercise to each exercise in the returned array.
 */

import type { NormalizedExercise, RawExercise } from '../types/exercise'
import { normalizeExercise } from '../lib/normalizeExercise'

interface ExerciseFile {
  exercises: RawExercise[]
  [key: string]: unknown
}

const modules = import.meta.glob<ExerciseFile>(
  '../../exercises/**/*.json',
  { eager: true, import: 'default' },
)

/**
 * Get normalized exercises for a lesson by its exercisePath.
 * The exercisePath is relative to the project root, e.g.
 * "exercises/grammar/01-basics-catalan.json"
 *
 * Returns an empty array if the file is not found.
 */
export function getExercises(exercisePath: string): NormalizedExercise[] {
  // import.meta.glob keys are relative to this file's directory,
  // e.g. "../../exercises/grammar/01-basics-catalan.json"
  const key = `../../${exercisePath}`
  const data = modules[key]

  if (!data || !Array.isArray(data.exercises)) {
    return []
  }

  return data.exercises.map(normalizeExercise)
}
