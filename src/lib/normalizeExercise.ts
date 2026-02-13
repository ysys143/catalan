/**
 * Normalizes raw exercise data from JSON files into a canonical form.
 *
 * Handles two exercise file formats:
 *  - Grammar exercises: use "question" for prompt, "context" for fill-blank sentence
 *  - Travel exercises: use "prompt" for prompt, "context" for fill-blank context
 *
 * Also normalizes type string variants (snake_case, camelCase) to canonical
 * kebab-case form.
 */

import type { ExerciseType, NormalizedExercise, RawExercise } from '../types/exercise'

const DEFAULT_POINTS = 10

/** Map all type string variants to canonical ExerciseType values. */
function normalizeType(raw: string): ExerciseType {
  switch (raw) {
    case 'multiple-choice':
    case 'multiple_choice':
    case 'multipleChoice':
      return 'multiple-choice'
    case 'fill-blank':
    case 'fill_blank':
    case 'fillBlank':
      return 'fill-blank'
    case 'translation':
    default:
      return 'translation'
  }
}

/**
 * Normalize a single raw exercise into the canonical NormalizedExercise shape.
 *
 * 1. Maps `question` -> `prompt` if `prompt` is missing
 * 2. Maps `context` -> `sentence` if type is fill-blank and `sentence` is missing
 * 3. Normalizes type strings to canonical form
 * 4. Keeps all other fields as-is
 */
export function normalizeExercise(raw: RawExercise): NormalizedExercise {
  const type = normalizeType(raw.type)

  // Map question -> prompt if prompt is missing
  const prompt = raw.prompt ?? raw.question ?? ''

  // Map context -> sentence for fill-blank exercises
  let sentence: string | undefined = raw.sentence
  if (type === 'fill-blank' && !sentence && raw.context) {
    sentence = raw.context
  }

  return {
    id: raw.id,
    type,
    prompt,
    sentence,
    context: raw.context,
    answer: raw.answer,
    alternatives: raw.alternatives ?? [],
    options: raw.options,
    hint: raw.hint,
    explanation: raw.explanation,
    direction: raw.direction,
    points: raw.points ?? DEFAULT_POINTS,
  }
}
