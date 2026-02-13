/**
 * TtsContext.tsx - React Context for TTS (Text-to-Speech)
 * Manages TTS settings, audio cache, playback queue, and server health.
 *
 * Storage key: "catalan-tts-settings"
 */

import {
  createContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from 'react'

import type {
  TtsSettings,
  TtsContextValue,
  TtsLanguage,
  TtsPlaybackStatus,
  TtsError,
} from '../types/tts'

import {
  PlaybackQueue,
  DEFAULT_VOICES,
  checkServerHealth,
  isFileProtocol,
  synthesize,
} from '../lib/ttsClient'

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'catalan-tts-settings'

const DEFAULT_SETTINGS: TtsSettings = {
  enabled: true,
  volume: 0.8,
  autoPlay: true,
  voices: { ...DEFAULT_VOICES },
  speed: 1.0,
}

// ---------------------------------------------------------------------------
//  Context
// ---------------------------------------------------------------------------

export const TtsContext = createContext<TtsContextValue | null>(null)

// ---------------------------------------------------------------------------
//  Provider
// ---------------------------------------------------------------------------

export function TtsProvider({ children }: { children: ReactNode }) {
  // Load settings from localStorage on mount
  const [settings, setSettings] = useState<TtsSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TtsSettings>
        return { ...DEFAULT_SETTINGS, ...parsed }
      }
    } catch {
      // Ignore parse errors or file:// protocol issues
    }
    return { ...DEFAULT_SETTINGS }
  })

  const [serverAvailable, setServerAvailable] = useState<boolean | null>(null)
  const [status, setStatus] = useState<TtsPlaybackStatus>('idle')
  const [error, setError] = useState<TtsError | null>(null)

  const queueRef = useRef(new PlaybackQueue())
  const lastRequestRef = useRef(0)
  const RATE_LIMIT_MS = 200

  // Persist settings to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Ignore write errors (e.g., file:// protocol)
    }
  }, [settings])

  // Health check on mount
  useEffect(() => {
    if (isFileProtocol()) {
      setServerAvailable(false)
      return
    }
    checkServerHealth().then(setServerAvailable)
  }, [])

  const updateSettings = useCallback((partial: Partial<TtsSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }))
  }, [])

  const speak = useCallback(
    async (text: string, language: TtsLanguage): Promise<void> => {
      if (!settings.enabled) return
      if (serverAvailable === false) return
      if (!text || text.trim().length === 0) return

      // Rate limiting: prevent rapid-fire requests
      const now = Date.now()
      if (now - lastRequestRef.current < RATE_LIMIT_MS) return
      lastRequestRef.current = now

      const voice = settings.voices[language]
      const queue = queueRef.current

      setError(null)
      setStatus('loading')

      try {
        const blob = await synthesize({ text, voice, speed: settings.speed })

        setStatus('playing')
        await queue.play(blob, settings.volume)
        setStatus('idle')
      } catch (err) {
        const ttsError = err as TtsError
        setError(ttsError)
        setStatus('error')
        // Clear error after 3 seconds
        setTimeout(() => {
          setStatus('idle')
          setError(null)
        }, 3000)
      }
    },
    [settings, serverAvailable],
  )

  const stop = useCallback(() => {
    queueRef.current.stop()
    setStatus('idle')
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      queueRef.current.stop()
    }
  }, [])

  const value: TtsContextValue = {
    settings,
    updateSettings,
    serverAvailable,
    speak,
    stop,
    status,
    error,
  }

  return <TtsContext.Provider value={value}>{children}</TtsContext.Provider>
}
