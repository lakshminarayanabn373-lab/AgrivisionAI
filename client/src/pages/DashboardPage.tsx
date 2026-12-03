import { Activity, ArrowRight, ArrowUpRight, Bell, BookOpen, ChevronDown, CloudSun, Droplets, Leaf, LogOut, Menu, ShieldCheck, Sprout, Users, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import '../dashboard-workspace.css'
import { useDashboardLanguage } from '../localization/dashboard'
import { WorkspaceSearch } from '../components/WorkspaceSearch'

type ActivityDay = { date: string; day: string; count: number }
type DashboardSummary = {
  metrics?: { diagnoses?: number; farms?: number; farmers?: number; suspended?: number; posts?: number; aiQueries?: number }
  diagnosisActivity?: ActivityDay[]
}

export function DashboardPage({ admin = false }: { admin?: boolean }) {
  const { user, logout } = useAuth()
  const { language, chooseLanguage, tr } = useDashboardLanguage(user)
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const [showNotice, setShowNotice] = useState(true)
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loadError, setLoadError] = useState('')
  const firstName = user?.name.split(' ')[0] || (admin ? 'Admin' : 'Farmer')

  useEffect(() => {
    let active = true
    api.get(admin ? '/admin/dashboard' : '/dashboard/summary')
      .then(({ data }) => { if (active) setSummary(data) })
      .catch(() => { if (active) setLoadError('Dashboard data is temporarily unavailable. You can still open your tools.') })
    return () => { active = false }
  }, [admin])

  async function signOut() { await logout(); navigate('/', { replace: true }) }
  const activity = summary?.diagnosisActivity || []
  const chartData = activity.map(item => ({ day: item.day, count: item.count }))
  const formatNumber = (value: number | undefined) => value === undefined ? '—' : new Intl.NumberFormat('en-IN').format(value)

  const farmerNavigation = [
    { label: 'Crop care', to: '/crop-doctor', icon: Leaf },
    { label: 'Weather', to: '/tools/weather', icon: CloudSun },
    { label: 'Water & irrigation', to: '/tools/irrigation', icon: Droplets },
    { label: 'Mandi prices', to: '/tools/market', icon: Activity },
    { label: 'Farm records', to: '/tools/farms', icon: Sprout },
  ]
  const adminNavigation = [
    { label: 'People', to: '/admin/users', icon: Users },
    { label: 'Diagnosis review', to: '/admin/review', icon: Leaf },
    { label: 'Community moderation', to: '/admin/community', icon: ShieldCheck },
    { label: 'Scheme information', to: '/admin/schemes', icon: BookOpen },
    { label: 'Crop information', to: '/admin/crops', icon: Sprout },
    { label: 'Platform activity', to: '/admin/activity', icon: Activity },
    { label: 'Reports', to: '/admin/reports', icon: ArrowUpRight },
  ]
  const navigation = admin ? adminNavigation : farmerNavigation

  return <div className="dashboard-shell">
    <aside className={menu ? 'dash-sidebar mobile-open' : 'dash-sidebar'}>
      <Link to="/" className="brand dash-brand"><span className="brand-mark"><Sprout size={20} /></span><span>agri<span className="brand-light">vision</span><sup>AI</sup></span><button type="button" className="sidebar-close" onClick={event => { event.preventDefault(); setMenu(false) }} aria-label="Close navigation"><X /></button></Link>
      <div className="sidebar-caption">{tr('WORKSPACE')}</div>
      <nav className="sidebar-links">
        <Link className="sidebar-link active" to={admin ? '/admin' : '/dashboard'} onClick={() => setMenu(false)}><Activity size={17} /> {tr('Overview')}</Link>
        {navigation.map(({ label, to, icon: Icon }) => <Link className="sidebar-link" key={label} to={to} onClick={() => setMenu(false)}><Icon size={17} /> {tr(label)}<ArrowUpRight className="sidebar-nav-arrow" size={13} /></Link>)}
        {!admin && <Link className="sidebar-link" to="/tools/assistant" onClick={() => setMenu(false)}><BookOpen size={17} /> {tr('AI assistant')}<ArrowUpRight className="sidebar-nav-arrow" size={13} /></Link>}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><span className="help-icon"><BookOpen size={17} /></span><b>{admin ? 'Platform status' : 'A note for today'}</b><p>{admin ? 'Review activity and support a healthy farming community.' : 'Start with the information you have. AgriVision will grow with you.'}</p></div>
        <button type="button" className="sidebar-link signout" onClick={() => void signOut()}><LogOut size={17} /> {tr('Sign out')}</button>
        <div className="profile-mini"><span className="profile-avatar">{firstName.slice(0, 1).toUpperCase()}</span><span><b>{user?.name}</b><small>{tr(admin ? 'Administrator' : 'Farmer account')}</small></span><ChevronDown size={15} /></div>
      </div>
    </aside>

    <main className="dash-main">
      <header className="dash-topbar"><div className="dash-top-left"><button type="button" className="menu-toggle dash-menu" aria-label={tr('Open navigation')} onClick={() => setMenu(true)}><Menu /></button><div className="breadcrumb">{tr('Workspace')} <span>/</span> <b>{tr(admin ? 'Admin overview' : 'Overview')}</b></div></div><div className="topbar-actions"><label className="language-switcher"><span className="sr-only">Dashboard language</span><select value={language} onChange={event => chooseLanguage(event.target.value as 'en' | 'kn')}><option value="en">English</option><option value="kn">ಕನ್ನಡ</option></select></label><WorkspaceSearch admin={admin} translate={tr} />{admin ? <button type="button" className="icon-button" aria-label={tr('Notifications')}><Bell size={18} /></button> : <Link to="/tools/notifications" className="icon-button" aria-label={tr('Notifications')}><Bell size={18} /></Link>}<span className="topbar-divider" /><span className="top-avatar">{firstName.slice(0, 1).toUpperCase()}</span></div></header>

      <div className="dash-content">
        <div className="dash-welcome"><div><div className="eyebrow">{tr(admin ? 'PLATFORM OVERVIEW' : 'YOUR FARM, AT A GLANCE')}</div><h1>{admin ? <>{tr('A clear view of')} <em>AgriVision.</em></> : <>{tr('A good day to grow,')} <em>{firstName}.</em></>}</h1><p>{tr(admin ? 'Monitor accounts, crop diagnoses, and community activity.' : 'A little clarity for the work ahead.')}</p></div><span className="date-filter">{tr('Last 7 days')} <ChevronDown size={15} /></span></div>

        {showNotice && <div className="phase-notice"><span className="notice-icon"><Sprout size={18} /></span><div><b>{admin ? 'Your platform workspace is ready.' : 'Your workspace is taking root.'}</b><p>{admin ? 'Use the review tools to keep AgriVision useful and safe for its farming community.' : 'Your dashboard, crop guidance, weather, and farm tools are ready to explore.'}</p></div><button type="button" aria-label="Dismiss message" onClick={() => setShowNotice(false)}><X size={17} /></button></div>}
        {loadError && <div className="dashboard-load-error" role="status">{loadError}</div>}

        <section className="metric-grid">
          {admin ? <>
            <Metric label="Registered farmers" value={formatNumber(summary?.metrics?.farmers)} detail="Active farmer accounts" icon={<Users size={17} />} tone="green" />
            <Metric label="Crop diagnoses" value={formatNumber(summary?.metrics?.diagnoses)} detail="All submitted diagnoses" icon={<Leaf size={17} />} tone="yellow" />
            <Metric label="Community posts" value={formatNumber(summary?.metrics?.posts)} detail="Published discussions" icon={<BookOpen size={17} />} tone="blue" />
            <Metric label="AI questions" value={formatNumber(summary?.metrics?.aiQueries)} detail="Questions in assistant chats" icon={<Activity size={17} />} tone="aqua" />
          </> : <>
            <Metric label="Your growing space" value={formatNumber(summary?.metrics?.farms)} detail="Farm records in your workspace" icon={<Sprout size={17} />} tone="green" />
            <Metric label="Crop health" value={formatNumber(summary?.metrics?.diagnoses)} detail="Saved Crop Doctor diagnoses" icon={<Leaf size={17} />} tone="yellow" />
            <Metric label="Weather outlook" value="Available" detail="Live local forecast" icon={<CloudSun size={17} />} tone="blue" />
            <Metric label="Water & soil" value="Available" detail="Irrigation and soil tools" icon={<Droplets size={17} />} tone="aqua" />
          </>}
        </section>

        <section className="dash-panels">
          <article className="panel chart-panel"><div className="panel-heading"><div><span className="panel-eyebrow">{admin ? 'PLATFORM ACTIVITY' : 'YOUR SEASON'}</span><h2>{admin ? 'Crop diagnoses this week' : 'Your crop diagnoses'}</h2></div><span className="trend-tag"><Activity size={14} /> Last 7 days</span></div><div className="chart-copy">Daily saved crop diagnosis activity.</div><div className="chart-area">{chartData.length > 0 ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 8, left: -28, bottom: 0 }}><defs><linearGradient id="seasonFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5b966e" stopOpacity={0.18} /><stop offset="100%" stopColor="#5b966e" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf0e9" strokeDasharray="3 5" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#9aa098', fontSize: 11 }} dy={9} /><Tooltip contentStyle={{ border: '1px solid #e8ece4', borderRadius: 10, fontSize: 12 }} formatter={(value) => [value, 'Diagnoses']} /><Area type="monotone" dataKey="count" stroke="#518263" strokeWidth={2.4} fill="url(#seasonFill)" dot={false} activeDot={{ r: 4, fill: '#518263' }} /></AreaChart></ResponsiveContainer> : <div className="chart-loading">{loadError ? 'Activity data is unavailable.' : 'Loading your recent activity…'}</div>}</div><div className="chart-foot"><span><i /> Saved diagnoses</span><span>Updated from your account</span></div></article>

          <article className="panel weather-panel"><div className="panel-heading"><div><span className="panel-eyebrow">LOCAL CONDITIONS</span><h2>Weather outlook</h2></div><CloudSun className="weather-large" size={22} /></div><div className="weather-empty"><span className="weather-sun"><CloudSun size={25} /></span><b>Plan around local weather</b><p>Choose a village, town, or district to see the live seven-day forecast.</p><Link to="/tools/weather" className="dashboard-panel-link">Open weather tools <ArrowUpRight size={13} /></Link></div><Link to="/tools/weather" className="panel-bottom-note"><span className="location-pin" /> Check your local forecast <ArrowRight size={14} /></Link></article>
        </section>

        <div className="dash-bottom-row"><section className="panel quick-panel"><div className="panel-heading"><div><span className="panel-eyebrow">{admin ? 'ADMIN TOOLKIT' : 'YOUR TOOLKIT'}</span><h2>{admin ? 'Manage your platform' : 'What you can explore'}</h2></div><span className="muted-label">{admin ? 'ADMIN WORKSPACE' : 'FARMER WORKSPACE'}</span></div><div className="quick-links">
          {admin ? <><QuickLink to="/admin/users" icon={<Users size={17} />} title="User management" detail="Manage accounts and roles" /><QuickLink to="/admin/review" icon={<Leaf size={17} />} title="Diagnosis review" detail="Review farmer submissions" /><QuickLink to="/admin/community" icon={<ShieldCheck size={17} />} title="Community moderation" detail="Review published discussions" /><QuickLink to="/admin/schemes" icon={<BookOpen size={17} />} title="Scheme management" detail="Maintain official scheme info" /><QuickLink to="/admin/crops" icon={<Sprout size={17} />} title="Crop information" detail="Manage crop references" /><QuickLink to="/admin/activity" icon={<Activity size={17} />} title="Platform activity" detail="Review audited admin actions" /><QuickLink to="/admin/reports" icon={<ArrowUpRight size={17} />} title="Reports and analytics" detail="See platform totals" /></> : <><QuickLink to="/crop-doctor" icon={<Leaf size={17} />} title="AI Crop Doctor" detail="Analyze a leaf photo" /><QuickLink to="/tools/assistant" icon={<BookOpen size={17} />} title="Agriculture assistant" detail="Ask a farming question" /><QuickLink to="/tools/market" icon={<Activity size={17} />} title="Mandi prices" detail="Search market prices" /><QuickLink to="/tools/farms" icon={<Sprout size={17} />} title="Farm management" detail="Keep farm records" /></>}
        </div></section><section className="panel next-panel"><span className="next-sprout"><Sprout size={20} /></span><span className="panel-eyebrow">{admin ? 'COMMUNITY CARE' : 'A PRACTICAL NEXT STEP'}</span><h2>{admin ? 'Support trusted guidance.' : 'Start with a field observation.'}</h2><p>{admin ? 'Review uncertain diagnoses and keep community discussions helpful.' : 'Upload a clear leaf photo and review the model result alongside local expertise.'}</p><Link to={admin ? '/admin/review' : '/crop-doctor'} className="dashboard-next-link">{admin ? 'Review diagnoses' : 'Open Crop Doctor'} <ArrowUpRight size={14} /></Link></section></div>
        <footer className="dash-footer"><span>AgriVision AI <i>·</i> Rooted in care. Growing with you.</span><Link to="/about">About AgriVision <ArrowUpRight size={13} /></Link></footer>
      </div>
    </main>
  </div>
}

function Metric({ label, value, detail, icon, tone }: { label: string; value: string; detail: string; icon: React.ReactNode; tone: 'green' | 'yellow' | 'blue' | 'aqua' }) {
  return <article className="metric-card"><div className="metric-heading">{label}<span className={`metric-icon ${tone}`}>{icon}</span></div><div className="metric-value">{value}</div><div className="metric-meta">{detail}</div></article>
}

function QuickLink({ to, icon, title, detail }: { to: string; icon: React.ReactNode; title: string; detail: string }) {
  return <Link to={to}><span className="quick-icon">{icon}</span><span><b>{title}</b><small>{detail}</small></span><ArrowUpRight size={16} /></Link>
}
