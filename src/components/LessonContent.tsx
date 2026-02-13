import { useRef, useEffect } from 'react'
import { isKorean } from '../lib/textUtils'
import { useTts } from '../hooks/useTts'
import type { TtsLanguage } from '../types/tts'

interface LessonContentProps {
  html: string
  language: TtsLanguage
}

const SPEAKER_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`

/**
 * Extract the target-language (non-Korean) text from an element.
 * Handles mixed content like "한국어: Bon dia" → "Bon dia"
 * Also strips pronunciation guides in parentheses like (올라) and *이탤릭 발음*
 */
function extractSpeakableText(el: Element): string | null {
  const full = el.textContent?.trim() ?? ''
  if (!full || full.length < 2) return null

  // If entirely Korean + punctuation, skip
  if (isKorean(full) && !/[a-zA-ZÀ-ÿ]/.test(full)) return null

  // If entirely non-Korean (like a table cell "Hola"), use as-is
  if (!isKorean(full)) return full

  // Mixed content: extract Latin-script segments
  // Match sequences of Latin letters (including accented), spaces, punctuation
  const latinSegments = full.match(/[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ\s'·.,;:!?¿¡\-()]+/g)
  if (!latinSegments) return null

  // Filter out Korean pronunciation guides (typically in parentheses or short)
  const meaningful = latinSegments
    .map(s => s.trim())
    .filter(s => s.length >= 2 && !/^\(.*\)$/.test(s))

  if (meaningful.length === 0) return null

  // Return the longest segment (most likely the actual phrase)
  return meaningful.reduce((a, b) => a.length >= b.length ? a : b)
}

function createSpeakBtn(
  text: string,
  language: TtsLanguage,
  speak: (t: string, l: TtsLanguage) => void,
  disabled: boolean,
): HTMLButtonElement {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = disabled
    ? 'tts-inline-btn tts-inline-btn--disabled'
    : 'tts-inline-btn'
  btn.setAttribute('aria-label', disabled ? 'TTS 서버 연결 필요' : '발음 듣기')
  btn.title = disabled ? 'TTS 서버 연결 필요' : '발음 듣기'
  btn.innerHTML = SPEAKER_SVG
  if (disabled) {
    btn.disabled = true
  } else {
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      speak(text, language)
    })
  }
  return btn
}

export default function LessonContent({ html, language }: LessonContentProps) {
  const containerRef = useRef<HTMLElement>(null)
  const { speak, settings, serverAvailable } = useTts()

  useEffect(() => {
    const el = containerRef.current
    if (!el || !settings.enabled) return

    const disabled = serverAvailable === false

    const buttons: HTMLButtonElement[] = []

    // 1. Table cells (vocabulary tables)
    el.querySelectorAll('td').forEach((cell) => {
      const text = extractSpeakableText(cell)
      if (!text) return
      const btn = createSpeakBtn(text, language, speak, disabled)
      cell.appendChild(btn)
      buttons.push(btn)
    })

    // 2. List items (essential phrases, dialogue lines, grammar examples)
    el.querySelectorAll('li').forEach((li) => {
      const text = extractSpeakableText(li)
      if (!text) return
      const btn = createSpeakBtn(text, language, speak, disabled)
      li.appendChild(btn)
      buttons.push(btn)
    })

    // 3. Paragraphs containing dialogue (e.g., **Agent:** Bon dia...)
    //    Target <p> elements that have <strong> children (dialogue format)
    el.querySelectorAll('p').forEach((p) => {
      // Skip paragraphs that are purely Korean explanatory text
      const hasStrong = p.querySelector('strong')
      if (!hasStrong) return

      const text = extractSpeakableText(p)
      if (!text) return

      // Don't add to paragraphs already handled (inside <li>)
      if (p.closest('li')) return

      const btn = createSpeakBtn(text, language, speak, disabled)
      p.appendChild(btn)
      buttons.push(btn)
    })

    return () => {
      buttons.forEach((btn) => btn.remove())
    }
  }, [html, settings.enabled, serverAvailable, language, speak])

  return (
    <article
      ref={containerRef}
      className="lesson-content bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-6 md:p-10 mb-8"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
