import { Routes, Route } from 'react-router-dom'
import { ProgressProvider } from './context/ProgressContext'
import AppHeader from './components/AppHeader'
import Dashboard from './pages/Dashboard'
import LessonView from './pages/LessonView'

export default function App() {
  return (
    <ProgressProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <AppHeader />
        <main className="max-w-content mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/lesson/:lessonId" element={<LessonView />} />
            <Route
              path="/quiz/:lessonId"
              element={
                <div className="text-center py-20 text-slate-400 animate-fade-in">
                  퀴즈 페이지 준비 중...
                </div>
              }
            />
          </Routes>
        </main>
      </div>
    </ProgressProvider>
  )
}
