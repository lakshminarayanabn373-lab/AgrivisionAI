import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Pencil, Plus, Sprout } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { ThemeToggle } from '../components/ThemeToggle'
import { AgriGlobe } from '../components/AgriGlobe'
import { indianStatesAndUnionTerritories } from '../services/indiaStates'
import '../agri-modules.css'
import '../admin-management.css'

type View = 'users' | 'review' | 'community' | 'schemes' | 'crops' | 'activity' | 'reports'
type CatalogEntry = { id: string; title: string; category: string; summary: string; officialUrl?: string; source?: string; level?: string; state?: string; status: 'active' | 'archived'; builtIn?: boolean; updatedAt?: string | null }
const titles: Record<View, string> = { users: 'User management', review: 'Diagnosis review', community: 'Community moderation', schemes: 'Scheme management', crops: 'Crop information', activity: 'Platform activity', reports: 'Reports and analytics' }
const adminLinks: Array<[View, string]> = [['users', 'Users'], ['review', 'Diagnoses'], ['community', 'Community'], ['schemes', 'Schemes'], ['crops', 'Crop information'], ['activity', 'Activity log'], ['reports', 'Reports']]

export function AdminManagementPage({ view }: { view: View }) {
  const [data, setData] = useState<any[]>([])
  const [report, setReport] = useState<Record<string, number | string> | null>(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [formBusy, setFormBusy] = useState(false)
  const [editing, setEditing] = useState<CatalogEntry | null>(null)
  const blankForm = { title: '', category: '', summary: '', officialUrl: '', source: '', level: 'Central', state: '' }
  const [form, setForm] = useState(blankForm)

  async function refresh() {
    setError('')
    try {
      if (view === 'reports') { const { data: result } = await api.get('/admin/reports'); setReport(result); return }
      const path = view === 'users' ? '/admin/users' : view === 'review' ? '/admin/diagnoses' : view === 'community' ? '/admin/community/posts' : view === 'activity' ? '/admin/activity' : `/admin/catalog?type=${view === 'schemes' ? 'scheme' : 'crop'}`
      const { data: result } = await api.get(path)
      setData(result.users || result.diagnoses || result.posts || result.activity || result.entries || [])
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Admin data could not be loaded.') }
  }
  useEffect(() => { setData([]); setReport(null); setEditing(null); setForm(blankForm); void refresh() }, [view])

  async function toggleUser(user: any) {
    setBusyId(user._id)
    try { await api.patch(`/admin/users/${user._id}/status`, { status: user.status === 'active' ? 'suspended' : 'active' }); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update account.') }
    finally { setBusyId('') }
  }
  async function moderate(post: any) {
    setBusyId(post._id)
    try { await api.patch(`/admin/community/posts/${post._id}/moderate`, { status: post.status === 'hidden' ? 'published' : 'hidden' }); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not moderate post.') }
    finally { setBusyId('') }
  }
  function editEntry(entry: CatalogEntry) {
    setEditing(entry); setForm({ title: entry.title, category: entry.category, summary: entry.summary, officialUrl: entry.officialUrl || '', source: entry.source || '', level: entry.level || 'Central', state: entry.state || '' })
    document.querySelector('.admin-catalog-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  async function saveCatalogEntry(event: FormEvent) {
    event.preventDefault(); setFormBusy(true); setError('')
    const type = view === 'schemes' ? 'scheme' : 'crop'
    const payload = { ...form, officialUrl: form.officialUrl || undefined, source: form.source || undefined }
    try {
      if (editing) await api.patch(`/admin/catalog/${type}/${editing.id}`, payload)
      else await api.post('/admin/catalog', { ...payload, type })
      setEditing(null); setForm(blankForm); await refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save catalog entry.') }
    finally { setFormBusy(false) }
  }
  async function toggleEntry(entry: CatalogEntry) {
    setBusyId(entry.id); setError('')
    const type = view === 'schemes' ? 'scheme' : 'crop'
    try { await api.patch(`/admin/catalog/${type}/${entry.id}`, { status: entry.status === 'active' ? 'archived' : 'active' }); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update catalog entry.') }
    finally { setBusyId('') }
  }

  return <div className="admin-management">
    <header className="dash-topbar"><div className="breadcrumb"><Link to="/admin">AgriVision AI</Link> <span>/</span> <b>{titles[view]}</b></div><div className="topbar-actions"><ThemeToggle className="dashboard-theme-toggle" /><span className="phase-badge"><span /> ADMIN ONLY</span></div></header>
    <div className="dash-content agri-module-content">
      <Link to="/admin" className="module-back"><ArrowLeft size={14} /> Platform overview</Link>
      <nav className="admin-module-nav" aria-label="Admin modules">{adminLinks.map(([key, label]) => <Link key={key} to={key === 'users' ? '/admin/users' : key === 'review' ? '/admin/review' : key === 'community' ? '/admin/community' : `/admin/${key}`} className={view === key ? 'active' : ''}>{label}</Link>)}</nav>
      <div className="module-intro"><div><div className="eyebrow">ADMINISTRATION · ACCESS CONTROLLED</div><h1>{titles[view]}</h1><p>Changes are checked on the server and important actions are recorded in the audit log.</p></div><span className="module-visual"><AgriGlobe size="small" /></span></div>
      {error && <div className="module-error" role="alert">{error}</div>}

      {view === 'users' && <div className="panel module-card table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead><tbody>{data.map(user => <tr key={user._id}><td>{user.name}</td><td>{user.email}</td><td>{user.role}</td><td>{user.status}</td><td>{new Date(user.createdAt).toLocaleDateString()}</td><td><button type="button" className="text-button" disabled={busyId === user._id} onClick={() => void toggleUser(user)}>{user.status === 'active' ? 'Suspend' : 'Activate'}</button></td></tr>)}</tbody></table>{!data.length && <p className="source-note">No user accounts found.</p>}</div>}

      {view === 'review' && <div className="panel module-card table-scroll"><table><thead><tr><th>Farmer</th><th>Crop</th><th>Model result</th><th>Confidence</th><th>Review status</th><th>Date</th></tr></thead><tbody>{data.map(item => <tr key={item.id}><td>{item.user?.name || '—'}</td><td>{item.crop}</td><td>{item.disease}</td><td>{Math.round(item.confidence * 100)}%</td><td>{item.uncertain ? 'Uncertain' : 'Model result only'}</td><td>{new Date(item.createdAt).toLocaleString()}</td></tr>)}</tbody></table>{!data.length && <p className="source-note">No saved diagnoses yet.</p>}</div>}

      {view === 'community' && <div className="admin-post-list">{data.map(post => <article className="panel module-card" key={post._id}><div className="panel-heading"><div><span className="panel-eyebrow">{post.category} · {post.authorName}</span><h2>{post.title}</h2></div><span className="trend-tag">{post.status}</span></div><p>{post.content}</p><button type="button" className="button button-quiet" disabled={busyId === post._id} onClick={() => void moderate(post)}>{post.status === 'hidden' ? <><Eye size={14} /> Restore post</> : <><EyeOff size={14} /> Hide post</>}</button></article>)}{!data.length && <p className="source-note">No posts to moderate.</p>}</div>}

      {(view === 'schemes' || view === 'crops') && <div className="admin-catalog-layout"><form className="panel module-card data-form admin-catalog-form" onSubmit={saveCatalogEntry}><div className="panel-heading"><div><span className="panel-eyebrow">{view === 'schemes' ? 'OFFICIAL PROGRAM INFORMATION' : 'CROP KNOWLEDGE BASE'}</span><h2>{editing ? 'Edit information' : `Add ${view === 'schemes' ? 'scheme' : 'crop'} information`}</h2></div><Sprout size={19} /></div><label>Title<input required minLength={2} maxLength={120} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} /></label>{view === 'schemes' && <><label>Government level<select value={form.level} onChange={event => setForm({ ...form, level: event.target.value, state: event.target.value === 'Central' ? '' : form.state })}><option>Central</option><option>State</option></select></label>{form.level === 'State' && <label>State<select value={form.state} onChange={event => setForm({ ...form, state: event.target.value })} required><option value="">Choose state</option>{indianStatesAndUnionTerritories.map(item => <option key={item} value={item}>{item}</option>)}</select></label>}</>}<label>Category<input required minLength={2} maxLength={80} value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} placeholder={view === 'schemes' ? 'e.g. Crop insurance' : 'e.g. Cereal'} /></label><label>Summary<textarea required minLength={5} maxLength={2000} value={form.summary} onChange={event => setForm({ ...form, summary: event.target.value })} /></label><label>Official source URL<input type="url" maxLength={1000} value={form.officialUrl} onChange={event => setForm({ ...form, officialUrl: event.target.value })} placeholder="https://…" /></label><label>Source / attribution<input maxLength={160} value={form.source} onChange={event => setForm({ ...form, source: event.target.value })} /></label><div className="catalog-form-actions"><button className="button button-primary" disabled={formBusy}>{formBusy ? 'Saving…' : editing ? 'Save changes' : <><Plus size={15} /> Add information</>}</button>{editing && <button type="button" className="button button-quiet" onClick={() => { setEditing(null); setForm(blankForm) }}>Cancel</button>}</div></form>
        <div className="admin-catalog-list">{data.map((entry: CatalogEntry) => <article className="panel module-card" key={entry.id}><div className="panel-heading"><div><span className="panel-eyebrow">{entry.level && <>{entry.level}{entry.state ? ' � ' + entry.state : ''} � </>}{entry.category} {entry.builtIn ? '· OFFICIAL STARTER ENTRY' : ''}</span><h2>{entry.title}</h2></div><span className="trend-tag">{entry.status}</span></div><p>{entry.summary}</p>{entry.officialUrl && <a className="module-link" href={entry.officialUrl} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={13} /></a>}<div className="catalog-item-actions"><button type="button" className="text-button" onClick={() => editEntry(entry)}><Pencil size={13} /> Edit</button><button type="button" className="text-button" disabled={busyId === entry.id} onClick={() => void toggleEntry(entry)}>{entry.status === 'active' ? <><EyeOff size={13} /> Archive</> : <><Eye size={13} /> Restore</>}</button></div></article>)}{!data.length && <div className="panel module-card"><p>No information entries yet. Use the form to add the first one.</p></div>}</div>
      </div>}

      {view === 'activity' && <div className="panel module-card table-scroll"><table><thead><tr><th>Time</th><th>Administrator</th><th>Action</th><th>Record</th><th>Details</th></tr></thead><tbody>{data.map(item => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString()}</td><td>{item.actor?.name || 'Admin'}</td><td>{item.action}</td><td>{item.entityType} · {item.entityId}</td><td>{Object.entries(item.details || {}).map(([key, value]) => `${key}: ${String(value)}`).join(' · ') || '—'}</td></tr>)}</tbody></table>{!data.length && <p className="source-note">No administrator actions have been recorded yet.</p>}</div>}

      {view === 'reports' && <div className="admin-report-grid">{report ? Object.entries(report).filter(([key]) => key !== 'generatedAt').map(([key, value]) => <article className="metric-card" key={key}><div className="metric-heading">{key.replace(/[A-Z]/g, letter => ` ${letter.toLowerCase()}`)}</div><div className="metric-value">{typeof value === 'number' ? new Intl.NumberFormat('en-IN').format(value) : value}</div><div className="metric-meta">Platform total</div></article>) : <p className="source-note">Loading report totals…</p>}</div>}

      <footer className="dash-footer"><span>Important admin actions are retained in the audit log.</span><Link to="/admin">Back to overview <ArrowUpRight size={13} /></Link></footer>
    </div>
  </div>
}
