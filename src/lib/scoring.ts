/**
 * scoring.ts  -  Answer checking logic for the Barcelona Language App.
 *
 * This is a minimal TypeScript stub that replicates the core checkAnswer logic
 * from js/quizEngine.js. A full implementation with Levenshtein / accent-
 * insensitive comparison can be added later; this version covers exact matching
 * and multiple-choice so the rest of the React layer can compile and run.
 */

import type { NormalizedExercise, CheckResult } from '../types/exercise'

const DEFAULT_POINTS = 10

/** Normalize an answer string for comparison. */
function normalizeAnswer(s: string | number): string {
  return String(s).trim().toLowerCase()
}

/**
 * Check a user's answer against an exercise and return a scored result.
 */
export function checkAnswer(
  exercise: NormalizedExercise,
  userAnswer: string,
): CheckResult {
  const maxPoints = exercise.points ?? DEFAULT_POINTS
  const answer = exercise.answer

  // Empty answer
  if (!userAnswer || userAnswer.trim() === '') {
    return {
      correct: false,
      partial: false,
      points: 0,
      maxPoints,
      message: '답을 입력해 주세요.',
      correctAnswer: String(answer),
    }
  }

  const normUser = normalizeAnswer(userAnswer)

  // --- Multiple Choice ---
  // The canonical type is 'multiple-choice'; raw data may arrive with variant
  // spellings but the normalizer should map them before they reach here.
  if (exercise.type === 'multiple-choice') {
    let correctAnswer: string | number = answer
    if (typeof correctAnswer === 'number' && exercise.options) {
      correctAnswer = exercise.options[correctAnswer]
    }
    const isCorrect = normUser === normalizeAnswer(correctAnswer)
    return {
      correct: isCorrect,
      partial: false,
      points: isCorrect ? maxPoints : 0,
      maxPoints,
      message: isCorrect ? '정확합니다!' : '아쉽습니다.',
      correctAnswer: String(correctAnswer),
    }
  }

  // --- Fill-blank / Translation: exact match ---
  const normAnswer = normalizeAnswer(answer)
  if (normUser === normAnswer) {
    return {
      correct: true,
      partial: false,
      points: maxPoints,
      maxPoints,
      message: '정확합니다!',
      correctAnswer: String(answer),
    }
  }

  // Check alternatives
  const alternatives = exercise.alternatives ?? []
  for (const alt of alternatives) {
    if (normUser === normalizeAnswer(alt)) {
      return {
        correct: true,
        partial: false,
        points: maxPoints,
        maxPoints,
        message: '정확합니다!',
        correctAnswer: String(answer),
      }
    }
  }

  // Incorrect
  return {
    correct: false,
    partial: false,
    points: 0,
    maxPoints,
    message: '아쉽습니다.',
    correctAnswer: String(answer),
  }
}
