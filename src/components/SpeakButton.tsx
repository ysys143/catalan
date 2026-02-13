import { useCallback } from 'react'
import type { TtsLanguage } from '../types/tts'
import { useTts } from '../hooks/useTts'

interface SpeakButtonProps {
  text: string
  language: TtsLanguage
  size?: 'sm' | 'md'
  className?: string
  label?: string
}

export default function SpeakButton({
  text,
  language,
  size = 'sm',
  className = '',
  label = '발음 듣기',
}: SpeakButtonProps) {
  const { speak, status, settings, serverAvailable } = useTts()

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      e.preventDefault()
      speak(text, language)
    },
    [speak, text, language],
  )

  // Don't render if user explicitly disabled TTS
  if (!settings.enabled) return null

  const unavailable = serverAvailable === false
  const isLoading = status === 'loading'
  const isPlaying = status === 'playing'

  const sizeClasses = size === 'sm'
    ? 'w-7 h-7 text-sm'
    : 'w-9 h-9 text-base'

  return (
    <button
      type="button"
      onClick={unavailable ? undefined : handleClick}
      disabled={isLoading || unavailable}
      aria-label={unavailable ? 'TTS 서버 연결 필요' : label}
      title={unavailable ? 'TTS 서버 연결 필요' : label}
      className={`
        inline-flex items-center justify-center
        rounded-full
        transition-all duration-150
        focus:outline-none focus:ring-2 focus:ring-catalan/30
        ${unavailable
          ? 'text-slate-300 dark:text-slate-600 cursor-default'
          : `text-slate-400 dark:text-slate-500
             hover:text-catalan dark:hover:text-catalan
             hover:bg-catalan/10 dark:hover:bg-catalan/20
             active:scale-90
             disabled:opacity-50 disabled:cursor-wait`}
        ${isPlaying ? 'text-catalan dark:text-catalan animate-pulse-speak' : ''}
        ${sizeClasses}
        ${className}
      `}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}
        aria-hidden="true"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        {size === 'md' && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
      </svg>
    </button>
  )
}
