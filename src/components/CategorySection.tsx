import type { ReactNode } from 'react'

interface CategorySectionProps {
  title: string
  icon: string
  children: ReactNode
}

function CategoryIcon({ icon }: { icon: string }) {
  if (icon === 'book') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 3h12a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7 7h6M7 10h6M7 13h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    )
  }
  if (icon === 'plane') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3 10c0-3.866 3.134-7 7-7s7 3.134 7 7-3.134 7-7 7-7-3.134-7-7z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 10h14M10 3c-1.657 2.333-1.657 4.667 0 7s1.657 4.667 0 7" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    )
  }
  return null
}

export default function CategorySection({ title, icon, children }: CategorySectionProps) {
  return (
    <section className="mb-12">
      <h2 className="flex items-center gap-2 text-lg font-bold mb-6 pb-2 border-b-2 border-slate-100 dark:border-slate-800">
        <span className="flex items-center text-slate-500 dark:text-slate-400" aria-hidden="true">
          <CategoryIcon icon={icon} />
        </span>
        {title}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {children}
      </div>
    </section>
  )
}
