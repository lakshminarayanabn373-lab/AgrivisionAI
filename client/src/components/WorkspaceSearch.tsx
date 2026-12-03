import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type SearchItem = { title: string; path: string; keywords: string }
const farmerItems: SearchItem[] = [
  { title: 'Overview', path: '/dashboard', keywords: 'home dashboard summary' },
  { title: 'AI Crop Doctor', path: '/crop-doctor', keywords: 'crop care leaf disease diagnosis photo' },
  { title: 'AI assistant', path: '/tools/assistant', keywords: 'chat ask question kannada' },
  { title: 'Weather', path: '/tools/weather', keywords: 'forecast rain temperature' },
  { title: 'Mandi prices', path: '/tools/market', keywords: 'market price commodity state district' },
  { title: 'Government schemes', path: '/tools/schemes', keywords: 'government subsidy benefits' },
  { title: 'Soil intelligence', path: '/tools/soil', keywords: 'soil test health' },
  { title: 'Crop recommendations', path: '/tools/recommendations', keywords: 'recommendation planting' },
  { title: 'Smart irrigation', path: '/tools/irrigation', keywords: 'water irrigation' },
  { title: 'Farm management', path: '/tools/farms', keywords: 'farm records fields' },
  { title: 'Farmer community', path: '/tools/community', keywords: 'community discussion posts' },
  { title: 'Farmer marketplace', path: '/tools/marketplace', keywords: 'sell listings' },
  { title: 'Price trends', path: '/tools/price-prediction', keywords: 'price prediction forecast' },
  { title: 'Reports', path: '/tools/reports', keywords: 'export csv analytics' },
  { title: 'Notifications', path: '/tools/notifications', keywords: 'alerts updates' },
]
const adminItems: SearchItem[] = [
  { title: 'Overview', path: '/admin', keywords: 'dashboard summary' },
  { title: 'User management', path: '/admin/users', keywords: 'people accounts roles farmers' },
  { title: 'Diagnosis review', path: '/admin/review', keywords: 'crop doctor submissions' },
  { title: 'Community moderation', path: '/admin/community', keywords: 'posts discussions' },
  { title: 'Scheme management', path: '/admin/schemes', keywords: 'government scheme information' },
  { title: 'Crop information', path: '/admin/crops', keywords: 'crop catalog' },
  { title: 'Platform activity', path: '/admin/activity', keywords: 'audit log actions' },
  { title: 'Reports and analytics', path: '/admin/reports', keywords: 'metrics totals' },
]

export function WorkspaceSearch({ admin, translate }: { admin: boolean; translate: (text: string) => string }) {
  const navigate = useNavigate()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const items = admin ? adminItems : farmerItems
  const results = useMemo(() => {
    const value = query.trim().toLocaleLowerCase()
    return (value ? items.filter(item => `${item.title} ${translate(item.title)} ${item.keywords}`.toLocaleLowerCase().includes(value)) : items).slice(0, 7)
  }, [admin, items, query, translate])

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); setOpen(true); input.current?.focus()
      }
      if (event.key === 'Escape') setOpen(false)
    }
    function onOutside(event: MouseEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    window.addEventListener('keydown', onShortcut)
    document.addEventListener('mousedown', onOutside)
    return () => { window.removeEventListener('keydown', onShortcut); document.removeEventListener('mousedown', onOutside) }
  }, [])

  function select(item: SearchItem) { setOpen(false); setQuery(''); navigate(item.path) }
  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' && results.length) { event.preventDefault(); setActive(index => (index + 1) % results.length) }
    if (event.key === 'ArrowUp' && results.length) { event.preventDefault(); setActive(index => (index - 1 + results.length) % results.length) }
    if (event.key === 'Enter' && results[active]) { event.preventDefault(); select(results[active]) }
    if (event.key === 'Escape') { setOpen(false); input.current?.blur() }
  }

  return <div className="workspace-search search-pill" ref={root}>
    <Search size={15} aria-hidden="true" />
    <input ref={input} type="search" value={query} placeholder={translate('Search your workspace')} aria-label={translate('Search your workspace')} aria-expanded={open} aria-controls="workspace-search-results" onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true) }} onKeyDown={handleKeyDown} />
    <kbd>⌘ K</kbd>
    {open && <div className="workspace-search-results" id="workspace-search-results" role="listbox" aria-label={translate('Workspace results')}>
      {results.length ? results.map((item, index) => <button type="button" role="option" aria-selected={index === active} key={item.path} onMouseEnter={() => setActive(index)} onClick={() => select(item)}><span>{translate(item.title)}</span><small>{translate(item.title) === item.title ? item.path.replace('/tools/', '').replace('/admin/', '') : item.title}</small></button>) : <p>{translate('No matching pages')}</p>}
      <small className="workspace-search-hint">↑↓ {translate('to navigate')} · Enter {translate('to open')} · Esc {translate('to close')}</small>
    </div>}
  </div>
}
