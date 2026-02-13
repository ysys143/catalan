import type { TtsLanguage } from '../types/tts'
import { isKorean } from './textUtils'

export function detectTtsLanguage(
  text: string,
  lessonLanguage?: 'catalan' | 'spanish',
  direction?: string,
): TtsLanguage | null {
  if (isKorean(text)) return null
  if (lessonLanguage) return lessonLanguage
  if (direction) {
    if (direction.includes('cat')) return 'catalan'
    if (direction.includes('spa') || direction.includes('es')) return 'spanish'
  }
  return 'catalan'
}
