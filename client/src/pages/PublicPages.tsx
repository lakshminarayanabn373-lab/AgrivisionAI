import { ArrowDown, ArrowRight, ArrowUpRight, CloudSun, Droplets, Leaf, Menu, ShieldCheck, Sprout, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import '../field-scene.css'
import { ThemeToggle } from '../components/ThemeToggle'

function Brand() { return <Link to="/" className="brand"><span className="brand-mark"><Sprout size={20} /></span><span>agri<span className="brand-light">vision</span><sup>AI</sup></span></Link> }
function Header() { const [open, setOpen] = useState(false); return <header className="site-header"><div className="site-nav wrap"><Brand /><nav className={open ? 'nav-links open' : 'nav-links'}><Link to="/features" onClick={() => setOpen(false)}>Platform</Link><Link to="/about" onClick={() => setOpen(false)}>Our mission</Link><a href="#impact" onClick={() => setOpen(false)}>Impact</a><div className="nav-mobile-actions"><Link className="button button-quiet" to="/login">Log in</Link><Link className="button button-primary" to="/register">Join AgriVision <ArrowRight size={16} /></Link></div></nav><div className="nav-actions"><Link className="login-link" to="/login">Log in</Link><Link className="button button-primary nav-cta" to="/register">Get started <ArrowUpRight size={16} /></Link></div><ThemeToggle className="site-theme-toggle" /><button className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div></header> }

const fieldStops = [
  { name: 'Crop care', icon: Leaf, title: 'AI Crop Doctor', copy: 'Plant-leaf image classification with a clear confidence score.' },
  { name: 'Weather', icon: CloudSun, title: 'Plan with the forecast', copy: 'Weather context is being prepared for a future phase.' },
  { name: 'Water', icon: Droplets, title: 'Use water thoughtfully', copy: 'Irrigation guidance will build on your farm conditions.' },
]

const principles = [
  'AI should bring clarity to a farmer’s next decision—not pretend to make it for them.',
  'Trust begins when a model shows what it knows—and where it can be wrong.',
  'Technology for Indian farms starts by listening to the people who work them.',
]

function BeliefBand() {
  const [active, setActive] = useState(0)
  useEffect(() => { const timer = window.setTimeout(() => setActive(value => (value + 1) % principles.length), 7000); return () => window.clearTimeout(timer) }, [active])
  return <section className="quote-band" id="impact"><div className="wrap quote-inner"><span className="quote-overline">WHAT WE BELIEVE</span><span className="quote-mark">“</span><blockquote aria-live="polite" key={active}>{principles[active]}</blockquote><div className="quote-credit"><span /> AgriVision AI · Built for Indian agriculture</div><div className="quote-dots" aria-label="Choose a principle">{principles.map((_, index) => <button key={index} type="button" className={active === index ? 'active' : ''} aria-label={`Show principle ${index + 1}`} aria-pressed={active === index} onClick={() => setActive(index)} />)}</div></div></section>
}

function FieldScene() {
  const scene = useRef<HTMLDivElement>(null)
  const [activeStop, setActiveStop] = useState(0)
  const ActiveIcon = fieldStops[activeStop].icon
  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch' || !scene.current) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - .5
    const y = (event.clientY - bounds.top) / bounds.height - .5
    scene.current.style.setProperty('--tilt-x', `${(y * -5).toFixed(2)}deg`)
    scene.current.style.setProperty('--tilt-y', `${(x * 7).toFixed(2)}deg`)
    scene.current.style.setProperty('--shift-x', `${(x * -9).toFixed(1)}px`)
    scene.current.style.setProperty('--shift-y', `${(y * -7).toFixed(1)}px`)
  }
  function resetTilt() {
    if (!scene.current) return
    scene.current.style.setProperty('--tilt-x', '0deg')
    scene.current.style.setProperty('--tilt-y', '0deg')
    scene.current.style.setProperty('--shift-x', '0px')
    scene.current.style.setProperty('--shift-y', '0px')
  }
  return <div className="hero-visual field-visual">
    <div className="scene-glow" />
    <div className="field-scene" ref={scene} onPointerMove={tilt} onPointerLeave={resetTilt}>
      <div className="scene-shadow" />
      <div className="scene-card">
        <div className="field-photo" />
        <div className="field-shade" />
        <div className="field-grid" />
        <div className="field-ribbons" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
        <div className="scene-topline"><span className="scene-live"><i /> AI CROP DOCTOR · LIVE</span><span className="scene-location"><Sprout size={13} /> Built for Indian agriculture</span></div>
        <div className="scene-pins" aria-label="Explore AgriVision tools">
          {fieldStops.map((stop, index) => {
            const Icon = stop.icon
            return <button key={stop.name} className={`field-pin pin-${index + 1}${activeStop === index ? ' selected' : ''}`} onClick={() => setActiveStop(index)} aria-label={`Explore ${stop.name}`} aria-pressed={activeStop === index}><span><Icon size={15} /></span><i /></button>
          })}
        </div>
        <div className="scene-info" aria-live="polite"><span className="scene-info-icon"><ActiveIcon size={17} /></span><div><small>{fieldStops[activeStop].name.toUpperCase()} · AGRIVISION</small><b>{fieldStops[activeStop].title}</b><p>{fieldStops[activeStop].copy}</p></div><span className="scene-info-arrow"><ArrowUpRight size={16} /></span></div>
        <div className="scene-depth-label">01 <span /> FIELD EXPLORER</div>
      </div>
      <div className="scene-float-card float-weather"><span><CloudSun size={16} /></span><div><b>Weather intelligence</b><small>Coming in Phase 4</small></div><ArrowUpRight size={14} /></div>
      <div className="scene-float-card float-care"><span><Leaf size={15} /></span><div><b>Crop care</b><small>Coming in Phase 2</small></div></div>
    </div>
    <div className="scene-hint"><span className="hint-cursor">✳</span> Move your cursor to explore · Select a marker</div>
  </div>
}

export function LandingPage() {
  return <div className="public-page"><Header /><main>
    <section className="hero wrap"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> AI-POWERED AGRICULTURE ? BUILT FOR INDIA</div><h1>AI for India?s fields.<br /><em>Insight for every season.</em></h1><p className="hero-intro">AgriVision AI brings image-based crop disease recognition, private diagnosis history, and multilingual tools together for the people who grow our food.</p><div className="hero-actions"><Link to="/register" className="button button-primary button-large">Explore the platform <ArrowRight size={18} /></Link><a className="text-action" href="#platform">See how it works <ArrowDown size={16} /></a></div><div className="hero-footnote"><span className="avatar-stack"><i>R</i><i>S</i><i>M</i></span><span>Built for Indian farms. Designed around farmers.</span></div></div>
      <FieldScene />
    </section>
    <section className="trust-strip"><div className="wrap trust-inner"><span className="trust-label">A better way to grow</span><span><Leaf size={16} /> Practical, farmer-first tools</span><span><ShieldCheck size={16} /> Guidance you can understand</span><span><Droplets size={16} /> Built for a changing climate</span></div></section>
    <section className="platform-section wrap" id="platform"><div className="section-heading"><div><div className="eyebrow">A CALMER WAY TO FARM</div><h2>From the first photo<br />to a <em>clearer next step.</em></h2></div><p>Good information should be easy to find, easy to understand, and ready when you need it.</p></div><div className="feature-grid"><article className="feature-card feature-highlight"><div className="feature-icon icon-green"><Leaf size={21} /></div><div className="feature-number">01 / KNOW YOUR CROP</div><h3>AI Crop Doctor</h3><p>Upload a leaf photo for a real model prediction, clear uncertainty notes, and practical next steps.</p><Link to="/login">Try the Crop Doctor <ArrowRight size={15} /></Link><div className="leaf-art"><Sprout size={110} strokeWidth={.7} /></div></article><article className="feature-card"><div className="feature-icon icon-sand"><CloudSun size={21} /></div><div className="feature-number">02 / LANGUAGE ACCESS</div><h3>Speak in your own words</h3><p>Translate farmer questions between English and 22 scheduled Indian languages with the Gemini-powered translator.</p><Link to="/features">Explore translation <ArrowRight size={15} /></Link></article><article className="feature-card"><div className="feature-icon icon-blue"><Droplets size={21} /></div><div className="feature-number">03 / TRUST BY DESIGN</div><h3>Clear about uncertainty</h3><p>See the model score, its limits, and guidance that never pretends to replace local expertise.</p><Link to="/features">See our approach <ArrowRight size={15} /></Link></article></div></section>
    <BeliefBand />
    <section className="cta-section wrap"><div><div className="eyebrow">YOUR NEXT SEASON STARTS HERE</div><h2>Let’s grow a little<br /><em>more confidently.</em></h2></div><Link className="button button-primary button-large" to="/register">Create your free account <ArrowRight size={18} /></Link></section>
  </main><footer className="site-footer"><div className="wrap footer-inner"><Brand /><span>Rooted in care. Growing with you.</span><span>© 2026 AgriVision AI</span></div></footer></div>
}

export function InfoPage({ page }: { page: 'about' | 'features' }) { const about = page === 'about'; return <div className="public-page"><Header /><main className="info-main wrap"><div className="eyebrow">{about ? 'OUR MISSION' : 'THE PLATFORM'}</div><h1>{about ? <>Agriculture moves us<br />all <em>forward.</em></> : <>Clarity for every<br /><em>growing season.</em></>}</h1><p>{about ? 'We believe the people who grow our food deserve useful tools, timely information, and technology that feels like it was made with them in mind.' : 'AgriVision brings crop care, weather, soil, market information, and farmer support together in one thoughtfully designed place.'}</p><Link to="/register" className="button button-primary button-large">Get started <ArrowRight size={18} /></Link><div className="info-note"><Sprout /><span>{about ? 'Built on a simple idea: better access to knowledge can help every farm move forward.' : 'More features are being built phase by phase, with clear status and practical value at the center.'}</span></div></main><footer className="site-footer"><div className="wrap footer-inner"><Brand /><span>Rooted in care. Growing with you.</span><span>© 2026 AgriVision AI</span></div></footer></div> }
