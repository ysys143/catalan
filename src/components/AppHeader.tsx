import { Link } from 'react-router-dom'

export default function AppHeader() {
  return (
    <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-700">
      <div className="max-w-content mx-auto px-4 py-3 flex items-center gap-3">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-catalan flex items-center justify-center text-white font-bold text-sm">
            BCN
          </div>
          <div>
            <h1 className="font-bold text-lg">바르셀로나 여행 언어 교재</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">카탈루냐어 &amp; 스페인어</p>
          </div>
        </Link>
      </div>
    </header>
  )
}
