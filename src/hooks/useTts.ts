import { useContext } from 'react'
import { TtsContext } from '../context/TtsContext'
import type { TtsContextValue } from '../types/tts'

export function useTts(): TtsContextValue {
  const ctx = useContext(TtsContext)
  if (!ctx) {
    throw new Error('useTts must be used within TtsProvider')
  }
  return ctx
}
