/**
 * ProgressContext.tsx  -  React Context + useReducer replicating ProgressManager
 * from js/progress.js.
 *
 * Storage key: "catalan-progress" (backward-compatible with the vanilla JS app).
 */

import {
  createContext,
  useReducer,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react'

import type {
  ProgressData,
  ProgressAction,
  LessonRecord,
  ProgressOverview,
  ReviewItem,
} from '../types/progress'

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'catalan-progress'

// ---------------------------------------------------------------------------
//  Helpers
// ---------------------------------------------------------------------------

function freshData(): ProgressData {
  const now = new Date().toISOString()
  return {
    version: 1,
    totalPoints: 0,
    lessonsCompleted: 0,
    lessons: {},
    createdAt: now,
    updatedAt: now,
  }
}

function testStorage(): boolean {
  try {
    const t = '__storage_test__'
    localStorage.setItem(t, t)
    localStorage.removeItem(t)
    return true
  } catch {
    return false
  }
}

/** Recompute aggregate totals from lesson records. */
function recomputeTotals(data: ProgressData): void {
  let completed = 0
  let pts = 0
  for (const id of Object.keys(data.lessons)) {
    const lp = data.lessons[id]
    if (lp.status === 'completed') completed++
    pts += lp.bestScore ?? 0
  }
  data.lessonsCompleted = completed
  data.totalPoints = pts
}

/** Ensure a lesson record exists; create a blank one if not. */
function ensureLesson(lessons: Record<string, LessonRecord>, lessonId: string): LessonRecord {
  if (!lessons[lessonId]) {
    lessons[lessonId] = {
      status: 'in_progress',
      score: 0,
      totalPoints: 0,
      bestScore: 0,
      attempts: 0,
      exerciseResults: {},
    }
  }
  return lessons[lessonId]
}

// ---------------------------------------------------------------------------
//  Reducer
// ---------------------------------------------------------------------------

function progressReducer(state: ProgressData, action: ProgressAction): ProgressData {
  switch (action.type) {
    case 'LOAD': {
      const loaded = { ...action.data }
      if (!loaded.lessons) loaded.lessons = {}
      if (typeof loaded.totalPoints !== 'number') loaded.totalPoints = 0
      if (typeof loaded.lessonsCompleted !== 'number') loaded.lessonsCompleted = 0
      return loaded
    }

    case 'RECORD_EXERCISE': {
      const next: ProgressData = {
        ...state,
        lessons: { ...state.lessons },
      }
      // Deep-clone the target lesson
      const lp = { ...ensureLesson(next.lessons, action.lessonId) }
      lp.exerciseResults = { ...lp.exerciseResults }
      next.lessons[action.lessonId] = lp

      const prev = lp.exerciseResults[action.exerciseId]
      lp.exerciseResults[action.exerciseId] = {
        correct: action.correct,
        points: action.points,
        attempts: (prev ? prev.attempts : 0) + 1,
        lastAttempt: new Date().toISOString(),
      }

      if (lp.status === 'not_started') {
        lp.status = 'in_progress'
      }

      return next
    }

    case 'COMPLETE_LESSON': {
      const next: ProgressData = {
        ...state,
        lessons: { ...state.lessons },
      }
      const lp = { ...ensureLesson(next.lessons, action.lessonId) }
      lp.exerciseResults = { ...lp.exerciseResults }
      next.lessons[action.lessonId] = lp

      lp.status = 'completed'
      lp.score = action.score
      lp.totalPoints = action.totalPoints
      lp.attempts = (lp.attempts ?? 0) + 1

      if (action.score > (lp.bestScore ?? 0)) {
        lp.bestScore = action.score
      }

      recomputeTotals(next)
      return next
    }

    case 'RESET_LESSON': {
      const next: ProgressData = {
        ...state,
        lessons: { ...state.lessons },
      }
      delete next.lessons[action.lessonId]
      recomputeTotals(next)
      return next
    }

    default:
      return state
  }
}

// ---------------------------------------------------------------------------
//  Context shape
// ---------------------------------------------------------------------------

export interface ProgressContextValue {
  state: ProgressData
  dispatch: React.Dispatch<ProgressAction>
  getOverview: (catalogTotal: number) => ProgressOverview
  getLessonProgress: (lessonId: string) => LessonRecord
  resetLesson: (lessonId: string) => void
  getReviewQueue: () => ReviewItem[]
}

export const ProgressContext = createContext<ProgressContextValue | null>(null)

// ---------------------------------------------------------------------------
//  Provider
// ---------------------------------------------------------------------------

export function ProgressProvider({ children }: { children: ReactNode }) {
  const storageAvailable = testStorage()

  // Initialise state: try loading from localStorage synchronously
  const [state, dispatch] = useReducer(progressReducer, undefined, () => {
    if (!storageAvailable) return freshData()
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: ProgressData = JSON.parse(raw)
        if (!parsed.lessons) parsed.lessons = {}
        if (typeof parsed.totalPoints !== 'number') parsed.totalPoints = 0
        if (typeof parsed.lessonsCompleted !== 'number') parsed.lessonsCompleted = 0
        return parsed
      }
    } catch (e) {
      console.warn('[ProgressProvider] localStorage parse error, resetting.', e)
    }
    return freshData()
  })

  // Persist to localStorage on every state change
  useEffect(() => {
    if (!storageAvailable) return
    try {
      const toSave: ProgressData = { ...state, updatedAt: new Date().toISOString() }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
    } catch (e) {
      console.warn('[ProgressProvider] localStorage write error.', e)
    }
  }, [state, storageAvailable])

  // --- Derived helpers ---

  const getOverview = useCallback(
    (catalogTotal: number): ProgressOverview => {
      const lessonIds = Object.keys(state.lessons)
      const totalLessons = catalogTotal || lessonIds.length
      let completed = 0
      let totalPoints = 0

      for (const id of lessonIds) {
        const lp = state.lessons[id]
        if (lp.status === 'completed') completed++
        totalPoints += lp.bestScore ?? 0
      }

      return {
        totalPoints,
        lessonsCompleted: completed,
        totalLessons,
        percentage: totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0,
      }
    },
    [state],
  )

  const getLessonProgress = useCallback(
    (lessonId: string): LessonRecord => {
      const lp = state.lessons[lessonId]
      if (!lp) {
        return {
          status: 'not_started',
          score: 0,
          totalPoints: 0,
          bestScore: 0,
          attempts: 0,
          exerciseResults: {},
        }
      }
      return {
        status: lp.status ?? 'not_started',
        score: lp.score ?? 0,
        totalPoints: lp.totalPoints ?? 0,
        bestScore: lp.bestScore ?? 0,
        attempts: lp.attempts ?? 0,
        exerciseResults: lp.exerciseResults ?? {},
      }
    },
    [state],
  )

  const resetLesson = useCallback(
    (lessonId: string) => {
      dispatch({ type: 'RESET_LESSON', lessonId })
    },
    [dispatch],
  )

  const getReviewQueue = useCallback((): ReviewItem[] => {
    const queue: ReviewItem[] = []

    for (const lessonId of Object.keys(state.lessons)) {
      const results = state.lessons[lessonId].exerciseResults ?? {}
      for (const exerciseId of Object.keys(results)) {
        const er = results[exerciseId]
        if (!er.correct) {
          queue.push({
            lessonId,
            exerciseId,
            attempts: er.attempts,
            lastAttempt: er.lastAttempt,
          })
        }
      }
    }

    // Sort: fewest attempts first, then oldest first
    queue.sort((a, b) => {
      if (a.attempts !== b.attempts) return a.attempts - b.attempts
      return (a.lastAttempt ?? '').localeCompare(b.lastAttempt ?? '')
    })

    return queue
  }, [state])

  const value: ProgressContextValue = {
    state,
    dispatch,
    getOverview,
    getLessonProgress,
    resetLesson,
    getReviewQueue,
  }

  return (
    <ProgressContext.Provider value={value}>
      {children}
    </ProgressContext.Provider>
  )
}
