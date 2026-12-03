import { Bot, LoaderCircle, MessageCircle, Send, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../services/api'
import { startAssistantSpeech, stopAssistantSpeech, type AssistantPlayback } from '../services/assistantSpeech'
import { useAuth } from '../context/AuthContext'
import './chat-assistant-widget.css'

type Message = { role: 'user' | 'assistant'; content: string }
type AssistantLanguage = 'English' | 'Kannada'

export function ChatAssistantWidget() {
  const { user, loading } = useAuth()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [message, setMessage] = useState('')
  const [language, setLanguage] = useState<AssistantLanguage>(() => {
    try { return localStorage.getItem('agrivision-assistant-language') === 'English' ? 'English' : 'Kannada' } catch { return 'Kannada' }
  })
  const [conversationId, setConversationId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [speechLoadingIndex, setSpeechLoadingIndex] = useState<number | null>(null)
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const playbackRef = useRef<AssistantPlayback | null>(null)

  function chooseLanguage(value: AssistantLanguage) {
    setLanguage(value)
    try { localStorage.setItem('agrivision-assistant-language', value) } catch { /* Keep the selection for this session. */ }
  }

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy, open])
  useEffect(() => () => stopAssistantSpeech(playbackRef.current), [])

  function stopSpeech() {
    stopAssistantSpeech(playbackRef.current)
    playbackRef.current = null
    setSpeakingIndex(null)
  }

  async function readAloud(text: string, index: number) {
    if (speakingIndex === index) { stopSpeech(); return }
    stopSpeech(); setSpeechError(''); setSpeechLoadingIndex(index)
    try {
      const playback = await startAssistantSpeech(text, language)
      playbackRef.current = playback
      setSpeakingIndex(index)
      playback.audio.onended = () => { stopAssistantSpeech(playback); playbackRef.current = null; setSpeakingIndex(null) }
      playback.audio.onerror = () => { stopAssistantSpeech(playback); playbackRef.current = null; setSpeakingIndex(null); setSpeechError(language === 'Kannada' ? 'ಧ್ವನಿ ಪ್ಲೇ ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.' : 'Audio could not be played. Please try again.') }
    } catch (cause) { setSpeechError(language === 'Kannada' ? 'ಕನ್ನಡ ಧ್ವನಿ ಸೃಷ್ಟಿಸಲು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.' : cause instanceof Error ? cause.message : 'Speech could not be generated.') }
    finally { setSpeechLoadingIndex(null) }
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    const question = message.trim()
    if (!question || busy) return
    setMessage(''); setError(''); setMessages(rows => [...rows, { role: 'user', content: question }]); setBusy(true)
    try {
      const { data } = await api.post<{ answer: string; conversationId: string }>('/assistant/chat', { message: question, language, conversationId: conversationId || undefined })
      setConversationId(data.conversationId)
      setMessages(rows => [...rows, { role: 'assistant', content: data.answer }])
    } catch (cause) {
      setError(language === 'Kannada' ? 'ಸಹಾಯಕದಿಂದ ಉತ್ತರ ಪಡೆಯಲಾಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.' : cause instanceof Error ? cause.message : 'The assistant could not answer right now.')
    } finally { setBusy(false) }
  }

  if (loading || !user) return null

  return <div className="assistant-widget">
    {open && <section className="assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-widget-title">
      <header className="assistant-widget-header"><span className="assistant-widget-avatar"><Bot size={18} /></span><div><b id="assistant-widget-title">{language === 'Kannada' ? 'ಕೃಷಿ ಸಹಾಯಕ' : 'AgriVision assistant'}</b><small>{language === 'Kannada' ? 'ಕೃಷಿ ಸಹಾಯ · ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್' : 'Farming help · English and Kannada'}</small></div><label className="assistant-language"><span className="sr-only">Assistant language</span><select value={language} onChange={event => chooseLanguage(event.target.value as AssistantLanguage)}><option>Kannada</option><option>English</option></select></label><button type="button" aria-label={language === 'Kannada' ? 'ಸಹಾಯಕವನ್ನು ಮುಚ್ಚಿ' : 'Close assistant'} onClick={() => setOpen(false)}><X size={17} /></button></header>
      <div className="assistant-widget-messages" aria-live="polite">
        {!messages.length && <div className="assistant-welcome"><span><Bot size={21} /></span><b>{language === 'Kannada' ? 'ನಿಮ್ಮ ಕೃಷಿಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?' : 'How can I help your farm?'}</b><p>{language === 'Kannada' ? 'ಬೆಳೆ ಆರೈಕೆ, ನೀರಾವರಿ, ಮಣ್ಣು ಅಥವಾ ಸಸ್ಯದ ಲಕ್ಷಣಗಳ ಬಗ್ಗೆ ಕೇಳಿ.' : 'Ask about crop care, irrigation, soil, or plant symptoms.'}</p></div>}
        {messages.map((item, index) => <article key={index} className={`assistant-bubble ${item.role}`}><b>{item.role === 'user' ? (language === 'Kannada' ? 'ನೀವು' : 'You') : 'AgriVision'}</b><p>{item.content}</p>{item.role === 'assistant' && <button type="button" className="assistant-read-aloud" disabled={speechLoadingIndex === index} onClick={() => void readAloud(item.content, index)}>{speechLoadingIndex === index ? (language === 'Kannada' ? 'ಧ್ವನಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…' : 'Preparing audio…') : speakingIndex === index ? (language === 'Kannada' ? 'ನಿಲ್ಲಿಸಿ' : 'Stop audio') : (language === 'Kannada' ? 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ' : 'Read aloud')}</button>}</article>)}
        {busy && <article className="assistant-bubble assistant"><b>AgriVision</b><p><LoaderCircle size={13} className="spin" /> {language === 'Kannada' ? 'ಯೋಚಿಸುತ್ತಿದೆ…' : 'Thinking…'}</p></article>}
        <div ref={bottomRef} />
      </div>
      {error && <p className="assistant-widget-error" role="alert">{error}</p>}
      {speechError && <p className="assistant-widget-error" role="alert">{speechError}</p>}
      <form className="assistant-widget-form" onSubmit={send}><textarea value={message} onChange={event => setMessage(event.target.value)} maxLength={2000} rows={2} placeholder={language === 'Kannada' ? 'ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ…' : 'Ask a farming question…'} aria-label={language === 'Kannada' ? 'ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆ' : 'Your farming question'} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} /><button type="submit" aria-label={language === 'Kannada' ? 'ಸಂದೇಶ ಕಳುಹಿಸಿ' : 'Send message'} disabled={!message.trim() || busy}><Send size={16} /></button></form>
      <p className="assistant-widget-note">{language === 'Kannada' ? 'AI ಸಲಹೆಯಲ್ಲಿ ತಪ್ಪುಗಳಿರಬಹುದು. ಬೆಳೆ ಚಿಕಿತ್ಸೆಯ ಬಗ್ಗೆ ಸ್ಥಳೀಯ ತಜ್ಞರೊಂದಿಗೆ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.' : 'AI guidance can be wrong. Confirm important crop treatments with a local specialist.'}</p>
    </section>}
    <button type="button" className={`assistant-launch${open ? ' is-open' : ''}`} onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label={open ? (language === 'Kannada' ? 'ಸಹಾಯಕವನ್ನು ಮುಚ್ಚಿ' : 'Close AgriVision assistant') : (language === 'Kannada' ? 'ಕೃಷಿ ಸಹಾಯಕರನ್ನು ಕೇಳಿ' : 'Open AgriVision assistant')}><span>{open ? <X size={19} /> : <MessageCircle size={19} />}</span>{!open && <span>{language === 'Kannada' ? 'ಕೃಷಿ ಸಹಾಯ ಕೇಳಿ' : 'Ask AgriVision'}</span>}</button>
  </div>
}
