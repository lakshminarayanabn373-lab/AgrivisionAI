import { Activity, ArrowUpRight, CheckCircle2, ClipboardList, Leaf, LogOut, Menu, Sprout, UserRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '../components/ThemeToggle'
import { AgriGlobe } from '../components/AgriGlobe'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import '../specialist-dashboard.css'
import { useDashboardLanguage } from '../localization/dashboard'

interface Case { id: string; farmer: string; crop: string; disease: string; confidence: number; uncertain: boolean; createdAt: string }
interface Summary { metrics: { cases: number; needsReview: number }; recentCases: Case[] }

export function SpecialistDashboardPage() {
  const { user, logout } = useAuth()
  const { language, chooseLanguage, tr } = useDashboardLanguage(user)
  const navigate = useNavigate()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [error, setError] = useState('')
  const [menu, setMenu] = useState(false)
  useEffect(() => { api.get('/specialist/dashboard').then(({ data }) => setSummary(data)).catch(() => setError('Specialist case data is temporarily unavailable.')) }, [])
  async function signOut() { await logout(); navigate('/', { replace: true }) }
  const initials = user?.name.slice(0, 1).toUpperCase() || 'S'
  return <div className="dashboard-shell specialist-shell">
    <aside className={menu ? 'dash-sidebar mobile-open' : 'dash-sidebar'}>
      <Link to="/" className="brand dash-brand"><span className="brand-mark"><Sprout size={20} /></span><span>agri<span className="brand-light">vision</span><sup>AI</sup></span><button type="button" className="sidebar-close" onClick={event => { event.preventDefault(); setMenu(false) }} aria-label="Close navigation"><X /></button></Link>
      <div className="sidebar-caption">{tr('SPECIALIST WORKSPACE')}</div>
      <nav className="sidebar-links"><Link className="sidebar-link active" to="/specialist"><Activity size={17} /> {tr('Overview')}</Link><a className="sidebar-link" href="#cases" onClick={() => setMenu(false)}><ClipboardList size={17} /> {tr('Recent cases')}</a><a className="sidebar-link" href="#guidance" onClick={() => setMenu(false)}><Leaf size={17} /> {tr('Field guidance')}</a></nav>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-icon"><CheckCircle2 size={17} /></span><b>{tr('Expert review matters')}</b><p>{tr('Use model results as a starting point and add local context before advising farmers.')}</p></div><button type="button" className="sidebar-link signout" onClick={() => void signOut()}><LogOut size={17} /> {tr('Sign out')}</button><div className="profile-mini"><span className="profile-avatar">{initials}</span><span><b>{user?.name}</b><small>{tr('Agriculture specialist')}</small></span></div></div>
    </aside>
    <main className="dash-main"><header className="dash-topbar"><div className="dash-top-left"><button type="button" className="menu-toggle dash-menu" aria-label="Open navigation" onClick={() => setMenu(true)}><Menu /></button><div className="breadcrumb">AgriVision AI <span>/</span> <b>{tr('Specialist workspace')}</b></div></div><div className="topbar-actions"><label className="language-switcher"><span className="sr-only">Dashboard language</span><select value={language} onChange={event => chooseLanguage(event.target.value as 'en' | 'kn')}><option value="en">English</option><option value="kn">ಕನ್ನಡ</option></select></label><span className="phase-badge"><span /> EXPERT REVIEW</span><ThemeToggle className="dashboard-theme-toggle" /><span className="top-avatar">{initials}</span></div></header>
      <div className="dash-content"><div className="dash-welcome"><div><div className="eyebrow">AGRICULTURE SPECIALIST</div><h1>Welcome, <em>{user?.name.split(' ')[0] || 'Specialist'}.</em></h1><p>Review crop health cases and help farmers make informed decisions.</p></div><span className="specialist-globe"><AgriGlobe size="small" /></span><a className="dashboard-action" href="#cases">Review recent cases <ArrowUpRight size={15} /></a></div>
        <div className="phase-notice"><span className="notice-icon"><Leaf size={18} /></span><div><b>Support farmers with context.</b><p>AI predictions can be uncertain. Check symptoms, growing conditions, and local guidance before recommending action.</p></div></div>
        {error && <div className="summary-error" role="status">{error}</div>}
        <section className="metric-grid"><Metric icon={<ClipboardList size={17} />} label="Crop diagnoses" value={summary?.metrics.cases} detail="Cases submitted by farmers" /><Metric icon={<Activity size={17} />} label="Flagged for review" value={summary?.metrics.needsReview} detail="Predictions marked uncertain" /><Metric icon={<UserRound size={17} />} label="Your role" value="Expert" detail="Agriculture specialist access" /><Metric icon={<CheckCircle2 size={17} />} label="Review approach" value="Human-led" detail="AI supports your expertise" /></section>
        <section className="panel specialist-cases" id="cases"><div className="panel-heading"><div><span className="panel-eyebrow">FARMER SUBMISSIONS</span><h2>Recent crop health cases</h2></div><span className="trend-tag"><Activity size={14} /> Latest first</span></div><p className="chart-copy">Recent diagnosis records shared across AgriVision.</p>{summary?.recentCases.length ? <div className="case-list">{summary.recentCases.map(item => <article className="case-row" key={item.id}><span className="case-leaf"><Leaf size={17} /></span><span className="case-main"><b>{item.crop} · {item.disease}</b><small><UserRound size={12} /> {item.farmer} <span>·</span> {new Date(item.createdAt).toLocaleDateString()}</small></span><span className={item.uncertain ? 'case-status needs-review' : 'case-status'}>{item.uncertain ? 'Needs review' : `${Math.round(item.confidence * 100)}% confidence`}</span></article>)}</div> : <div className="specialist-empty"><ClipboardList size={24} /><b>{error ? 'Cases could not be loaded' : 'No crop cases yet'}</b><p>New farmer submissions will appear here.</p></div>}</section>
        <section className="panel specialist-guidance" id="guidance"><span className="next-sprout"><Sprout size={20} /></span><span className="panel-eyebrow">FIELD GUIDANCE</span><h2>Pair AI signals with local knowledge.</h2><p>Diagnosis history helps identify patterns. Validate symptoms and conditions with the farmer before suggesting treatment.</p><Link to="/features" className="next-link">Review platform principles <ArrowUpRight size={14} /></Link></section>
        <footer className="dash-footer"><span>AgriVision AI <i>·</i> Supporting expert-led agriculture.</span><Link to="/about">About the project <ArrowUpRight size={13} /></Link></footer>
      </div>
    </main>
  </div>
}
function Metric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: number | string | undefined; detail: string }) { return <article className="metric-card"><div className="metric-heading">{label}<span className="metric-icon green">{icon}</span></div><div className="metric-value">{value === undefined ? '—' : typeof value === 'number' ? new Intl.NumberFormat('en-IN').format(value) : value}</div><div className="metric-meta">{detail}</div></article> }
