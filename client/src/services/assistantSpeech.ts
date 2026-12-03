import { api } from './api'

export type AssistantPlayback = { audio: HTMLAudioElement; url: string }

export async function startAssistantSpeech(text: string, language: 'English' | 'Kannada'): Promise<AssistantPlayback> {
  const { data } = await api.post<Blob>('/assistant/speech', { text, language }, { responseType: 'blob' })
  const url = URL.createObjectURL(new Blob([data], { type: 'audio/wav' }))
  const audio = new Audio(url)
  try {
    await audio.play()
    return { audio, url }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

export function stopAssistantSpeech(playback: AssistantPlayback | null) {
  if (!playback) return
  playback.audio.pause()
  playback.audio.removeAttribute('src')
  playback.audio.load()
  URL.revokeObjectURL(playback.url)
}
