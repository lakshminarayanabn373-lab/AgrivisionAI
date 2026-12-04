import { Activity, ArrowLeft, ArrowUpRight, CloudSun, Droplets, Leaf, LogOut, Menu, MessageCircle, Search, Send, ShieldAlert, Sprout, Users, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { ThemeToggle } from '../components/ThemeToggle'
import { AgriGlobe } from '../components/AgriGlobe'
import { IotSimulation } from '../components/IotSimulation'
import { marketErrorMessage } from '../services/marketPrices'
import { startAssistantSpeech, stopAssistantSpeech, type AssistantPlayback } from '../services/assistantSpeech'
import { indianStatesAndUnionTerritories } from '../services/indiaStates'
import { defaultSchemes } from '../data/schemes'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import '../agri-modules.css'

export type AgriModule = 'assistant' | 'weather' | 'market' | 'schemes' | 'soil' | 'recommendations' | 'irrigation' | 'iot' | 'farms' | 'community' | 'marketplace' | 'price-prediction' | 'reports' | 'notifications'
const moduleInfo: Record<AgriModule, { title: string; eyebrow: string; description: string }> = {
  assistant: { title: 'Agriculture assistant', eyebrow: 'GEMINI · ENGLISH + KANNADA', description: 'Ask practical farming questions and keep your conversation history.' },
  weather: { title: 'Weather intelligence', eyebrow: 'LIVE · OPEN-METEO', description: 'Current conditions and a seven-day forecast for a location you choose.' },
  market: { title: 'Mandi market prices', eyebrow: 'LIVE GOVERNMENT MARKET DATA', description: 'Browse source-reported wholesale prices across Indian states and mandis. Search by commodity, location, and arrival date.' },
  schemes: { title: 'Government schemes', eyebrow: 'CENTRAL + STATE PROGRAMMES', description: 'Browse central schemes and state-specific agriculture programmes. Confirm current eligibility and application dates with the official department.' },
  soil: { title: 'Soil intelligence', eyebrow: 'MANUAL SOIL INPUT', description: 'Review an indicative screening from values you enter; it is not a lab result.' },
  recommendations: { title: 'Crop recommendations', eyebrow: 'INDICATIVE BASELINE', description: 'Explore broad climate and soil rules while a validated local model is unavailable.' },
  irrigation: { title: 'Smart irrigation', eyebrow: 'ADVISORY ONLY', description: 'Combine manually entered moisture and forecast rainfall for a cautious prompt.' },
  iot: { title: 'Farm sensor monitor', eyebrow: 'DETERMINISTIC SIMULATION', description: 'Explore periodically refreshed demo sensors, advisory thresholds, simulated irrigation, and reading history.' },
  farms: { title: 'Farm management', eyebrow: 'YOUR FARM RECORDS', description: 'Keep your farm locations, crop details, dates, and activity notes in one place.' },
  community: { title: 'Farmer community', eyebrow: 'FARMER DISCUSSIONS', description: 'Ask questions, share experiences, and discuss agriculture with other farmers.' },
  marketplace: { title: 'Farmer marketplace', eyebrow: 'COMMUNITY LISTINGS', description: 'Browse and manage farmer-submitted crop listings. Verify sellers and terms yourself.' },
  'price-prediction': { title: 'Price trend analysis', eyebrow: 'VERIFIED MARKET HISTORY', description: 'Explore source-reported mandi prices over time. Forecasts remain disabled until enough verified historical data is available.' },
  reports: { title: 'Reports and analytics', eyebrow: 'YOUR AGRIVISION DATA', description: 'Review your saved activity and export your records as CSV.' },
  notifications: { title: 'Notifications', eyebrow: 'ACCOUNT UPDATES', description: 'Review account notifications and mark them as read.' },
}
const moduleLinks: Array<[AgriModule, string]> = [['assistant', 'AI assistant'], ['weather', 'Weather'], ['market', 'Mandi prices'], ['schemes', 'Schemes'], ['soil', 'Soil intelligence'], ['recommendations', 'Crop recommendations'], ['irrigation', 'Irrigation'], ['iot', 'Sensor monitor'], ['farms', 'Farm management'], ['community', 'Community'], ['marketplace', 'Marketplace'], ['price-prediction', 'Price trends'], ['reports', 'Reports'], ['notifications', 'Notifications']]

export function AgriModulePage({ module }: { module: AgriModule }) {
  const info = moduleInfo[module]
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  async function signOut() { await logout(); navigate('/', { replace: true }) }
  return <div className={`dashboard-shell agri-module-shell ${module === 'market' ? 'market-module-shell' : ''}`}>
    <aside className={menu ? 'dash-sidebar mobile-open' : 'dash-sidebar'}><Link to="/dashboard" className="brand dash-brand"><span className="brand-mark"><Sprout size={20} /></span><span>agri<span className="brand-light">vision</span><sup>AI</sup></span><button type="button" className="sidebar-close" onClick={event => { event.preventDefault(); setMenu(false) }} aria-label="Close navigation"><X /></button></Link><div className="sidebar-caption">FARMER WORKSPACE</div><nav className="sidebar-links"><Link to="/dashboard" className="sidebar-link"><Activity size={17} /> Overview</Link><Link to="/crop-doctor" className="sidebar-link"><Leaf size={17} /> AI Crop Doctor</Link>{moduleLinks.map(([key, label]) => <Link key={key} to={`/tools/${key}`} onClick={() => setMenu(false)} className={`sidebar-link ${key === module ? 'active' : ''}`}>{iconFor(key)} {label}</Link>)}</nav><div className="sidebar-bottom"><div className="help-card"><span className="help-icon"><ShieldAlert size={17} /></span><b>Use local context</b><p>Digital guidance can help organize decisions, but it does not replace field checks or local expertise.</p></div><button type="button" className="sidebar-link signout" onClick={() => void signOut()}><LogOut size={17} /> Sign out</button><div className="profile-mini"><span className="profile-avatar">{user?.name.slice(0, 1).toUpperCase()}</span><span><b>{user?.name}</b><small>Farmer account</small></span></div></div></aside>
    <main className="dash-main"><header className="dash-topbar"><div className="dash-top-left"><button type="button" className="menu-toggle dash-menu" aria-label="Open navigation" onClick={() => setMenu(true)}><Menu /></button><div className="breadcrumb"><Link to="/dashboard">AgriVision AI</Link> <span>/</span> <b>{info.title}</b></div></div><div className="topbar-actions"><span className="phase-badge"><span /> FARMER TOOLS</span><ThemeToggle className="dashboard-theme-toggle" /><span className="top-avatar">{user?.name.slice(0, 1).toUpperCase()}</span></div></header><div className="dash-content agri-module-content"><div className="module-intro"><div><Link to="/dashboard" className="module-back"><ArrowLeft size={14} /> Dashboard</Link><div className="eyebrow">{info.eyebrow}</div><h1>{info.title}</h1><p>{info.description}</p></div><span className="module-visual"><AgriGlobe size="small" /></span></div><ModuleBody module={module} /><footer className="dash-footer"><span>AgriVision AI <i>·</i> Use current information and local guidance.</span><Link to="/about">About the project <ArrowUpRight size={13} /></Link></footer></div></main>
  </div>
}

function ModuleBody({ module }: { module: AgriModule }) {
  switch (module) {
    case 'assistant': return <Assistant />
    case 'weather': return <Weather />
    case 'market': return <Market />
    case 'schemes': return <Schemes />
    case 'soil': return <Soil />
    case 'recommendations': return <Recommendations />
    case 'irrigation': return <Irrigation />
    case 'iot': return <IotSimulation />
    case 'farms': return <Farms />
    case 'community': return <Community />
    case 'marketplace': return <Marketplace />
    case 'price-prediction': return <PricePrediction />
    case 'reports': return <Reports />
    case 'notifications': return <Notifications />
  }
}

function Assistant() {
  const [message, setMessage] = useState('')
  const [language, setLanguage] = useState<'English' | 'Kannada'>(() => {
    try { return localStorage.getItem('agrivision-assistant-language') === 'English' ? 'English' : 'Kannada' } catch { return 'Kannada' }
  })
  const [conversationId, setConversationId] = useState('')
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [speechError, setSpeechError] = useState('')
  const [speechLoadingIndex, setSpeechLoadingIndex] = useState<number | null>(null)
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null)
  const playbackRef = useRef<AssistantPlayback | null>(null)
  useEffect(() => () => stopAssistantSpeech(playbackRef.current), [])
  function stopSpeech() { stopAssistantSpeech(playbackRef.current); playbackRef.current = null; setSpeakingIndex(null) }
  async function readAloud(text: string, index: number) {
    if (speakingIndex === index) { stopSpeech(); return }
    stopSpeech(); setSpeechError(''); setSpeechLoadingIndex(index)
    try {
      const playback = await startAssistantSpeech(text, language)
      playbackRef.current = playback; setSpeakingIndex(index)
      playback.audio.onended = () => { stopAssistantSpeech(playback); playbackRef.current = null; setSpeakingIndex(null) }
      playback.audio.onerror = () => { stopAssistantSpeech(playback); playbackRef.current = null; setSpeakingIndex(null); setSpeechError(language === 'Kannada' ? 'ಧ್ವನಿ ಪ್ಲೇ ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.' : 'Audio could not be played. Please try again.') }
    } catch (cause) { setSpeechError(language === 'Kannada' ? 'ಕನ್ನಡ ಧ್ವನಿ ಸೃಷ್ಟಿಸಲು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.' : cause instanceof Error ? cause.message : 'Speech could not be generated.') }
    finally { setSpeechLoadingIndex(null) }
  }
  function chooseLanguage(value: 'English' | 'Kannada') {
    setLanguage(value)
    try { localStorage.setItem('agrivision-assistant-language', value) } catch { /* Keep the choice for this session. */ }
  }
  async function send(event: FormEvent) {
    event.preventDefault(); if (!message.trim() || busy) return
    const question = message.trim(); setMessage(''); setError(''); setBusy(true); setMessages(rows => [...rows, { role: 'user', content: question }])
    try { const { data } = await api.post('/assistant/chat', { message: question, language, conversationId: conversationId || undefined }); setConversationId(data.conversationId); setMessages(rows => [...rows, { role: 'assistant', content: data.answer }]) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Assistant unavailable.'); }
    finally { setBusy(false) }
  }
  function voiceInput() {
    const SpeechRecognition = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition
    if (!SpeechRecognition) { setError('Voice input is not supported in this browser.'); return }
    const recognition = new SpeechRecognition(); recognition.lang = language === 'Kannada' ? 'kn-IN' : 'en-IN'; recognition.onresult = (event: any) => setMessage(event.results[0][0].transcript); recognition.onend = () => setListening(false); recognition.onerror = () => { setError('Voice input could not be completed.'); setListening(false) }; setListening(true); recognition.start()
  }
  return <div className="module-grid"><section className="panel module-card chat-panel"><div className="panel-heading"><div><span className="panel-eyebrow">{language === 'Kannada' ? 'ಸಂಭಾಷಣೆ' : 'CONVERSATION'}</span><h2>{language === 'Kannada' ? 'ಕೃಷಿ ಪ್ರಶ್ನೆ ಕೇಳಿ' : 'Ask an agriculture question'}</h2></div><select value={language} onChange={event => chooseLanguage(event.target.value as typeof language)} aria-label="Assistant language"><option>Kannada</option><option>English</option></select></div><div className="chat-messages" aria-live="polite">{messages.length ? messages.map((item, index) => <div key={index} className={`chat-message ${item.role}`}><b>{item.role === 'user' ? (language === 'Kannada' ? 'ನೀವು' : 'You') : 'AgriVision assistant'}</b><p>{item.content}</p>{item.role === 'assistant' && <button type="button" className="text-button" disabled={speechLoadingIndex === index} onClick={() => void readAloud(item.content, index)}>{speechLoadingIndex === index ? (language === 'Kannada' ? 'ಧ್ವನಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…' : 'Preparing audio…') : speakingIndex === index ? (language === 'Kannada' ? 'ನಿಲ್ಲಿಸಿ' : 'Stop audio') : (language === 'Kannada' ? 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ' : 'Read aloud')}</button>}</div>) : <div className="module-empty"><MessageCircle size={22} /><b>{language === 'Kannada' ? 'ನಿಮ್ಮ ಸಂಭಾಷಣೆ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ' : 'Your conversation will appear here'}</b><p>{language === 'Kannada' ? 'ಬೆಳೆ ಲಕ್ಷಣಗಳು, ಮಣ್ಣು, ನೀರಾವರಿ ಅಥವಾ ಬೆಳೆ ಆರೈಕೆ ಬಗ್ಗೆ ಕೇಳಿ.' : 'Ask about symptoms, soil, irrigation, or crop care.'}</p></div>}{busy && <div className="chat-message assistant"><b>AgriVision assistant</b><p>{language === 'Kannada' ? 'ಯೋಚಿಸುತ್ತಿದೆ…' : 'Thinking…'}</p></div>}</div><form className="chat-form" onSubmit={send}><textarea value={message} onChange={event => setMessage(event.target.value)} maxLength={2000} placeholder={language === 'Kannada' ? 'ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ…' : 'Ask about your crop or field…'} required /><button type="button" className="secondary-action" onClick={voiceInput} disabled={listening}>{listening ? (language === 'Kannada' ? 'ಕೇಳುತ್ತಿದೆ…' : 'Listening…') : (language === 'Kannada' ? 'ಧ್ವನಿ' : 'Voice')}</button><button type="submit" className="button button-primary" disabled={busy || !message.trim()}><Send size={15} /> {language === 'Kannada' ? 'ಕಳುಹಿಸಿ' : 'Send'}</button></form>{error && <ErrorNotice message={error} />}{speechError && <ErrorNotice message={speechError} />}</section><NoteCard title={language === 'Kannada' ? 'ಕೃಷಿ ಮಾರ್ಗದರ್ಶನ' : 'Agricultural guidance'} text={language === 'Kannada' ? 'ಸಹಾಯಕನ ಉತ್ತರ ತಪ್ಪಾಗಿರಬಹುದು. ಮುಖ್ಯ ಕೃಷಿ ನಿರ್ಧಾರಗಳಿಗಾಗಿ ಸ್ಥಳೀಯ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.' : 'The assistant can make mistakes. It does not provide expert diagnoses or verified official eligibility. Avoid pesticide dosage questions and confirm high-impact decisions with local experts.'} /></div>
}

function Weather() {
  const [location, setLocation] = useState('Bengaluru')
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function load(event?: FormEvent) { event?.preventDefault(); setBusy(true); setError(''); try { const response = await api.get('/weather/current', { params: { location } }); setData(response.data) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Weather data is unavailable.') } finally { setBusy(false) } }
  useEffect(() => { void load() }, [])
  const current = data?.current
  return <><form className="panel module-card inline-form" onSubmit={load}><label>Town, village, or district<input value={location} onChange={event => setLocation(event.target.value)} maxLength={100} required placeholder="e.g. Kolar, Karnataka" /></label><button className="button button-primary" disabled={busy}>{busy ? 'Loading…' : 'Get forecast'} <CloudSun size={15} /></button></form>{error && <ErrorNotice message={error} />}{data && <><div className="metric-grid module-metrics"><Metric title="Temperature" value={current ? `${Math.round(current.temperature_2m)}°C` : '—'} /><Metric title="Humidity" value={current ? `${current.relative_humidity_2m}%` : '—'} /><Metric title="Wind" value={current ? `${current.wind_speed_10m} km/h` : '—'} /><Metric title="Rain now" value={current ? `${current.precipitation} mm` : '—'} /></div><section className="panel module-card"><div className="panel-heading"><div><span className="panel-eyebrow">7-DAY FORECAST · {data.location?.name}, {data.location?.region || data.location?.country}</span><h2>Daily outlook</h2></div><span className="trend-tag">Source: Open-Meteo</span></div><div className="forecast-grid">{(data.daily?.time || []).map((day: string, index: number) => <article className="forecast-day" key={day}><small>{new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</small><CloudSun size={21} /><b>{Math.round(data.daily.temperature_2m_max[index])}° / {Math.round(data.daily.temperature_2m_min[index])}°</b><span>{data.daily.precipitation_sum[index]} mm rain</span><span>{data.daily.precipitation_probability_max[index] ?? '—'}% chance</span></article>)}</div><p className="source-note">Fetched {new Date(data.fetchedAt).toLocaleString()}. Forecasts are model output, not a field sensor or guarantee.</p></section></>}</>
}

function Market() {
  const [commodity, setCommodity] = useState('')
  const [state, setState] = useState('')
  const [district, setDistrict] = useState('')
  const [market, setMarket] = useState('')
  const [date, setDate] = useState('')
  const [compareDate, setCompareDate] = useState('')
  const [sort, setSort] = useState<'desc' | 'asc'>('desc')
  const [offset, setOffset] = useState(0)
  const [busy, setBusy] = useState(false)
  const [commodityBusy, setCommodityBusy] = useState(false)
  const [districtBusy, setDistrictBusy] = useState(false)
  const [marketBusy, setMarketBusy] = useState(false)
  const [filters, setFilters] = useState<{ commodities: string[]; districts: string[]; markets: string[] }>({ commodities: [], districts: [], markets: [] })
  const [commodityError, setCommodityError] = useState('')
  const [commodityNotice, setCommodityNotice] = useState('')
  const [districtError, setDistrictError] = useState('')
  const [marketOptionsError, setMarketOptionsError] = useState('')
  const [result, setResult] = useState<any>(null)
  const [historyResult, setHistoryResult] = useState<any>(null)
  const [historyError, setHistoryError] = useState('')
  const [trendData, setTrendData] = useState<any[]>([])
  const [trendBusy, setTrendBusy] = useState(false)
  const [trendError, setTrendError] = useState('')
  const [error, setError] = useState('')
  const limit = 50
  useEffect(() => {
    setCommodityBusy(true)
    setCommodityError('')
    let active = true
    api.get('/mandi/commodities').then(({ data }) => {
      if (active) { setFilters(current => ({ ...current, commodities: data.commodities || [] })); setCommodityNotice(data.message || '') }
    }).catch(cause => {
      if (active) { setCommodityError(marketErrorMessage(cause)); setFilters(current => ({ ...current, commodities: [] })) }
    }).finally(() => { if (active) setCommodityBusy(false) })
    return () => { active = false }
  }, [])
  useEffect(() => {
    let active = true
    setDistrictError('')
    setFilters(current => ({ ...current, districts: [] }))
    if (!state) return () => { active = false }
    setDistrictBusy(true)
    api.get('/mandi/districts', { params: { state } }).then(({ data }) => {
      if (active) setFilters(current => ({ ...current, districts: [...new Set<string>(data.districts || [])].sort((a, b) => a.localeCompare(b)) }))
    }).catch(cause => { if (active) setDistrictError(marketErrorMessage(cause)) })
      .finally(() => { if (active) setDistrictBusy(false) })
    return () => { active = false }
  }, [state])
  useEffect(() => {
    let active = true
    setMarketOptionsError('')
    setFilters(current => ({ ...current, markets: [] }))
    if (!state || !district) return () => { active = false }
    setMarketBusy(true)
    api.get('/mandi/markets', { params: { state, district } }).then(({ data }) => {
      if (active) setFilters(current => ({ ...current, markets: [...new Set<string>(data.markets || [])].sort((a, b) => a.localeCompare(b)) }))
    }).catch(cause => { if (active) setMarketOptionsError(marketErrorMessage(cause)) })
      .finally(() => { if (active) setMarketBusy(false) })
    return () => { active = false }
  }, [state, district])
  async function loadPrices(event?: FormEvent, refresh = false, pageOffset = 0) {
    event?.preventDefault(); setError('')
    if (!commodity && !state) { setError('Choose a commodity or a state before searching prices.'); return }
    setBusy(true)
    try {
      const commonParams = { commodity: commodity || undefined, state: state || undefined, district: district || undefined, market: market || undefined, sort, limit, page: Math.floor(pageOffset / limit) + 1, refresh: refresh ? 'true' : undefined }
      const response = await api.get('/mandi/prices', { params: { ...commonParams, arrivalDate: date || undefined } })
      let data = response.data
      if (date && !data.data?.length) {
        try {
          const latest = await api.get('/mandi/prices', { params: { ...commonParams, arrivalDate: undefined, refresh: undefined } })
          if (latest.data.data?.length) data = { ...latest.data, dateFallback: true, requestedDate: date }
        } catch { /* Keep the exact-date response and its honest no-records state. */ }
      }
      if (!data.data?.length && (market || district)) {
        try {
          const broad = await api.get('/mandi/prices', { params: { ...commonParams, district: undefined, market: undefined, arrivalDate: undefined, refresh: undefined, page: 1 } })
          if (broad.data.data?.length) data = { ...broad.data, filterFallback: true, requestedFilters: { commodity, state, district, market, date } }
        } catch { /* Leave the empty result visible if broader source data is also unavailable. */ }
      }
      setResult(data); setOffset(pageOffset)
      if (state && commodity) {
        setTrendBusy(true); setTrendError('')
        try {
          const actualDate = data.dateFallback || data.filterFallback ? data.data?.[0]?.arrivalDate : date
          const range = [compareDate, actualDate].filter((value): value is string => Boolean(value)).sort()
          const trend = await api.get('/mandi/prices/history', { params: { state, commodity, market: market || undefined, from: range[0], to: range[1] } })
          setTrendData(trend.data.data || [])
        } catch (cause) { setTrendData([]); setTrendError(marketErrorMessage(cause)) }
        finally { setTrendBusy(false) }
      } else setTrendData([])
      setHistoryError('')
      if (compareDate) {
        if (compareDate === date) { setHistoryResult(null); setHistoryError('Choose a different arrival date to compare.') }
        else {
          try {
            const historical = await api.get('/mandi/prices', { params: { ...commonParams, arrivalDate: compareDate, refresh: undefined } })
            setHistoryResult(historical.data)
          } catch (cause) { setHistoryResult(null); setHistoryError(marketErrorMessage(cause)) }
        }
      } else setHistoryResult(null)
    } catch (cause) { setError(marketErrorMessage(cause)); setResult(null); setHistoryResult(null) }
    finally { setBusy(false) }
  }
  const money = (value: number | null) => value === null ? '—' : new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)
  return <>
    <section className="market-dashboard-banner"><div><span>AGRICULTURAL MARKET INFORMATION</span><h2>Price &amp; Market Dashboard</h2><p>Compare reported wholesale prices across commodities, states, districts, and mandis.</p></div><a href="https://agmarknet.gov.in/home" target="_blank" rel="noreferrer">Open AGMARKNET ↗</a></section>
    <form className="panel module-card filters-form market-filters agmarknet-filters" onSubmit={event => void loadPrices(event)}>
      <label>Commodity<input list="mandi-commodity-options" value={commodity} onChange={event => { setCommodity(event.target.value); setOffset(0) }} placeholder={commodityBusy ? 'Loading suggestions…' : 'Type a commodity or leave blank'} /><datalist id="mandi-commodity-options">{filters.commodities.map(value => <option key={value} value={value} />)}</datalist></label>
      <label>State / ರಾಜ್ಯ<select value={state} onChange={event => { setState(event.target.value); setDistrict(''); setMarket(''); setOffset(0) }}><option value="">All states</option>{indianStatesAndUnionTerritories.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label>District<select value={district} onChange={event => { setDistrict(event.target.value); setMarket(''); setOffset(0) }} disabled={districtBusy || !state}><option value="">{!state ? 'Choose a state first' : districtBusy ? 'Loading districts…' : filters.districts.length ? 'All available districts' : 'No mandi districts with records'}</option>{filters.districts.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label>Market<select value={market} onChange={event => { setMarket(event.target.value); setOffset(0) }} disabled={marketBusy || !district}><option value="">{!district ? 'Choose a district first' : marketBusy ? 'Loading markets…' : filters.markets.length ? 'All available markets' : 'No mandi markets with records'}</option>{filters.markets.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label>Arrival date / ದಿನಾಂಕ<input type="date" value={date} onChange={event => { setDate(event.target.value); setOffset(0) }} /></label>
      <label>Compare with date<input type="date" value={compareDate} onChange={event => setCompareDate(event.target.value)} /></label>
      <label>Sort modal price<select value={sort} onChange={event => setSort(event.target.value as 'asc' | 'desc')}><option value="desc">Highest first</option><option value="asc">Lowest first</option></select></label>
      <button className="button button-primary" disabled={busy}>{busy ? 'Loading…' : 'Search prices'} <Search size={15} /></button>
    </form>
    <p className="source-note">The state selector always lists all 28 states and 8 union territories. District and market coverage depends on records available from official mandi sources.</p>
    {busy && <div className="market-loading" role="status" aria-label="Loading market prices">{Array.from({ length: 5 }, (_, index) => <i key={index} />)}</div>}
    <MarketDashboard rows={result?.data || []} money={money} />
    {trendBusy && <p className="source-note" role="status">Loading source price history…</p>}
    {trendError && <ErrorNotice message={`Price history unavailable: ${trendError}`} />}
    {trendData.length > 0 && <MarketTrendChart rows={trendData} />}
    {commodityNotice && <p className="source-note" role="status">{commodityNotice}</p>}{commodityError && <p className="source-note" role="status">Commodity suggestions are unavailable. Type a commodity name, or search by state.</p>}{districtError && <ErrorNotice message={`Could not load districts for ${state}: ${districtError}`} />}{marketOptionsError && <ErrorNotice message={`Could not load markets for ${district}: ${marketOptionsError}`} />}
    {error && <ErrorNotice message={error} />}
    {historyError && <ErrorNotice message={`Historical comparison unavailable: ${historyError}`} />}
    {result?.cache?.status === 'stale' && <div className="module-error" role="status">{result.source || 'Market source'} is unavailable. Showing previously cached records from {result.cache.cachedAt ? new Date(result.cache.cachedAt).toLocaleString() : 'an earlier fetch'}.</div>}
    {result && <section className="panel module-card market-results">
      <div className="panel-heading"><div><span className="panel-eyebrow">LIVE AGRICULTURAL MARKET DATA</span><h2>Search results ({result.pagination?.total ?? result.resultsCount ?? result.data?.length ?? 0})</h2></div><button type="button" className="secondary-action" onClick={() => void loadPrices(undefined, true, 0)} disabled={busy}>{busy ? 'Refreshing…' : 'Refresh prices'}</button></div>
      {result.dateFallback && <p className="module-error" role="status">No records were reported for {result.requestedDate}. Showing the latest matching records returned by the source; check each row's arrival date.</p>}
      {result.filterFallback && <p className="module-error" role="status">No records matched the selected market and date. Showing source records for {commodity || 'all commodities'} in {state || 'all supported states'} across available mandis instead. Check each row's location and arrival date.</p>}
      {result.data?.length > 0 ? <div className="table-scroll"><table><thead><tr><th>Commodity</th><th>Variety</th><th>State</th><th>District</th><th>Market</th><th>Arrival date</th><th>Minimum Price (₹/quintal)</th><th>Maximum Price (₹/quintal)</th><th>Modal Price (₹/quintal)</th></tr></thead><tbody>{result.data.map((row: any, index: number) => <tr key={`${row.state}-${row.market}-${row.commodity}-${index}`}><td>{row.commodity}</td><td>{row.variety || '—'}</td><td>{row.state}</td><td>{row.district}</td><td>{row.market}</td><td>{row.arrivalDate || '—'}</td><td>{money(row.minPrice)}</td><td>{money(row.maxPrice)}</td><td><b>{money(row.modalPrice)}</b></td></tr>)}</tbody></table></div> : <EmptyPanel title="No matching market records" text={date ? `No official records were returned for ${date}. Clear the arrival date to search latest available records, or try another date.` : 'The source returned no records for these filters. Broaden the commodity or location filters and try again.'} />}
      <div className="market-meta"><span>{result.cache?.status === 'stale' ? 'Cached data · upstream unavailable' : result.cache?.status === 'cached' ? 'Cached data' : result.source === 'data.gov.in' ? 'Fetched from data.gov.in' : 'Fetched from Mandi Price API'} · fetched {result.fetchedAt ? new Date(result.fetchedAt).toLocaleString() : 'time unavailable'}{result.sourceUpdatedAt ? ` · source updated ${result.sourceUpdatedAt}` : ''}</span><div className="market-pagination"><button type="button" className="secondary-action" disabled={busy || offset === 0} onClick={() => void loadPrices(undefined, false, Math.max(0, offset - limit))}>Previous</button><small>{offset + 1}–{offset + (result.data?.length || 0)}{result.pagination?.total !== null ? ` of ${result.pagination.total}` : ''}</small><button type="button" className="secondary-action" disabled={busy || !result.pagination?.hasMore} onClick={() => void loadPrices(undefined, false, offset + limit)}>Next</button></div></div>
    </section>}
    {result && compareDate && historyResult && <MarketHistoryComparison current={result.data || []} historical={historyResult.data || []} currentDate={result.dateFallback || result.filterFallback ? result.data?.[0]?.arrivalDate || 'Latest available records' : date || result.data?.[0]?.arrivalDate || 'Latest available records'} historicalDate={compareDate} fetchedAt={historyResult.fetchedAt} sourceUpdatedAt={historyResult.sourceUpdatedAt} cache={historyResult.cache} money={money} />}
  </>
}

function MarketHistoryComparison({ current, historical, currentDate, historicalDate, fetchedAt, sourceUpdatedAt, cache, money }: { current: any[]; historical: any[]; currentDate: string; historicalDate: string; fetchedAt?: string; sourceUpdatedAt?: string | null; cache?: { status: string; cachedAt?: string | null }; money: (value: number | null) => string }) {
  const recordKey = (row: any) => [row.state, row.district, row.market, row.commodity, row.variety || ''].map(value => String(value).toLowerCase()).join('|')
  const oldByKey = new Map(historical.map(row => [recordKey(row), row]))
  const comparisons = current.filter(row => oldByKey.has(recordKey(row))).map(row => ({ current: row, old: oldByKey.get(recordKey(row)) }))
  return <section className="panel module-card market-results market-history-results"><div className="panel-heading"><div><span className="panel-eyebrow">SOURCE REPORTED HISTORY</span><h2>Compare {currentDate} with {historicalDate}</h2></div><span className="trend-tag">{comparisons.length} matching records</span></div>{cache?.status === 'stale' && <p className="source-note">Historical source unavailable; showing cached records from {cache.cachedAt ? new Date(cache.cachedAt).toLocaleString() : 'an earlier fetch'}.</p>}{comparisons.length ? <div className="table-scroll"><table><thead><tr><th>Commodity</th><th>Market</th><th>Selected date modal price</th><th>Compare date modal price</th><th>Change</th></tr></thead><tbody>{comparisons.map(({ current: row, old }) => { const validCurrent = typeof row.modalPrice === 'number' && Number.isFinite(row.modalPrice); const validOld = typeof old.modalPrice === 'number' && Number.isFinite(old.modalPrice); const delta = validCurrent && validOld ? row.modalPrice - old.modalPrice : null; return <tr key={recordKey(row)}><td>{row.commodity}</td><td>{row.market}, {row.district}</td><td>{validCurrent ? `₹${money(row.modalPrice)}` : '—'}</td><td>{validOld ? `₹${money(old.modalPrice)}` : '—'}</td><td>{delta === null ? 'Unavailable' : `${delta > 0 ? '+' : ''}₹${money(delta)}`}</td></tr> })}</tbody></table></div> : <EmptyPanel title="No matching historical records" text="The official source returned no same-market records for both dates. Try another date or broaden the filters." />}<p className="source-note">Comparison fetched {fetchedAt ? new Date(fetchedAt).toLocaleString() : 'timestamp unavailable'}{sourceUpdatedAt ? ` · source updated ${sourceUpdatedAt}` : ''}. It includes only matching records returned by the Mandi Price API, sourced from data.gov.in; no prices are estimated.</p></section>
}

function MarketTrendChart({ rows }: { rows: Array<{ date: string; modalPrice: number | null; market?: string | null }> }) {
  const data = rows.filter(row => typeof row.modalPrice === 'number' && Number.isFinite(row.modalPrice)).map(row => ({ ...row, day: row.date }))
  return <section className="panel module-card market-trend-card"><div className="panel-heading"><div><span className="panel-eyebrow">Mandi Price API · Historical data</span><h2>Modal price trend</h2></div><span className="trend-tag">{data.length} source records</span></div>{data.length ? <div className="market-trend-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}><defs><linearGradient id="mandiHistoryFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#438366" stopOpacity={.22} /><stop offset="100%" stopColor="#438366" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 5" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#879287', fontSize: 10 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#879287', fontSize: 10 }} tickFormatter={value => `₹${value}`} /><Tooltip formatter={value => [`₹${Number(value).toLocaleString('en-IN')} / quintal`, 'Modal price']} labelFormatter={label => `Arrival date: ${label}`} contentStyle={{ border: '1px solid var(--chart-grid)', borderRadius: 9, fontSize: 11 }} /><Area type="monotone" dataKey="modalPrice" name="Modal price" stroke="#438366" strokeWidth={2} fill="url(#mandiHistoryFill)" isAnimationActive={false} /></AreaChart></ResponsiveContainer></div> : <EmptyPanel title="No historical prices available" text="The API returned no valid modal-price points for this selection and date range." />}<p className="source-note">Historical values are supplied by the Mandi Price API and shown as returned; no trend values are generated.</p></section>
}

function MarketDashboard({ rows, money }: { rows: any[]; money: (value: number | null) => string }) {
  const summarize = (field: 'commodity' | 'market') => {
    const groups = rows.reduce<Record<string, { total: number; count: number }>>((groups, row) => {
    if (typeof row.modalPrice !== 'number' || !Number.isFinite(row.modalPrice)) return groups
    const key = row[field] || 'Unknown'
    groups[key] ||= { total: 0, count: 0 }
    groups[key].total += row.modalPrice
    groups[key].count += 1
    return groups
    }, {})
    return Object.entries(groups).map(([name, values]) => ({ name, average: values.total / values.count })).sort((a, b) => b.average - a.average).slice(0, 6)
  }
  const commodities = summarize('commodity')
  const markets = summarize('market')
  const maxPrice = Math.max(1, ...commodities.map(item => item.average), ...markets.map(item => item.average))
  const chart = (title: string, eyebrow: string, data: Array<{ name: string; average: number }>) => <section className="panel module-card market-chart-card"><div className="panel-heading"><div><span className="panel-eyebrow">{eyebrow}</span><h2>{title}</h2></div></div>{data.length ? <div className="market-bars">{data.map(item => <div className="market-bar-row" key={item.name}><span title={item.name}>{item.name}</span><div><i style={{ width: `${Math.max(4, item.average / maxPrice * 100)}%` }} /></div><b>₹{money(item.average)}</b></div>)}</div> : <EmptyMessage title="No price comparison yet" text="Search for market data to populate this chart." />}</section>
  return <>
    {rows.length > 0 && <>
      <div className="market-ticker"><b>REPORTED MANDI PRICES</b><div>{rows.slice(0, 8).map((row, index) => <span key={`${row.market}-${row.commodity}-${index}`}>{row.commodity} · {row.market}: <strong>₹{money(row.modalPrice)}</strong> / quintal</span>)}</div></div>
      <div className="market-overview-stats"><article><small>Markets in this page</small><b>{new Set(rows.map(row => row.market)).size}</b></article><article><small>Commodities in this page</small><b>{new Set(rows.map(row => row.commodity)).size}</b></article><article><small>Price records</small><b>{rows.length}</b></article><article><small>Source</small><b>Mandi API</b></article></div>
    </>}
    <div className="market-chart-grid">{chart('Commodity-wise comparison', 'AVERAGE MODAL PRICE · ₹ / QUINTAL', commodities)}{chart('Market-wise comparison', 'AVERAGE MODAL PRICE · ₹ / QUINTAL', markets)}</div>
  </>
}

function Schemes() {
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('All')
  const [state, setState] = useState('')
  const [items, setItems] = useState<any[]>(defaultSchemes)
  useEffect(() => {
    api.get('/schemes').then(({ data }) => {
      if (data.directoryVersion >= 2) { setItems(data.schemes); return }
      const liveById = new Map((data.schemes || []).map((item: any) => [item.id, item]))
      const localIds = new Set(defaultSchemes.map(item => item.id))
      const merged = defaultSchemes.map(item => {
        const live = liveById.get(item.id) as any
        return live ? { ...item, ...live, level: live.level || item.level, state: live.state ?? item.state, statusNote: live.statusNote || item.statusNote } : item
      })
      for (const item of data.schemes || []) if (!localIds.has(item.id)) merged.push({ ...item, level: item.level || 'Central', state: item.state || '' })
      setItems(merged)
    }).catch(() => setItems(defaultSchemes))
  }, [])
  const filtered = useMemo(() => items.filter(item => (level === 'All' || item.level === level) && (!state || item.state === state) && `${item.name} ${item.category} ${item.summary} ${item.state}`.toLowerCase().includes(query.toLowerCase())), [items, query, level, state])
  return <><div className="panel module-card filters-form"><label>Search schemes<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by scheme, category or state" /></label><label>Government level<select value={level} onChange={event => { setLevel(event.target.value); if (event.target.value === 'Central') setState('') }}><option>All</option><option>Central</option><option>State</option></select></label><label>State<select value={state} onChange={event => { setState(event.target.value); if (event.target.value) setLevel('State') }}><option value="">All states</option>{indianStatesAndUnionTerritories.map(value => <option key={value} value={value}>{value}</option>)}</select></label><Search size={18} /></div><div className="panel module-card"><p>Scheme names are directory examples, not a guarantee that applications are open. Some state programmes may be legacy or renamed. Confirm current status, funding, eligibility, and dates with the linked official department.</p></div><div className="module-grid scheme-grid">{filtered.map(item => <article className="panel module-card scheme-card" key={item.id}><span className="panel-eyebrow">{item.level}{item.state ? ` · ${item.state}` : ' · India'} · {item.category}</span><h2>{item.name}</h2><p>{item.summary}</p><small>Official source: {item.source}{item.verifiedAt ? ` · checked ${item.verifiedAt}` : ''}</small>{item.statusNote && <small>{item.statusNote}</small>}{item.officialUrl && <a href={item.officialUrl} target="_blank" rel="noreferrer" className="module-link">Open official portal <ArrowUpRight size={14} /></a>}</article>)}</div>{!filtered.length && <EmptyPanel title="No schemes match these filters" text="Try another state or select all government levels." />}</>
}

function Soil() {
  const [form, setForm] = useState({ nitrogen: '40', phosphorus: '20', potassium: '150', ph: '6.5', moisture: '' })
  const [result, setResult] = useState<any>(null); const [error, setError] = useState('')
  async function submit(event: FormEvent) { event.preventDefault(); setError(''); try { const { data } = await api.post('/soil/analyze', { nitrogen: Number(form.nitrogen), phosphorus: Number(form.phosphorus), potassium: Number(form.potassium), ph: Number(form.ph), ...(form.moisture ? { moisture: Number(form.moisture) } : {}) }); setResult(data) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not review values.') } }
  return <div className="module-grid"><form className="panel module-card data-form" onSubmit={submit}><NumberInput label="Nitrogen (ppm)" value={form.nitrogen} onChange={value => setForm({ ...form, nitrogen: value })} min={0} max={2000} required /><NumberInput label="Phosphorus (ppm)" value={form.phosphorus} onChange={value => setForm({ ...form, phosphorus: value })} min={0} max={2000} required /><NumberInput label="Potassium (ppm)" value={form.potassium} onChange={value => setForm({ ...form, potassium: value })} min={0} max={2000} required /><NumberInput label="Soil pH" value={form.ph} onChange={value => setForm({ ...form, ph: value })} min={0} max={14} step="0.1" required /><NumberInput label="Moisture (%) · optional" value={form.moisture} onChange={value => setForm({ ...form, moisture: value })} min={0} max={100} /><button className="button button-primary">Review entered values</button>{error && <ErrorNotice message={error} />}</form>{result ? <ResultPanel title="Indicative screening" warning={result.warning} items={result.findings} /> : <NoteCard title="Before you enter values" text="Enter the units shown on your soil report. Different lab methods report nutrients differently; use a local laboratory result where possible." />}</div>
}

function Recommendations() {
  const [form, setForm] = useState({ nitrogen: '40', phosphorus: '20', potassium: '150', temperature: '26', humidity: '70', ph: '6.5', rainfall: '120' }); const [result, setResult] = useState<any>(null); const [error, setError] = useState('')
  async function submit(event: FormEvent) { event.preventDefault(); setError(''); try { const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value)])); const { data } = await api.post('/crop-recommendation/predict', values); setResult(data) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Recommendations unavailable.') } }
  return <div className="module-grid"><form className="panel module-card data-form" onSubmit={submit}>{Object.entries(form).map(([key, value]) => <NumberInput key={key} label={key === 'ph' ? 'Soil pH' : key.replace(/[A-Z]/g, letter => ` ${letter}`).replace(/^./, char => char.toUpperCase())} value={value} onChange={next => setForm({ ...form, [key]: next })} min={key === 'temperature' ? -10 : 0} max={key === 'ph' ? 14 : key === 'rainfall' ? 10000 : 2000} step="0.1" required />)}<button className="button button-primary">Get indicative options</button>{error && <ErrorNotice message={error} />}</form>{result && <ResultPanel title="Broad options to research locally" warning={result.warning} items={result.recommendations.map((item: any) => `${item.crop}: ${item.reason}`)} />}{!result && <NoteCard title="No validated crop model is installed" text="The current version uses transparent broad rules, does not score suitability, and may miss local varieties, seasons, and constraints." />}</div>
}

function Irrigation() {
  const [form, setForm] = useState({ soilMoisture: '30', crop: 'Tomato', rainNext24hMm: '0', temperature: '28' }); const [result, setResult] = useState<any>(null); const [error, setError] = useState('')
  async function submit(event: FormEvent) { event.preventDefault(); setError(''); try { const { data } = await api.post('/irrigation/recommend', { ...form, soilMoisture: Number(form.soilMoisture), rainNext24hMm: Number(form.rainNext24hMm), temperature: Number(form.temperature) }); setResult(data) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to calculate guidance.') } }
  return <div className="module-grid"><form className="panel module-card data-form" onSubmit={submit}><NumberInput label="Root-zone moisture (%)" value={form.soilMoisture} onChange={value => setForm({ ...form, soilMoisture: value })} min={0} max={100} required /><label>Crop<input value={form.crop} onChange={event => setForm({ ...form, crop: event.target.value })} required maxLength={80} /></label><NumberInput label="Forecast rain next 24h (mm)" value={form.rainNext24hMm} onChange={value => setForm({ ...form, rainNext24hMm: value })} min={0} max={500} required /><NumberInput label="Temperature (°C)" value={form.temperature} onChange={value => setForm({ ...form, temperature: value })} min={-10} max={60} required /><button className="button button-primary">Get irrigation guidance</button>{error && <ErrorNotice message={error} />}</form>{result && <ResultPanel title={result.action} warning={result.warning} />}{!result && <NoteCard title="Advisory only" text="This tool does not control pumps. Forecast rain and manually measured soil moisture can be wrong; confirm field conditions before irrigation." />}</div>
}

function Farms() {
  const blank = { name: '', areaAcres: '', state: '', district: '', village: '', soilType: '', crop: '', sowingDate: '', harvestDate: '' }
  const [form, setForm] = useState(blank); const [items, setItems] = useState<any[]>([]); const [error, setError] = useState('')
  async function refresh() { try { const { data } = await api.get('/farms'); setItems(data.farms) } catch { setError('Could not load your farm records.') } }
  useEffect(() => { void refresh() }, [])
  async function submit(event: FormEvent) { event.preventDefault(); setError(''); try { await api.post('/farms', { ...form, areaAcres: Number(form.areaAcres), village: form.village || undefined, soilType: form.soilType || undefined, crop: form.crop || undefined, sowingDate: form.sowingDate || undefined, harvestDate: form.harvestDate || undefined }); setForm(blank); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save farm.') } }
  async function remove(id: string) { try { await api.delete(`/farms/${id}`); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not delete farm.') } }
  return <div className="module-grid"><form className="panel module-card data-form" onSubmit={submit}><h2>Add a farm</h2><label>Farm name<input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required maxLength={80} /></label><NumberInput label="Area (acres)" value={form.areaAcres} onChange={value => setForm({ ...form, areaAcres: value })} min={0.01} max={100000} step="0.01" required /><label>State<input value={form.state} onChange={event => setForm({ ...form, state: event.target.value })} required /></label><label>District<input value={form.district} onChange={event => setForm({ ...form, district: event.target.value })} required /></label><label>Village<input value={form.village} onChange={event => setForm({ ...form, village: event.target.value })} /></label><label>Soil type<input value={form.soilType} onChange={event => setForm({ ...form, soilType: event.target.value })} /></label><label>Current crop<input value={form.crop} onChange={event => setForm({ ...form, crop: event.target.value })} /></label><label>Sowing date<input type="date" value={form.sowingDate} onChange={event => setForm({ ...form, sowingDate: event.target.value })} /></label><label>Expected harvest date<input type="date" value={form.harvestDate} onChange={event => setForm({ ...form, harvestDate: event.target.value })} /></label><button className="button button-primary">Save farm</button>{error && <ErrorNotice message={error} />}</form><section className="panel module-card"><span className="panel-eyebrow">PRIVATE TO YOUR ACCOUNT</span><h2>Your farms</h2>{items.map(farm => <article className="farm-record" key={farm._id}><div className="farm-card"><div><b>{farm.name}</b><small>{farm.areaAcres} acres · {farm.district}, {farm.state}</small><small>{farm.crop || 'No crop recorded'} · {farm.soilType || 'Soil not recorded'}</small></div><button type="button" className="text-button danger-text" onClick={() => void remove(farm._id)}>Delete</button></div><FarmActivityForm farmId={farm._id} onSaved={refresh} />{farm.activities?.length > 0 && <div className="farm-timeline">{farm.activities.slice().reverse().slice(0, 5).map((activity: any, index: number) => <small key={index}><b>{activity.type}</b> · {activity.note} · {new Date(activity.date).toLocaleDateString()}</small>)}</div>}</article>)}{!items.length && <EmptyMessage title="No farms added" text="Add a location and crop details to begin your farm record." />}</section></div>
}
function FarmActivityForm({ farmId, onSaved }: { farmId: string; onSaved: () => void }) { const [type, setType] = useState('Irrigation'); const [note, setNote] = useState(''); const [error, setError] = useState(''); async function submit(event: FormEvent) { event.preventDefault(); try { await api.post(`/farms/${farmId}/activities`, { type, note }); setNote(''); setError(''); onSaved() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save activity.') } } return <form className="farm-activity-form" onSubmit={submit}><select value={type} onChange={event => setType(event.target.value)}>{['Irrigation', 'Fertilizer', 'Sowing', 'Harvest', 'Field work', 'Other'].map(item => <option key={item}>{item}</option>)}</select><input value={note} onChange={event => setNote(event.target.value)} required maxLength={500} placeholder="Add a farm activity note" /><button type="submit" className="text-button">Add</button>{error && <small className="danger-text">{error}</small>}</form> }

function Community() {
  const blank = { title: '', content: '', category: 'Crop Diseases' }; const [form, setForm] = useState(blank); const [posts, setPosts] = useState<any[]>([]); const [query, setQuery] = useState(''); const [error, setError] = useState('')
  async function refresh() { try { const { data } = await api.get('/community/posts', { params: { q: query } }); setPosts(data.posts) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Community unavailable.') } }
  useEffect(() => { void refresh() }, [query])
  async function submit(event: FormEvent) { event.preventDefault(); setError(''); try { await api.post('/community/posts', form); setForm(blank); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not publish post.') } }
  async function like(id: string) { try { await api.post(`/community/posts/${id}/like`); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update like.') } }
  async function comment(id: string, content: string) { if (!content.trim()) return; try { await api.post(`/community/posts/${id}/comments`, { content }); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not add comment.') } }
  return <div className="module-grid"><div><form className="panel module-card data-form" onSubmit={submit}><h2>Start a discussion</h2><label>Title<input value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} required maxLength={120} /></label><label>Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{['Crop Diseases', 'Organic Farming', 'Irrigation', 'Market Prices', 'Government Schemes', 'Fertilizers', 'Other'].map(item => <option key={item}>{item}</option>)}</select></label><label>Your question or experience<textarea value={form.content} onChange={event => setForm({ ...form, content: event.target.value })} required maxLength={3000} /></label><button className="button button-primary">Publish post</button>{error && <ErrorNotice message={error} />}</form><div className="panel module-card search-row"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search discussions" /></div></div><div className="community-feed">{posts.map(post => <CommunityCard post={post} key={post._id} like={() => void like(post._id)} comment={(value: string) => void comment(post._id, value)} />)}{!posts.length && <EmptyPanel title="No discussions found" text="Start a discussion or change your search." />}</div></div>
}
function CommunityCard({ post, like, comment }: { post: any; like: () => void; comment: (value: string) => void }) { const [text, setText] = useState(''); return <article className="panel module-card community-card"><span className="panel-eyebrow">{post.category} · {new Date(post.createdAt).toLocaleString()}</span><h2>{post.title}</h2><p>{post.content}</p><small>By {post.authorName}</small><button type="button" className="text-button" onClick={like}>♡ {post.likes?.length || 0} helpful</button><div className="comments">{(post.comments || []).map((item: any) => <p key={item._id}><b>{item.authorName}:</b> {item.content}</p>)}</div><form className="comment-form" onSubmit={event => { event.preventDefault(); comment(text); setText('') }}><input value={text} onChange={event => setText(event.target.value)} placeholder="Add a helpful comment" maxLength={1200} /><button type="submit" aria-label="Send comment"><Send size={14} /></button></form></article> }

function Marketplace() {
  const { user } = useAuth()
  const blank = { title: '', crop: '', quantity: '', unit: 'quintal', pricePerUnit: '', state: '', district: '', description: '', imageUrl: '' }; const [form, setForm] = useState(blank); const [items, setItems] = useState<any[]>([]); const [query, setQuery] = useState(''); const [error, setError] = useState('')
  async function refresh() { try { const { data } = await api.get('/marketplace/listings', { params: { q: query } }); setItems(data.listings) } catch { setError('Marketplace is temporarily unavailable.') } }
  useEffect(() => { void refresh() }, [query])
  async function submit(event: FormEvent) { event.preventDefault(); setError(''); try { await api.post('/marketplace/listings', { ...form, quantity: Number(form.quantity), pricePerUnit: Number(form.pricePerUnit), description: form.description || undefined, imageUrl: form.imageUrl || undefined }); setForm(blank); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not create listing.') } }
  async function remove(id: string) { try { await api.delete(`/marketplace/listings/${id}`); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not delete listing.') } }
  return <><form className="panel module-card data-form listing-form" onSubmit={submit}><h2>Create a crop listing</h2><label>Listing title<input value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} required /></label><label>Crop<input value={form.crop} onChange={event => setForm({ ...form, crop: event.target.value })} required /></label><NumberInput label="Quantity" value={form.quantity} onChange={value => setForm({ ...form, quantity: value })} min={0.01} max={100000000} step="0.01" required /><label>Unit<select value={form.unit} onChange={event => setForm({ ...form, unit: event.target.value })}>{['kg', 'quintal', 'tonne', 'piece'].map(item => <option key={item}>{item}</option>)}</select></label><NumberInput label="Price per unit (₹)" value={form.pricePerUnit} onChange={value => setForm({ ...form, pricePerUnit: value })} min={0} max={100000000} step="0.01" required /><label>State<input value={form.state} onChange={event => setForm({ ...form, state: event.target.value })} required /></label><label>District<input value={form.district} onChange={event => setForm({ ...form, district: event.target.value })} required /></label><label>Details<input value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} maxLength={1000} /></label><label>Image URL · optional<input type="url" value={form.imageUrl} onChange={event => setForm({ ...form, imageUrl: event.target.value })} /></label><button className="button button-primary">Publish listing</button>{error && <ErrorNotice message={error} />}</form><div className="panel module-card search-row"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search crops or locations" /></div><div className="listing-grid">{items.map(item => <article className="panel module-card listing-card" key={item._id}>{item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" />}<span className="panel-eyebrow">{item.district}, {item.state}</span><h2>{item.title}</h2><p>{item.quantity} {item.unit} · ₹{item.pricePerUnit} / {item.unit}</p><small>Seller: {item.sellerName} · {new Date(item.createdAt).toLocaleDateString()}</small>{item.description && <p>{item.description}</p>}{item.userId === user?.id ? <><button type="button" className="text-button danger-text" onClick={() => void remove(item._id)}>Delete my listing</button><ListingMessages listingId={item._id} /></> : <ListingMessages listingId={item._id} />}</article>)}</div></>
}
function ListingMessages({ listingId }: { listingId: string }) { const [open, setOpen] = useState(false); const [message, setMessage] = useState(''); const [items, setItems] = useState<any[]>([]); const [error, setError] = useState(''); async function refresh() { try { const { data } = await api.get(`/marketplace/listings/${listingId}/messages`); setItems(data.messages); setError('') } catch (cause) { setItems([]); if (cause instanceof Error && !cause.message.includes('start a private thread')) setError(cause.message) } } async function submit(event: FormEvent) { event.preventDefault(); try { await api.post(`/marketplace/listings/${listingId}/messages`, { content: message }); setMessage(''); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not send message.') } } return <div className="listing-messages"><button type="button" className="text-button" onClick={() => { const next = !open; setOpen(next); if (next) void refresh() }}>{open ? 'Hide private messages' : 'Message seller privately'}</button>{open && <><div className="message-thread">{items.map(item => <p key={item._id}><b>{item.senderId?.name || 'Farmer'}:</b> {item.content}</p>)}{!items.length && <small>Start a private thread with the seller. Only the buyer and seller can view it.</small>}</div>{error && <ErrorNotice message={error} />}<form className="comment-form" onSubmit={submit}><input value={message} onChange={event => setMessage(event.target.value)} required maxLength={1200} placeholder="Write a private message" /><button type="submit" aria-label="Send private message"><Send size={14} /></button></form></>}</div> }

function PricePrediction() {
  const today = new Date()
  const defaultTo = dateForInput(today)
  const defaultFrom = dateForInput(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 90))
  const [commodity, setCommodity] = useState('Tomato')
  const [state, setState] = useState('Karnataka')
  const [market, setMarket] = useState('')
  const [from, setFrom] = useState(defaultFrom)
  const [to, setTo] = useState(defaultTo)
  const [commodities, setCommodities] = useState<string[]>([])
  const [rows, setRows] = useState<Array<{ date: string; modalPrice: number | null; market?: string | null }>>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/mandi/commodities').then(({ data }) => { if (active) setCommodities(data.commodities || []) }).catch(() => { /* A typed commodity remains available if suggestions are offline. */ })
    return () => { active = false }
  }, [])

  async function loadHistory(event?: FormEvent) {
    event?.preventDefault()
    setBusy(true); setError('')
    try {
      const { data } = await api.get('/mandi/prices/history', { params: { state, commodity, market: market.trim() || undefined, from: from || undefined, to: to || undefined } })
      setRows(data.data || []); setLoaded(true)
    } catch (cause) {
      setRows([]); setLoaded(true)
      setError(cause instanceof Error ? cause.message : 'Historical mandi prices could not be loaded.')
    } finally { setBusy(false) }
  }

  useEffect(() => { void loadHistory() }, [])

  return <>
    <section className="panel module-card forecast-disabled" role="status"><span className="panel-eyebrow">DATA AVAILABILITY</span><h2>Forecasts are not available yet</h2><p>Price forecasts are disabled until enough verified historical mandi data is available.</p></section>
    <form className="panel module-card filters-form price-history-filters" onSubmit={event => void loadHistory(event)}>
      <label>Commodity<input list="price-history-commodities" value={commodity} onChange={event => setCommodity(event.target.value)} required maxLength={80} /><datalist id="price-history-commodities">{commodities.map(item => <option key={item} value={item} />)}</datalist></label>
      <label>State<select value={state} onChange={event => setState(event.target.value)} required>{indianStatesAndUnionTerritories.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
      <label>Market · optional<input value={market} onChange={event => setMarket(event.target.value)} maxLength={100} placeholder="All markets in this state" /></label>
      <label>From<input type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
      <label>To<input type="date" value={to} min={from || undefined} max={defaultTo} onChange={event => setTo(event.target.value)} /></label>
      <button className="button button-primary" type="submit" disabled={busy || !commodity.trim()}>{busy ? 'Loading history…' : 'Show historical trend'}</button>
    </form>
    {error && <ErrorNotice message={error} />}
    {busy && <p className="source-note" role="status">Loading source-reported historical prices…</p>}
    {!busy && loaded && <MarketTrendChart rows={rows} />}
    <p className="source-note">Historical prices are shown only when returned by the Mandi Price API. This chart contains reported data, not future estimates.</p>
  </>
}

function dateForInput(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }

function Reports() { const [data, setData] = useState<any>(null); const [error, setError] = useState(''); useEffect(() => { api.get('/reports/summary').then(response => setData(response.data)).catch(cause => setError(cause instanceof Error ? cause.message : 'Reports unavailable.')) }, []); return <><div className="metric-grid module-metrics"><Metric title="Saved diagnoses" value={data?.metrics.diagnoses} /><Metric title="Farm records" value={data?.metrics.farms} /><Metric title="Simulated readings" value={data?.metrics.simulatedReadings} /><Metric title="Generated" value={data ? new Date(data.generatedAt).toLocaleDateString() : '—'} /></div>{error && <ErrorNotice message={error} />}<section className="panel module-card"><span className="panel-eyebrow">EXPORT YOUR RECORDS</span><h2>Download a CSV report</h2><p>Exports contain only records saved to your account.</p><div className="export-actions">{(['diagnoses', 'farms', 'iot'] as const).map(type => <a className="button button-quiet" href={`${import.meta.env.VITE_API_BASE_URL || '/api/v1'}/reports/export?type=${type}`} key={type} download>Export {type}</a>)}</div></section></> }

function Notifications() { const [items, setItems] = useState<any[]>([]); const [error, setError] = useState(''); async function refresh() { try { const { data } = await api.get('/notifications'); setItems(data.notifications) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Notifications unavailable.') } } useEffect(() => { void refresh() }, []); async function mark(id: string) { try { await api.patch(`/notifications/${id}/read`); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update notification.') } } return <section className="panel module-card">{error && <ErrorNotice message={error} />}{items.map(item => <article className="record-row" key={item._id}><b>{item.title}</b><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()} · {item.type}</small>{!item.isRead && <button type="button" className="text-button" onClick={() => void mark(item._id)}>Mark as read</button>}</article>)}{!items.length && <EmptyMessage title="No notifications" text="Account updates will appear here when available." />}</section> }

function NoteCard({ title, text }: { title: string; text: string }) { return <aside className="panel module-card module-note"><span className="module-note-icon"><Sprout size={19} /></span><span className="panel-eyebrow">IMPORTANT CONTEXT</span><h2>{title}</h2><p>{text}</p></aside> }
function ResultPanel({ title, warning, items = [] }: { title: string; warning: string; items?: string[] }) { return <section className="panel module-card result-panel"><span className="panel-eyebrow">RESULT</span><h2>{title}</h2><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul><p className="source-note">{warning}</p></section> }
function ErrorNotice({ message }: { message: string }) { return <div className="module-error" role="alert">{message}</div> }
function EmptyPanel({ title, text }: { title: string; text: string }) { return <div className="panel module-card"><EmptyMessage title={title} text={text} /></div> }
function EmptyMessage({ title, text }: { title: string; text: string }) { return <div className="module-empty"><Leaf size={22} /><b>{title}</b><p>{text}</p></div> }
function Metric({ title, value }: { title: string; value?: string | number }) { return <article className="metric-card"><div className="metric-heading">{title}<span className="metric-icon green"><Activity size={16} /></span></div><div className="metric-value">{value ?? '—'}</div><div className="metric-meta">{value === undefined ? 'Loading' : 'From available data'}</div></article> }
function NumberInput({ label, value, onChange, min, max, step = '1', required }: { label: string; value: string; onChange: (value: string) => void; min: number; max: number; step?: string; required?: boolean }) { return <label>{label}<input type="number" value={value} onChange={event => onChange(event.target.value)} min={min} max={max} step={step} required={required} /></label> }
function iconFor(key: AgriModule): ReactNode { if (key === 'weather') return <CloudSun size={17} />; if (key === 'irrigation' || key === 'iot' || key === 'soil') return <Droplets size={17} />; if (key === 'community' || key === 'marketplace') return <Users size={17} />; if (key === 'assistant') return <MessageCircle size={17} />; return <Leaf size={17} /> }

