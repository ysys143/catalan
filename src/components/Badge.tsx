interface BadgeProps {
  language: 'catalan' | 'spanish'
}

export default function Badge({ language }: BadgeProps) {
  const styles =
    language === 'catalan'
      ? 'bg-catalan-light text-catalan-dark'
      : 'bg-spanish-light text-spanish-dark'

  const label = language === 'catalan' ? 'Catala' : 'Espanol'

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${styles}`}
    >
      {label}
    </span>
  )
}
