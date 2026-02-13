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
      className="flex gap-2 p-1 mb-8 bg-slate-100 dark:bg-slate-800 rounded-full w-fit mt-2 mb-2"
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
            className={`px-4 py-1.5 text-sm font-medium rounded-full whitespace-nowrap transition-all ${
              isActive
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </nav>
  )
}
