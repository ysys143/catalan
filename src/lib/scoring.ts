/**
 * Scoring / answer-checking logic ported from js/quizEngine.js lines 386-557.
 *
 * checkAnswer: takes an exercise, user answer, and hint-used flag, returns a
 * CheckResult with correct/partial/points/maxPoints/message (Korean) / correctAnswer.
 *
 * Translation scoring uses a 5-tier cascade:
 *   1. Exact match with primary answer          -> 100%
 *   2. Exact match with any alternative          -> 100%
 *   3. Accent-insensitive match                  -> 80%
 *   4. Levenshtein distance <= 2 (answer len >4) -> 70%
 *   5. Otherwise                                 -> 0%
 *
 * Hint penalty: -2 points, floor 0.
 * Empty answer: 0 points.
 */

import type { CheckResult, NormalizedExercise } from '../types/exercise'
import {
  accentInsensitiveCompare,
  levenshtein,
  normalizeAnswer,
  stripAccents,
} from './textUtils'

const DEFAULT_POINTS = 10

export function checkAnswer(
  exercise: NormalizedExercise,
  userAnswer: string | undefined | null,
  hintUsed: boolean,
): CheckResult {
  const maxPoints = exercise.points || DEFAULT_POINTS
  const correctAnswerDisplay =
    typeof exercise.answer === 'number' && exercise.options
      ? exercise.options[exercise.answer]
      : String(exercise.answer)

  // --- Empty answer ---
  if (!userAnswer || (typeof userAnswer === 'string' && userAnswer.trim() === '')) {
    return {
      correct: false,
      partial: false,
      points: 0,
      maxPoints,
      message: '\uB2F5\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694.',
      correctAnswer: correctAnswerDisplay,
    }
  }

  let result: CheckResult

  switch (exercise.type) {
    case 'multiple-choice':
      result = checkMultipleChoice(exercise, userAnswer, maxPoints)
      break
    case 'fill-blank':
      result = checkFillBlank(exercise, userAnswer, maxPoints)
      break
    case 'translation':
    default:
      result = checkTranslation(exercise, userAnswer, maxPoints)
      break
  }

  // Apply hint penalty
  if (hintUsed) {
    result = { ...result, points: Math.max(0, result.points - 2), hintPenalty: true }
  }

  return result
}

/* ------------------------------------------------------------------
 *  Multiple Choice
 * ------------------------------------------------------------------ */
function checkMultipleChoice(
  exercise: NormalizedExercise,
  userAnswer: string,
  maxPoints: number,
): CheckResult {
  let correctAnswer: string | number = exercise.answer
  if (typeof correctAnswer === 'number' && exercise.options) {
    correctAnswer = exercise.options[correctAnswer]
  }
  const correctStr = String(correctAnswer)
  const isCorrect = normalizeAnswer(userAnswer) === normalizeAnswer(correctStr)

  return {
    correct: isCorrect,
    partial: false,
    points: isCorrect ? maxPoints : 0,
    maxPoints,
    message: isCorrect ? '\uC815\uD655\uD569\uB2C8\uB2E4!' : '\uC544\uC26C\uC2B5\uB2C8\uB2E4.',
    correctAnswer: correctStr,
  }
}

/* ------------------------------------------------------------------
 *  Fill in the Blank
 * ------------------------------------------------------------------ */
function checkFillBlank(
  exercise: NormalizedExercise,
  userAnswer: string,
  maxPoints: number,
): CheckResult {
  const normUser = normalizeAnswer(userAnswer)
  const correctStr = String(exercise.answer)
  let isCorrect = normUser === normalizeAnswer(correctStr)

  if (!isCorrect && exercise.alternatives) {
    for (const alt of exercise.alternatives) {
      if (normUser === normalizeAnswer(alt)) {
        isCorrect = true
        break
      }
    }
  }

  return {
    correct: isCorrect,
    partial: false,
    points: isCorrect ? maxPoints : 0,
    maxPoints,
    message: isCorrect ? '\uC815\uD655\uD569\uB2C8\uB2E4!' : '\uC544\uC26C\uC2B5\uB2C8\uB2E4.',
    correctAnswer: correctStr,
  }
}

/* ------------------------------------------------------------------
 *  Translation (most complex - 5-tier cascade)
 *  Ported from js/quizEngine.js _checkTranslation (lines 452-557)
 * ------------------------------------------------------------------ */
function checkTranslation(
  exercise: NormalizedExercise,
  userAnswer: string,
  maxPoints: number,
): CheckResult {
  const normUser = normalizeAnswer(userAnswer)
  const correctStr = String(exercise.answer)
  const normAnswer = normalizeAnswer(correctStr)
  const alternatives = exercise.alternatives || []

  // 1. Exact match with primary answer
  if (normUser === normAnswer) {
    return {
      correct: true,
      partial: false,
      points: maxPoints,
      maxPoints,
      message: '\uC815\uD655\uD569\uB2C8\uB2E4!',
      correctAnswer: correctStr,
    }
  }

  // 2. Exact match with any alternative
  for (const alt of alternatives) {
    if (normUser === normalizeAnswer(alt)) {
      return {
        correct: true,
        partial: false,
        points: maxPoints,
        maxPoints,
        message: '\uC815\uD655\uD569\uB2C8\uB2E4!',
        correctAnswer: correctStr,
      }
    }
  }

  // 3. Accent-insensitive match (80% credit)
  if (accentInsensitiveCompare(userAnswer, correctStr)) {
    return {
      correct: true,
      partial: true,
      points: Math.round(maxPoints * 0.8),
      maxPoints,
      message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uC545\uC13C\uD2B8\uC5D0 \uC8FC\uC758\uD558\uC138\uC694.',
      correctAnswer: correctStr,
      accentNote: true,
    }
  }
  for (const alt of alternatives) {
    if (accentInsensitiveCompare(userAnswer, alt)) {
      return {
        correct: true,
        partial: true,
        points: Math.round(maxPoints * 0.8),
        maxPoints,
        message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uC545\uC13C\uD2B8\uC5D0 \uC8FC\uC758\uD558\uC138\uC694.',
        correctAnswer: correctStr,
        accentNote: true,
      }
    }
  }

  // 4. Close match via Levenshtein (70% credit)
  const allAnswers = [correctStr, ...alternatives]
  for (const ans of allAnswers) {
    const normTarget = normalizeAnswer(ans)
    if (normTarget.length > 4) {
      const dist = levenshtein(normUser, normTarget)
      if (dist > 0 && dist <= 2) {
        return {
          correct: false,
          partial: true,
          points: Math.round(maxPoints * 0.7),
          maxPoints,
          message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uCCA0\uC790\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.',
          correctAnswer: correctStr,
        }
      }
    }
  }

  // Also check accent-stripped Levenshtein
  for (const ans of allAnswers) {
    const normTargetStripped = stripAccents(normalizeAnswer(ans))
    const normUserStripped = stripAccents(normUser)
    if (normTargetStripped.length > 4) {
      const distStripped = levenshtein(normUserStripped, normTargetStripped)
      if (distStripped > 0 && distStripped <= 2) {
        return {
          correct: false,
          partial: true,
          points: Math.round(maxPoints * 0.7),
          maxPoints,
          message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uCCA0\uC790\uC640 \uC545\uC13C\uD2B8\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.',
          correctAnswer: correctStr,
        }
      }
    }
  }

  // 5. Incorrect
  return {
    correct: false,
    partial: false,
    points: 0,
    maxPoints,
    message: '\uC544\uC26C\uC2B5\uB2C8\uB2E4.',
    correctAnswer: correctStr,
  }
}
