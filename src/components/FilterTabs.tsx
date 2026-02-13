export type FilterValue = 'all' | 'catalan' | 'spanish'

interface FilterTabsProps {
  active: FilterValue
  onChange: (value: FilterValue) => void
}

const tabs: { value: FilterValue; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'catalan', label: 'Catala' },
  { value: 'spanish', label: 'Espanol' },
]

export default function FilterTabs({ active, onChange }: FilterTabsProps) {
  return (
    <nav
      className="flex gap-2 p-1 mb-8 bg-slate-100 dark:bg-slate-800 rounded-full w-fit"
      role="tablist"
      aria-label="언어 필터"
    >
      {tabs.map((tab) => {
        const isActive = tab.value === active
        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={`px-6 py-2 text-sm font-medium rounded-full whitespace-nowrap transition-all ${
              isActive
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </nav>
  )
}
