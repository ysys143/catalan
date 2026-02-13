import { useState } from 'react'
import { categories, lessons } from '../data/catalog'
import { useProgress } from '../hooks/useProgress'
import StatsBar from '../components/StatsBar'
import FilterTabs, { type FilterValue } from '../components/FilterTabs'
import CategorySection from '../components/CategorySection'
import LessonCard from '../components/LessonCard'

export default function Dashboard() {
  const { getOverview, getLessonProgress } = useProgress()
  const [filter, setFilter] = useState<FilterValue>('all')

  const overview = getOverview(lessons.length)

  return (
    <div className="animate-fade-in">
      <StatsBar
        totalPoints={overview.totalPoints}
        lessonsCompleted={overview.lessonsCompleted}
        totalLessons={overview.totalLessons}
        percentage={overview.percentage}
      />

      <FilterTabs active={filter} onChange={setFilter} />

      <div className="mt-6">
        {categories.map((cat) => {
          const filteredLessons = cat.lessons.filter(
            (l) => filter === 'all' || l.language === filter,
          )

          if (filteredLessons.length === 0) return null

          let description: string | undefined
          if (cat.id.includes('grammar')) {
            description = '카탈루냐어와 스페인어의 기본 문법을 배웁니다'
          } else if (cat.id.includes('travel')) {
            description = '바르셀로나 여행에서 바로 쓸 수 있는 실전 회화를 연습합니다'
          }

          return (
            <CategorySection key={cat.id} title={cat.title} icon={cat.icon} description={description}>
              {filteredLessons.map((lesson) => {
                const progress = getLessonProgress(lesson.id)
                return (
                  <LessonCard
                    key={lesson.id}
                    lesson={{ ...lesson, category: cat.id, categoryTitle: cat.title, categoryIcon: cat.icon }}
                    progress={progress}
                  />
                )
              })}
            </CategorySection>
          )
        })}
      </div>

      {/* Footer */}
      <footer className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-2 leading-relaxed">
          레슨을 선택하여 학습을 시작하세요. 각 레슨에는 어휘, 문법 설명, 그리고 연습 문제가 포함되어 있습니다.
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          바르셀로나 여행 언어 교재 &copy; 2025
        </p>
      </footer>
    </div>
  )
}
