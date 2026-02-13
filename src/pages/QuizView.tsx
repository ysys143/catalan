import { useParams, useNavigate } from 'react-router-dom'
import { useMemo, useEffect, useRef } from 'react'
import { getLessonMeta } from '../data/catalog'
import { getExercises } from '../data/exercises'
import { useQuiz } from '../hooks/useQuiz'
import { useProgress } from '../hooks/useProgress'
import QuizProgress from '../components/QuizProgress'
import TranslationExercise from '../components/TranslationExercise'
import MultipleChoiceExercise from '../components/MultipleChoiceExercise'
import FillBlankExercise from '../components/FillBlankExercise'
import FeedbackCard from '../components/FeedbackCard'
import QuizSummary from '../components/QuizSummary'

export default function QuizView() {
  const { lessonId } = useParams<{ lessonId: string }>()
  const navigate = useNavigate()
  const { dispatch } = useProgress()
  const completionRecorded = useRef(false)

  const lessonMeta = lessonId ? getLessonMeta(lessonId) : undefined
  const language = lessonMeta?.language ?? 'catalan'

  const exercises = useMemo(() => {
    if (!lessonMeta) return []
    return getExercises(lessonMeta.exercisePath)
  }, [lessonMeta])

  const {
    state,
    submitAnswer,
    useHint,
    nextExercise,
    retryAll,
    retryWrong,
    currentExercise,
  } = useQuiz(exercises)

  // Record results when quiz reaches summary phase
  useEffect(() => {
    if (state.phase !== 'summary' || completionRecorded.current) return
    if (!lessonId) return

    completionRecorded.current = true

    // Record each exercise result
    for (const r of state.results) {
      dispatch({
        type: 'RECORD_EXERCISE',
        lessonId,
        exerciseId: r.exercise.id,
        correct: r.result.correct,
        points: r.result.points,
      })
    }

    // Complete the lesson
    dispatch({
      type: 'COMPLETE_LESSON',
      lessonId,
      score: state.totalScore,
      totalPoints: state.maxScore,
    })
  }, [state.phase, state.results, state.totalScore, state.maxScore, lessonId, dispatch])

  // Reset completion flag when retrying
  useEffect(() => {
    if (state.phase === 'answering' && state.currentIndex === 0) {
      completionRecorded.current = false
    }
  }, [state.phase, state.currentIndex])

  // Quit with confirmation
  const handleQuit = () => {
    if (window.confirm('퀴즈를 중단하시겠습니까?')) {
      navigate('/')
    }
  }

  // --- Guard: no lesson or no exercises ---
  if (!lessonMeta) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500 dark:text-slate-400 text-lg mb-4">
          레슨을 찾을 수 없습니다.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-6 py-2.5 bg-catalan text-white font-semibold rounded-lg hover:bg-catalan-dark transition"
        >
          대시보드로 돌아가기
        </button>
      </div>
    )
  }

  if (exercises.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500 dark:text-slate-400 text-lg mb-4">
          연습문제가 없습니다.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-6 py-2.5 bg-catalan text-white font-semibold rounded-lg hover:bg-catalan-dark transition"
        >
          대시보드로 돌아가기
        </button>
      </div>
    )
  }

  // --- Summary phase ---
  if (state.phase === 'summary') {
    return (
      <QuizSummary
        results={state.results}
        totalScore={state.totalScore}
        maxScore={state.maxScore}
        onRetryAll={retryAll}
        onRetryWrong={retryWrong}
        onDashboard={() => navigate('/')}
        language={language}
      />
    )
  }

  // --- Answering / Feedback phases ---
  const isLast = state.currentIndex >= state.exercises.length - 1

  const renderExercise = () => {
    if (!currentExercise) return null

    switch (currentExercise.type) {
      case 'translation':
        return (
          <TranslationExercise
            exercise={currentExercise}
            onSubmit={submitAnswer}
            onHint={useHint}
            hintUsed={state.hintUsed}
            phase={state.phase}
            language={language}
          />
        )
      case 'multiple-choice':
        return (
          <MultipleChoiceExercise
            exercise={currentExercise}
            onSubmit={submitAnswer}
            onHint={useHint}
            hintUsed={state.hintUsed}
            phase={state.phase}
            lastResult={state.lastResult}
            language={language}
          />
        )
      case 'fill-blank':
        return (
          <FillBlankExercise
            exercise={currentExercise}
            onSubmit={submitAnswer}
            onHint={useHint}
            hintUsed={state.hintUsed}
            phase={state.phase}
            language={language}
          />
        )
      default:
        return (
          <p className="text-red-500 text-center py-8">
            알 수 없는 문제 유형입니다.
          </p>
        )
    }
  }

  return (
    <div>
      {/* Top bar: lesson title + quit */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
          {lessonMeta.title}
        </h2>
        <button
          type="button"
          onClick={handleQuit}
          className="px-4 py-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition flex-shrink-0"
        >
          그만두기
        </button>
      </div>

      {/* Progress */}
      <QuizProgress
        currentIndex={state.currentIndex}
        total={state.exercises.length}
        totalScore={state.totalScore}
        maxScore={state.maxScore}
      />

      {/* Exercise */}
      {renderExercise()}

      {/* Feedback overlay */}
      {state.phase === 'feedback' && state.lastResult && (
        <FeedbackCard
          result={state.lastResult}
          isLast={isLast}
          onNext={nextExercise}
          language={language}
        />
      )}
    </div>
  )
}
