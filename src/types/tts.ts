export type PiperVoiceId = string
export type TtsLanguage = 'catalan' | 'spanish'

export interface VoiceConfig {
  catalan: PiperVoiceId
  spanish: PiperVoiceId
}

export interface TtsSynthesizeParams {
  text: string
  voice: PiperVoiceId
  speed?: number
}

export type TtsPlaybackStatus = 'idle' | 'loading' | 'playing' | 'error'

export interface TtsError {
  type: 'network' | 'server' | 'audio' | 'unavailable'
  message: string
  statusCode?: number
}

export interface TtsSettings {
  enabled: boolean
  volume: number
  autoPlay: boolean
  voices: VoiceConfig
  speed: number
}

export interface TtsContextValue {
  settings: TtsSettings
  updateSettings: (partial: Partial<TtsSettings>) => void
  serverAvailable: boolean | null
  speak: (text: string, language: TtsLanguage) => Promise<void>
  stop: () => void
  status: TtsPlaybackStatus
  error: TtsError | null
}
