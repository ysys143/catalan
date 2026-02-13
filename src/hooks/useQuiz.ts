/**
 * useQuiz.ts  -  Custom hook managing quiz state.
 *
 * Replaces the stateful parts of js/quizEngine.js for the React app.
 * Rendering is handled by React components; this hook owns the data flow.
 */

import { useReducer, useCallback, useMemo } from 'react'
import type { NormalizedExercise, CheckResult, ExerciseResult } from '../types/exercise'
import { checkAnswer } from '../lib/scoring'

// ---------------------------------------------------------------------------
//  State
// ---------------------------------------------------------------------------

const DEFAULT_POINTS = 10

export interface QuizState {
  exercises: NormalizedExercise[]
  currentIndex: number
  results: ExerciseResult[]
  totalScore: number
  maxScore: number
  hintUsed: boolean
  phase: 'answering' | 'feedback' | 'summary'
  lastResult: CheckResult | null
}

// ---------------------------------------------------------------------------
//  Actions
// ---------------------------------------------------------------------------

type QuizAction =
  | { type: 'SUBMIT_ANSWER'; userAnswer: string }
  | { type: 'USE_HINT' }
  | { type: 'NEXT' }
  | { type: 'RETRY_ALL'; exercises: NormalizedExercise[] }
  | { type: 'RETRY_WRONG' }

// ---------------------------------------------------------------------------
//  Helpers
// ---------------------------------------------------------------------------

function buildInitialState(exercises: NormalizedExercise[]): QuizState {
  let maxScore = 0
  for (const ex of exercises) {
    maxScore += ex.points ?? DEFAULT_POINTS
  }
  return {
    exercises,
    currentIndex: 0,
    results: [],
    totalScore: 0,
    maxScore,
    hintUsed: false,
    phase: 'answering',
    lastResult: null,
  }
}

// ---------------------------------------------------------------------------
//  Reducer
// ---------------------------------------------------------------------------

function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'SUBMIT_ANSWER': {
      const exercise = state.exercises[state.currentIndex]
      if (!exercise) return state

      const result = checkAnswer(exercise, action.userAnswer)

      // Apply hint penalty
      if (state.hintUsed) {
        result.points = Math.max(0, result.points - 2)
        result.hintPenalty = true
      }

      const newResult: ExerciseResult = {
        exercise,
        userAnswer: action.userAnswer,
        result,
      }

      return {
        ...state,
        results: [...state.results, newResult],
        totalScore: state.totalScore + result.points,
        lastResult: result,
        phase: 'feedback',
      }
    }

    case 'USE_HINT': {
      return { ...state, hintUsed: true }
    }

    case 'NEXT': {
      const nextIndex = state.currentIndex + 1
      if (nextIndex >= state.exercises.length) {
        return { ...state, phase: 'summary' }
      }
      return {
        ...state,
        currentIndex: nextIndex,
        hintUsed: false,
        lastResult: null,
        phase: 'answering',
      }
    }

    case 'RETRY_ALL': {
      return buildInitialState(action.exercises)
    }

    case 'RETRY_WRONG': {
      const wrongExercises = state.results
        .filter((r) => !r.result.correct)
        .map((r) => r.exercise)

      if (wrongExercises.length === 0) return state
      return buildInitialState(wrongExercises)
    }

    default:
      return state
  }
}

// ---------------------------------------------------------------------------
//  Hook
// ---------------------------------------------------------------------------

export function useQuiz(exercises: NormalizedExercise[]) {
  const [state, dispatch] = useReducer(
    quizReducer,
    exercises,
    buildInitialState,
  )

  const submitAnswer = useCallback(
    (userAnswer: string) => dispatch({ type: 'SUBMIT_ANSWER', userAnswer }),
    [],
  )

  const useHint = useCallback(
    () => dispatch({ type: 'USE_HINT' }),
    [],
  )

  const nextExercise = useCallback(
    () => dispatch({ type: 'NEXT' }),
    [],
  )

  const retryAll = useCallback(
    () => dispatch({ type: 'RETRY_ALL', exercises }),
    [exercises],
  )

  const retryWrong = useCallback(
    () => dispatch({ type: 'RETRY_WRONG' }),
    [],
  )

  const currentExercise: NormalizedExercise | null = useMemo(
    () => state.exercises[state.currentIndex] ?? null,
    [state.exercises, state.currentIndex],
  )

  return {
    state,
    submitAnswer,
    useHint,
    nextExercise,
    retryAll,
    retryWrong,
    currentExercise,
  }
}
