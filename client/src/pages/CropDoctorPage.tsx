import { Activity, AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Clock3, FileImage, Leaf, LoaderCircle, RotateCcw, ShieldAlert, Sprout, UploadCloud, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { ThemeToggle } from '../components/ThemeToggle'
import '../crop-doctor.css'

interface Diagnosis {
  id: string
  imageUrl: string
  crop: string
  disease: string
  confidence: number
  uncertain: boolean
  severity: 'not_assessed'
  symptoms: string[]
  causes: string[]
  treatment: string[]
  prevention: string[]
  modelVersion: string
  createdAt: string
}
interface HistoryResult { diagnoses: Diagnosis[]; total: number }

const MAX_IMAGE_BYTES = 8 * 1024 * 1024
const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp']
const dateLabel = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

export function CropDoctorPage() {
  const { user } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null)
  const [history, setHistory] = useState<Diagnosis[]>([])
  const [historyTotal, setHistoryTotal] = useState(0)
  const [modelReady, setModelReady] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const loadHistory = useCallback(async () => {
    try { const { data } = await api.get<HistoryResult>('/crop-disease/history?limit=8'); setHistory(data.diagnoses); setHistoryTotal(data.total) }
    catch { /* The upload and model status remain usable if history is temporarily unavailable. */ }
  }, [])

  useEffect(() => {
    api.get('/crop-disease/model-status').then(({ data }) => setModelReady(data.available === true)).catch(() => setModelReady(false))
    void loadHistory()
  }, [loadHistory])

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function chooseImage(selected: File | undefined) {
    setError('')
    if (!selected) return
    if (!acceptedTypes.includes(selected.type)) { setError('Choose a JPEG, PNG, or WebP image.'); return }
    if (selected.size > MAX_IMAGE_BYTES) { setError('Choose an image smaller than 8 MB.'); return }
    setFile(selected)
    setPreview(URL.createObjectURL(selected))
    setDiagnosis(null)
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) { chooseImage(event.target.files?.[0]); event.target.value = '' }
  function onDrop(event: DragEvent<HTMLDivElement>) { event.preventDefault(); setDragging(false); chooseImage(event.dataTransfer.files[0]) }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!file || loading) return
    setLoading(true); setError(''); setDiagnosis(null)
    const body = new FormData()
    body.append('image', file)
    try {
      const { data } = await api.post<{ diagnosis: Diagnosis; disclaimer: string }>('/crop-disease/predict', body, { headers: { 'Content-Type': 'multipart/form-data' } })
      setDiagnosis(data.diagnosis)
      await loadHistory()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not analyze this image. Please try again.') }
    finally { setLoading(false) }
  }

  async function openHistory(item: Diagnosis) {
    setError('')
    try {
      const { data } = await api.get<{ diagnosis: Diagnosis }>(`/crop-disease/${item.id}`)
      setDiagnosis(data.diagnosis); setFile(null); setPreview('')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not open this diagnosis.') }
  }

  return <main className="doctor-page">
    <header className="doctor-topbar"><Link to="/dashboard" className="doctor-brand"><span className="doctor-brand-mark"><Sprout size={19} /></span><span>agri<span>vision</span><sup>AI</sup></span></Link><div className="doctor-top-actions"><span className="doctor-breadcrumb">Farmer workspace <i>/</i> <b>AI Crop Doctor</b></span><ThemeToggle className="doctor-theme-toggle" /><Link to="/dashboard" className="doctor-back"><ArrowLeft size={15} /> Dashboard</Link><span className="doctor-user" aria-label={`Signed in as ${user?.name}`}>{user?.name.slice(0, 1).toUpperCase()}</span></div></header>
    <div className="doctor-content">
      <section className="doctor-heading"><div><div className="doctor-eyebrow"><span /> PHASE 2 · CROP HEALTH</div><h1>A second set of <em>eyes.</em></h1><p>Upload a clear leaf photo to get an experimental PlantVillage model prediction and practical next steps.</p></div><div className={`model-status ${modelReady === true ? 'ready' : modelReady === false ? 'offline' : ''}`}><span />{modelReady === true ? 'Model ready' : modelReady === false ? 'Model unavailable' : 'Checking model'}</div></section>

      <div className="doctor-notice"><ShieldAlert size={19} /><div><b>Experimental model · field accuracy is limited</b><p>The publisher reports 16% top-one accuracy on a small 25-image real-world sample. PlantVillage results may not transfer to field photos. Treat this as a starting point, not a diagnosis; confirm important decisions with a local agricultural expert.</p><a href="https://huggingface.co/neghani/plantvillage-mobilenetv2" target="_blank" rel="noreferrer">Model details and evaluation <ArrowRight size={13} /></a></div></div>

      <div className="doctor-grid">
        <section className="doctor-card upload-card"><div className="doctor-card-heading"><div><span className="doctor-kicker">NEW ANALYSIS</span><h2>Upload a leaf photo</h2></div><span className="upload-step">01 <i /> 02</span></div>
          <form onSubmit={submit}>
            <div className={`upload-zone${dragging ? ' is-dragging' : ''}${preview ? ' has-preview' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
              {preview ? <><img className="upload-preview" src={preview} alt="Selected plant leaf preview" /><div className="preview-overlay"><span><FileImage size={15} /> {file?.name}</span><button type="button" onClick={() => { setFile(null); setPreview(''); setDiagnosis(null) }} aria-label="Remove selected image"><X size={16} /></button></div></> : <div className="upload-empty"><span className="upload-icon"><UploadCloud size={23} /></span><b>Drop a leaf photo here</b><span>or browse from your device</span><button type="button" className="browse-button" onClick={() => inputRef.current?.click()}>Choose image <ArrowRight size={14} /></button><small>JPEG, PNG, or WebP · Up to 8 MB</small></div>}
              <input ref={inputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={onFileChange} aria-label="Choose a crop leaf image" />
            </div>
            <div className="upload-photo-tip"><Leaf size={14} /><span>For a clearer result, photograph one leaf in natural light with the affected area in focus.</span></div>
            {error && <div className="doctor-error" role="alert"><AlertTriangle size={15} /> {error}</div>}
            <button className="analyze-button" type="submit" disabled={!file || loading || modelReady === false}>{loading ? <><LoaderCircle size={16} className="spin" /> Analyzing image…</> : <>Analyze leaf <ArrowRight size={16} /></>}</button>
            {modelReady === false && <p className="offline-copy">Start the FastAPI service and make sure it can load the model to enable analysis.</p>}
          </form>
        </section>

        <section className="doctor-card result-card"><div className="doctor-card-heading"><div><span className="doctor-kicker">MODEL OUTPUT</span><h2>{diagnosis ? 'Prediction summary' : 'Your result will appear here'}</h2></div><span className="result-heading-icon"><Activity size={17} /></span></div>
          {diagnosis ? <div className="result-body">
            <div className="result-identity"><span className="result-crop-icon"><Leaf size={19} /></span><div><span>Predicted class</span><h3>{diagnosis.crop} <i>/</i> {diagnosis.disease}</h3><small>Severity was not assessed by this model.</small></div></div>
            {diagnosis.uncertain && <div className="uncertain-warning"><AlertTriangle size={16} /><span><b>Low-confidence result</b><small>The model is unsure. Try a clearer photo and seek expert confirmation.</small></span></div>}
            <div className="confidence-row"><span>Model class score</span><b>{Math.round(diagnosis.confidence * 100)}%</b></div><div className="confidence-track"><span style={{ width: `${Math.round(diagnosis.confidence * 100)}%` }} /></div><p className="confidence-caption">This score is the model’s output; it is not a measure of field accuracy.</p>
            <div className="result-sections"><ResultList title="What to check" items={diagnosis.symptoms} /><ResultList title="Possible cause" items={diagnosis.causes} /><ResultList title="General next steps" items={diagnosis.treatment} /><ResultList title="Prevention" items={diagnosis.prevention} /></div>
            <div className="result-foot"><Clock3 size={13} /> {dateLabel(diagnosis.createdAt)} <span>·</span> {diagnosis.modelVersion}</div>
            <p className="result-disclaimer">AI crop-class predictions can be wrong. Do not use this output alone to choose or apply pesticides.</p>
          </div> : <div className="result-empty"><span className="result-empty-icon"><Leaf size={22} /></span><b>No image analyzed yet</b><p>Choose a crop photo to see the model’s prediction and general guidance.</p><div className="empty-lines"><i /><i /><i /></div></div>}
        </section>
      </div>

      <section className="doctor-card history-card"><div className="doctor-card-heading"><div><span className="doctor-kicker">YOUR RECORDS</span><h2>Recent diagnoses</h2></div><span className="history-count">{historyTotal} {historyTotal === 1 ? 'record' : 'records'}</span></div>
        {history.length ? <div className="history-list">{history.map(item => <button type="button" className={`history-item${diagnosis?.id === item.id ? ' current' : ''}`} key={item.id} onClick={() => void openHistory(item)}><img src={item.imageUrl} alt="" /><span className="history-title"><b>{item.crop} <i>/</i> {item.disease}</b><small>{dateLabel(item.createdAt)}</small></span><span className={`history-confidence${item.uncertain ? ' low' : ''}`}>{Math.round(item.confidence * 100)}%<small>score</small></span><ArrowRight size={15} /></button>)}</div> : <div className="history-empty"><CheckCircle2 size={16} /> Your saved diagnoses will appear here.</div>}
      </section>
      <footer className="doctor-footer"><span>AgriVision AI <i>·</i> Experimental crop guidance</span><Link to="/dashboard"><RotateCcw size={12} /> Back to overview</Link></footer>
    </div>
  </main>
}

function ResultList({ title, items }: { title: string; items: string[] }) { return <section className="result-list"><h4>{title}</h4><ul>{items.map(item => <li key={item}>{item}</li>)}</ul></section> }
