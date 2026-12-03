import { ArrowDownUp, Check, Clipboard, Languages, LoaderCircle, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../services/api'
import { indianLanguages } from '../languages'

const choices = [{ name: 'English', native: 'English' }, ...indianLanguages]
const rightToLeftLanguages = new Set(['Kashmiri', 'Sindhi', 'Urdu'])

export function TranslationWidget() {
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState('Auto-detect')
  const [target, setTarget] = useState(() => {
    try { const saved = localStorage.getItem('agrivision-language'); return !saved || saved === 'Hindi' ? 'Kannada' : saved } catch { return 'Kannada' }
  })
  const [text, setText] = useState('')
  const [translated, setTranslated] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function chooseTarget(language: string) {
    setTarget(language)
    try { localStorage.setItem('agrivision-language', language) } catch { /* Keep the selection for this session. */ }
  }

  async function translate(event: FormEvent) {
    event.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true); setError(''); setTranslated(''); setCopied(false)
    try {
      const { data } = await api.post<{ translatedText: string }>('/translation/translate', { text, sourceLanguage: source, targetLanguage: target })
      setTranslated(data.translatedText)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation could not be completed.') }
    finally { setBusy(false) }
  }

  async function copyTranslation() {
    if (!translated) return
    try { await navigator.clipboard.writeText(translated); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
    catch { setError('Clipboard access is unavailable in this browser.') }
  }

  return <div className="translation-widget">
    {open && <section className="translator-panel" role="dialog" aria-modal="false" aria-labelledby="translator-title">
      <header className="translator-heading"><span className="translator-icon"><Languages size={17} /></span><div><b id="translator-title">Farm language translator</b><small>English + 22 Indian languages</small></div><button type="button" aria-label="Close translator" onClick={() => setOpen(false)}><X size={17} /></button></header>
      <form onSubmit={translate}>
        <div className="translator-languages"><label>From<select value={source} onChange={event => setSource(event.target.value)}><option value="Auto-detect">Auto-detect</option>{choices.map(language => <option key={language.name} value={language.name}>{language.native} - {language.name}</option>)}</select></label><button type="button" title="Swap languages" aria-label="Swap languages" disabled={source === 'Auto-detect'} onClick={() => { setSource(target); chooseTarget(source) }}><ArrowDownUp size={15} /></button><label>To<select value={target} onChange={event => chooseTarget(event.target.value)}>{choices.map(language => <option key={language.name} value={language.name}>{language.native} - {language.name}</option>)}</select></label></div>
        <label className="translator-text-label">Text to translate<textarea value={text} maxLength={1200} onChange={event => setText(event.target.value)} placeholder="Type or paste a farming question, message, or instruction…" required rows={4} /></label>
        <div className="translator-form-foot"><span>{text.length}/1,200</span><button className="translator-submit" type="submit" disabled={!text.trim() || busy}>{busy ? <><LoaderCircle size={14} className="spin" /> Translating</> : <>Translate <Languages size={14} /></>}</button></div>
      </form>
      <p className="translator-privacy">Text is sent to Gemini using the site's API key and is not saved by AgriVision. Avoid sensitive details; verify important farming instructions with a fluent speaker.</p>
      {error && <p className="translator-error" role="alert">{error}</p>}
      {translated && <section className="translation-result"><div><b>Translation</b><button type="button" onClick={() => void copyTranslation()}>{copied ? <Check size={13} /> : <Clipboard size={13} />}{copied ? 'Copied' : 'Copy'}</button></div><p lang={target.toLowerCase()} dir={rightToLeftLanguages.has(target) ? 'rtl' : 'ltr'}>{translated}</p></section>}
    </section>}
    <button type="button" className={`translator-launch${open ? ' is-open' : ''}`} onClick={() => setOpen(value => !value)} aria-expanded={open}><Languages size={17} /><span>Translate</span>{open ? <X size={14} /> : null}</button>
  </div>
}
