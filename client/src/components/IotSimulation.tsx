import { useEffect, useState, type FormEvent } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../services/api'

type Reading = { soilMoisture: number; temperature: number; humidity: number; waterLevel: number; lightIntensity: number; at: number }
type SavedReading = { _id: string; soilMoisture: number; temperature: number; humidity: number; waterLevel: number; createdAt: string }
const seed: Reading = { soilMoisture: 38, temperature: 26, humidity: 61, waterLevel: 74, lightIntensity: 10500, at: Date.now() }
const fields = [
  ['soilMoisture', 'Soil moisture (%)', 0, 100], ['temperature', 'Temperature (°C)', -20, 70],
  ['humidity', 'Humidity (%)', 0, 100], ['waterLevel', 'Water level (%)', 0, 100], ['lightIntensity', 'Light intensity (lux)', 0, 200000],
] as const

export function IotSimulation() {
  const [samples, setSamples] = useState<Reading[]>([seed])
  const [saved, setSaved] = useState<SavedReading[]>([])
  const [error, setError] = useState('')
  const [pump, setPump] = useState(false)
  const [moistureLimit, setMoistureLimit] = useState('30')
  const [waterLimit, setWaterLimit] = useState('20')
  const [form, setForm] = useState({ soilMoisture: '35', temperature: '26', humidity: '62', waterLevel: '80', lightIntensity: '12000' })
  const current = samples[samples.length - 1]
  const dry = current.soilMoisture < Number(moistureLimit)
  const lowWater = current.waterLevel < Number(waterLimit)

  async function refreshSaved() {
    try { const { data } = await api.get('/iot/readings/history'); setSaved(data.readings) }
    catch { setError('Could not load saved simulation readings.') }
  }
  useEffect(() => {
    void refreshSaved()
    const timer = window.setInterval(() => {
      const at = Date.now()
      const tick = Math.floor(at / 10000)
      setSamples(rows => [...rows, {
        soilMoisture: Number((38 + Math.sin(tick * .55) * 11).toFixed(1)),
        temperature: Number((26 + Math.sin(tick * .31) * 3).toFixed(1)),
        humidity: Number((61 + Math.cos(tick * .37) * 12).toFixed(1)),
        waterLevel: Number((74 + Math.sin(tick * .19) * 9).toFixed(1)),
        lightIntensity: Math.round(10500 + Math.max(0, Math.sin(tick * .14)) * 12500), at,
      }].slice(-24))
    }, 10000)
    return () => window.clearInterval(timer)
  }, [])

  async function save(event: FormEvent) {
    event.preventDefault(); setError('')
    try {
      await api.post('/iot/readings', { deviceId: 'MANUAL-DEMO', mode: 'simulation', ...Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value)])) })
      await refreshSaved()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save the simulated reading.') }
  }
  async function togglePump() {
    if (!pump && lowWater) { setError('Pump simulation is blocked because the reservoir is below its configured minimum.'); return }
    try { const { data } = await api.post('/iot/pump/simulate', { enabled: !pump }); setPump(data.pumpStatus === 'SIMULATED_ON'); setError('') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Pump simulation unavailable.') }
  }

  const chartData = samples.map(sample => ({ ...sample, time: new Date(sample.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }))
  return <div className="iot-simulation">
    <section className="panel module-card iot-banner"><div><span className="panel-eyebrow">DETERMINISTIC SIMULATION · REFRESHES EVERY 10 SECONDS</span><h2>Demo sensor network</h2><p>Generated values for demonstration only. No Wokwi device, physical sensor, or pump is connected.</p></div><span className="trend-tag">● Simulated · online</span></section>
    <div className="iot-sensor-grid">
      <article className="panel module-card iot-moisture"><small>Soil moisture · simulated</small><b>{current.soilMoisture}%</b><div className="iot-meter"><i style={{ width: `${current.soilMoisture}%` }} /></div><span>{dry ? 'Below threshold' : 'Within threshold'}</span></article>
      {fields.slice(1).map(([key, label]) => <article className="panel module-card iot-reading" key={key}><small>{label} · simulated</small><b>{current[key]}{key === 'temperature' ? '°C' : key === 'humidity' || key === 'waterLevel' ? '%' : ' lux'}</b><span>● Online · demo</span></article>)}
    </div>
    <div className="iot-two-column">
      <section className="panel module-card"><div className="panel-heading"><div><span className="panel-eyebrow">IRRIGATION STATUS</span><h2>{dry ? lowWater ? 'Low moisture and low reservoir' : 'Irrigation threshold reached' : 'Moisture above threshold'}</h2></div><span className={`trend-tag ${dry ? 'iot-alert' : ''}`}>{dry ? 'CHECK FIELD' : 'MONITORING'}</span></div><p>Advisory based on simulated readings. It does not automatically water crops.</p><div className="iot-threshold-grid"><label>Soil moisture trigger (%)<input type="number" min="0" max="100" value={moistureLimit} onChange={event => setMoistureLimit(event.target.value)} /></label><label>Minimum reservoir (%)<input type="number" min="0" max="100" value={waterLimit} onChange={event => setWaterLimit(event.target.value)} /></label></div><button className="button button-primary" type="button" onClick={() => void togglePump()} disabled={!pump && lowWater}>Simulated pump: {pump ? 'ON' : 'OFF'}</button>{lowWater && <p className="iot-warning">Reservoir is below minimum; pump simulation is disabled.</p>}</section>
      <form className="panel module-card iot-manual" onSubmit={event => void save(event)}><span className="panel-eyebrow">MANUAL SCENARIO</span><h2>Save a custom reading</h2><p>Stored in your account history as a simulation.</p>{fields.map(([key, label, min, max]) => <label key={key}>{label}<input type="number" min={min} max={max} step="any" value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} required /></label>)}<button className="button button-primary">Save simulated reading</button>{error && <p className="module-error" role="alert">{error}</p>}</form>
    </div>
    <section className="panel module-card iot-chart-card"><div className="panel-heading"><div><span className="panel-eyebrow">LIVE SIMULATION HISTORY</span><h2>Moisture and temperature</h2></div><span className="trend-tag">{samples.length} demo samples</span></div><div className="iot-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}><defs><linearGradient id="iotMoistureFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4d9975" stopOpacity={.23} /><stop offset="100%" stopColor="#4d9975" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 5" /><XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: '#9aa098', fontSize: 10 }} /><YAxis yAxisId="moisture" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#9aa098', fontSize: 10 }} /><YAxis yAxisId="temperature" orientation="right" domain={[10, 45]} hide /><Tooltip contentStyle={{ border: '1px solid var(--chart-grid)', borderRadius: 9, fontSize: 11 }} /><Area yAxisId="moisture" type="monotone" dataKey="soilMoisture" name="Soil moisture (%)" stroke="#438366" strokeWidth={2} fill="url(#iotMoistureFill)" isAnimationActive={false} /><Area yAxisId="temperature" type="monotone" dataKey="temperature" name="Temperature (°C)" stroke="#d08c4a" strokeWidth={2} fill="none" isAnimationActive={false} /></AreaChart></ResponsiveContainer></div><small className="iot-chart-note">Deterministic demo data · not physical sensor measurements.</small></section>
    <section className="panel module-card"><div className="panel-heading"><div><span className="panel-eyebrow">ACCOUNT RECORDS</span><h2>Saved simulation readings</h2></div><span className="trend-tag">No hardware connected</span></div><div className="record-list">{saved.map(item => <article className="record-row" key={item._id}><b>{item.soilMoisture}% moisture · {item.temperature}°C</b><small>{item.humidity}% humidity · water {item.waterLevel}% · {new Date(item.createdAt).toLocaleString()} · SIMULATED</small></article>)}</div>{!saved.length && <p>No custom readings saved yet. Auto-generated chart values are session-only.</p>}</section>
  </div>
}
