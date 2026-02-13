import { Routes, Route } from 'react-router-dom'
import { ProgressProvider } from './context/ProgressContext'
import { TtsProvider } from './context/TtsContext'
import AppHeader from './components/AppHeader'
import Dashboard from './pages/Dashboard'
import LessonView from './pages/LessonView'
import QuizView from './pages/QuizView'

export default function App() {
  return (
    <ProgressProvider>
      <TtsProvider>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
          <AppHeader />
          <main className="max-w-content mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/lesson/:lessonId" element={<LessonView />} />
              <Route path="/quiz/:lessonId" element={<QuizView />} />
            </Routes>
          </main>
        </div>
      </TtsProvider>
    </ProgressProvider>
  )
}
