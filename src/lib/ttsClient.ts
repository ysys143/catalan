import type { TtsSynthesizeParams, TtsError } from '../types/tts'

export const DEFAULT_VOICES = {
  catalan: 'ca_ES-upc_ona-medium',
  spanish: 'es_ES-carlfm-x_low',
} as const

export const TTS_BASE_URL = '/api/tts'

export class AudioCache {
  private cache = new Map<string, Blob>()
  private readonly maxSize = 200

  private makeKey(voice: string, text: string): string {
    return `${voice}:${text.trim().toLowerCase()}`
  }

  get(voice: string, text: string): Blob | undefined {
    return this.cache.get(this.makeKey(voice, text))
  }

  set(voice: string, text: string, blob: Blob): void {
    const key = this.makeKey(voice, text)

    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value
      if (firstKey) this.cache.delete(firstKey)
    }

    this.cache.set(key, blob)
  }

  clear(): void {
    this.cache.clear()
  }
}

export const audioCache = new AudioCache()

export async function checkServerHealth(baseUrl = TTS_BASE_URL): Promise<boolean> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000)

    // Piper HTTP server exposes GET /voices to list available voices
    const response = await fetch(`${baseUrl}/voices`, {
      signal: controller.signal,
    })

    clearTimeout(timeoutId)
    return response.ok
  } catch {
    return false
  }
}

export function isFileProtocol(): boolean {
  return typeof window !== 'undefined' && window.location.protocol === 'file:'
}

export async function synthesize(
  params: TtsSynthesizeParams,
  baseUrl = TTS_BASE_URL,
): Promise<Blob> {
  const { text, voice, speed = 1.0 } = params

  const cached = audioCache.get(voice, text)
  if (cached) return cached

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 5000)

  try {
    // Piper HTTP API: POST JSON to root endpoint, returns WAV audio
    const body: Record<string, unknown> = { text, voice }
    if (speed !== 1.0) body.length_scale = 1.0 / speed

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const error: TtsError = {
        type: 'server',
        message: `TTS server error: ${response.statusText}`,
        statusCode: response.status,
      }
      throw error
    }

    const blob = await response.blob()
    audioCache.set(voice, text, blob)

    return blob
  } catch (err) {
    clearTimeout(timeoutId)

    if (err && typeof err === 'object' && 'type' in err) {
      throw err
    }

    const error: TtsError = {
      type: (err as Error).name === 'AbortError' ? 'network' : 'server',
      message: (err as Error).message || 'Failed to synthesize speech',
    }
    throw error
  }
}

export class PlaybackQueue {
  private audio: HTMLAudioElement | null = null
  private currentUrl: string | null = null

  stop(): void {
    if (this.audio) {
      this.audio.pause()
      this.audio.currentTime = 0
    }
    this.cleanup()
  }

  async play(blob: Blob, volume: number): Promise<void> {
    this.stop()

    const url = URL.createObjectURL(blob)
    this.currentUrl = url

    const audio = new Audio(url)
    audio.volume = Math.max(0, Math.min(1, volume))
    this.audio = audio

    return new Promise((resolve, reject) => {
      const handleEnded = () => {
        cleanup()
        resolve()
      }

      const handleError = () => {
        cleanup()
        const error: TtsError = {
          type: 'audio',
          message: 'Failed to play audio',
        }
        reject(error)
      }

      const cleanup = () => {
        audio.removeEventListener('ended', handleEnded)
        audio.removeEventListener('error', handleError)
        this.cleanup()
      }

      audio.addEventListener('ended', handleEnded)
      audio.addEventListener('error', handleError)

      audio.play().catch(handleError)
    })
  }

  private cleanup(): void {
    if (this.currentUrl) {
      URL.revokeObjectURL(this.currentUrl)
      this.currentUrl = null
    }
    this.audio = null
  }
}
