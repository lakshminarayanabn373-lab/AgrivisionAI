import { env } from '../config/env.js'

export type OpenMandiRecord = {
  state: string
  district: string
  market: string
  commodity: string
  variety: string | null
  arrivalDate: string | null
  minPrice: number | null
  maxPrice: number | null
  modalPrice: number | null
  priceUnit: string
}
export type OpenMandiHistoryPoint = { date: string; market: string | null; modalPrice: number | null }

const baseUrl = env.MANDI_API_BASE_URL.replace(/\/+$/, '')
const timeoutMs = 12_000
const cacheTtlMs = 5 * 60 * 1000
type Cached<T> = { value: T; at: number }
const cache = new Map<string, Cached<unknown>>()

export class OpenMandiApiError extends Error {
  constructor(message: string) { super(message); this.name = 'OpenMandiApiError' }
}

async function request(path: string, params: Record<string, string | undefined> = {}): Promise<unknown> {
  const url = new URL(`${baseUrl}/${path.replace(/^\//, '')}`)
  for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value)
  let response: Response
  try { response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) }) }
  catch (error) { throw new OpenMandiApiError(error instanceof Error && error.name === 'TimeoutError' ? 'Mandi Price API timed out.' : 'Could not reach the Mandi Price API.') }
  if (!response.ok) throw new OpenMandiApiError(`Mandi Price API returned HTTP ${response.status}.`)
  try { return await response.json() as unknown }
  catch { throw new OpenMandiApiError('Mandi Price API returned invalid JSON.') }
}

function rows(value: unknown, key?: string): unknown[] {
  if (Array.isArray(value)) return value
  if (!value || typeof value !== 'object') return []
  const object = value as Record<string, unknown>
  if (Array.isArray(object.data)) return object.data
  if (key && Array.isArray(object[key])) return object[key] as unknown[]
  for (const name of ['records', 'results', 'prices', 'history']) if (Array.isArray(object[name])) return object[name] as unknown[]
  return []
}
function cacheRead<T>(key: string): Cached<T> | undefined { return cache.get(key) as Cached<T> | undefined }
function cacheWrite<T>(key: string, value: T, at = Date.now()) {
  if (!cache.has(key) && cache.size >= 500) cache.delete(cache.keys().next().value as string)
  cache.set(key, { value, at })
}
async function cached<T>(key: string, fetcher: () => Promise<T>, refresh = false): Promise<{ value: T; status: 'live' | 'cached' | 'stale'; cachedAt: string | null }> {
  const previous = cacheRead<T>(key)
  if (!refresh && previous && Date.now() - previous.at < cacheTtlMs) return { value: previous.value, status: 'cached', cachedAt: new Date(previous.at).toISOString() }
  try {
    const value = await fetcher(); const at = Date.now(); cacheWrite(key, value, at)
    return { value, status: 'live', cachedAt: null }
  } catch (error) {
    if (previous) return { value: previous.value, status: 'stale', cachedAt: new Date(previous.at).toISOString() }
    throw error
  }
}

export async function getOpenMandiStates() {
  const result = await cached('states', async () => rows(await request('states'), 'states').map(value => typeof value === 'string' ? value : String((value as Record<string, unknown>)?.state || '')).filter(Boolean))
  return { states: result.value, cache: { status: result.status, cachedAt: result.cachedAt } }
}

export async function getOpenMandiCommodities(filters: { state?: string; market?: string } = {}) {
  const key = `commodities:${filters.state || ''}:${filters.market || ''}`
  const result = await cached(key, async () => rows(await request('commodities', filters), 'commodities').map(value => typeof value === 'string' ? value : String((value as Record<string, unknown>)?.commodity || '')).filter(Boolean))
  return { commodities: result.value, cache: { status: result.status, cachedAt: result.cachedAt } }
}

export type OpenMandiMarket = { market: string; district: string }
export async function getOpenMandiMarkets(state: string) {
  const result = await cached(`markets:${state.toLowerCase()}`, async () => rows(await request('markets', { state }), 'markets').map(value => typeof value === 'string' ? { market: value, district: '' } : {
    market: String((value as Record<string, unknown>)?.market || ''),
    district: String((value as Record<string, unknown>)?.district || ''),
  }).filter(value => value.market))
  return { markets: result.value as OpenMandiMarket[], cache: { status: result.status, cachedAt: result.cachedAt } }
}

function numeric(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string' || !value.trim()) return null
  const parsed = Number(value.replace(/,/g, '').trim())
  return Number.isFinite(parsed) ? parsed : null
}
function pick(row: Record<string, unknown>, ...names: string[]): unknown {
  const aliases = new Set(names.map(name => name.toLowerCase().replace(/[^a-z0-9]/g, '')))
  for (const [key, value] of Object.entries(row)) if (aliases.has(key.toLowerCase().replace(/[^a-z0-9]/g, ''))) return value
  return undefined
}
function comparableMarketName(value: string) { return value.trim().toLowerCase().replace(/\s+apmc\s*$/, '').replace(/\s+/g, ' ') }
function normaliseRecord(value: unknown): OpenMandiRecord | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const state = String(pick(row, 'state') || '')
  const district = String(pick(row, 'district') || '')
  const market = String(pick(row, 'market', 'mandi') || '')
  const commodity = String(pick(row, 'commodity', 'crop', 'commodity_name') || '')
  const minPrice = numeric(pick(row, 'min_price', 'minPrice', 'minimum_price', 'min_x0020_price'))
  const maxPrice = numeric(pick(row, 'max_price', 'maxPrice', 'maximum_price', 'max_x0020_price'))
  const modalPrice = numeric(pick(row, 'modal_price', 'modalPrice', 'average_modal_price', 'avg_modal_price', 'modal_x0020_price'))
  if (!state || !market || !commodity || (minPrice === null && maxPrice === null && modalPrice === null)) return null
  const arrivalDate = pick(row, 'arrival_date', 'arrivalDate', 'date')
  const variety = pick(row, 'variety')
  return { state, district, market, commodity, variety: variety == null ? null : String(variety), arrivalDate: arrivalDate == null ? null : String(arrivalDate), minPrice, maxPrice, modalPrice, priceUnit: 'INR per quintal' }
}

export async function getOpenMandiPrices(query: { state?: string; district?: string; commodity?: string; market?: string; variety?: string; date?: string; sort?: 'asc' | 'desc'; limit: number; offset: number }, refresh = false) {
  if (!query.state && !query.commodity) throw new OpenMandiApiError('Choose a state or commodity to search prices.')
  const key = `prices:${JSON.stringify(query)}`
  const result = await cached(key, async () => {
    let payload = await request('prices', { state: query.state, commodity: query.commodity, market: query.market, variety: query.variety, date: query.date })
    let data = rows(payload, 'prices').map(normaliseRecord).filter((row): row is OpenMandiRecord => row !== null)
    // Some market directories add an "APMC" suffix that daily price rows omit.
    // Retry without the market filter so the canonical match can be resolved locally.
    if (query.market && !data.length) {
      payload = await request('prices', { state: query.state, commodity: query.commodity, variety: query.variety, date: query.date })
      data = rows(payload, 'prices').map(normaliseRecord).filter((row): row is OpenMandiRecord => row !== null)
    }
    const meta = payload && typeof payload === 'object' ? (payload as Record<string, unknown>).meta : undefined
    const filtered = data.filter(row => (!query.state || row.state.toLowerCase() === query.state!.toLowerCase())
      && (!query.commodity || row.commodity.toLowerCase() === query.commodity!.toLowerCase())
      && (!query.district || row.district.toLowerCase() === query.district!.toLowerCase())
      && (!query.market || comparableMarketName(row.market) === comparableMarketName(query.market!))
      && (!query.variety || row.variety?.toLowerCase() === query.variety.toLowerCase())
      && (!query.date || row.arrivalDate === query.date))
    filtered.sort((a, b) => (query.sort === 'asc' ? 1 : -1) * ((a.modalPrice || 0) - (b.modalPrice || 0)))
    const metaObject = meta && typeof meta === 'object' ? meta as Record<string, unknown> : {}
    const sourceUpdatedAt = typeof metaObject.updated_at === 'string' ? metaObject.updated_at : typeof metaObject.updatedAt === 'string' ? metaObject.updatedAt : null
    return { data: filtered, total: numeric(metaObject.count) ?? filtered.length, sourceUpdatedAt }
  }, refresh)
  const { value } = result
  const page = value.data.slice(query.offset, query.offset + query.limit)
  const total = value.total
  return {
    success: true as const, source: 'mandi-api.onrender.com' as const, data: page,
    pagination: { limit: query.limit, offset: query.offset, total, hasMore: query.offset + page.length < total },
    fetchedAt: result.cachedAt || new Date().toISOString(), sourceUpdatedAt: value.sourceUpdatedAt,
    cache: { status: result.status, cachedAt: result.cachedAt },
  }
}

export async function getOpenMandiHistory(query: { state: string; commodity: string; market?: string; from?: string; to?: string }) {
  const key = `history:${JSON.stringify(query)}`
  const result = await cached(key, async () => {
    const payload = await request('prices/history', { state: query.state, commodity: query.commodity, market: query.market, from: query.from, to: query.to })
    return rows(payload, 'history').map((value): OpenMandiHistoryPoint | null => {
      if (!value || typeof value !== 'object') return null
      const row = value as Record<string, unknown>
      const date = row.date ?? row.arrival_date ?? row.arrivalDate
      const price = numeric(row.average_modal_price ?? row.avg_modal_price ?? row.modal_price ?? row.modalPrice ?? row.average ?? row.price)
      if (typeof date !== 'string' || price === null) return null
      return { date, market: row.market == null ? null : String(row.market), modalPrice: price }
    }).filter((point): point is OpenMandiHistoryPoint => point !== null).sort((a, b) => a.date.localeCompare(b.date))
  })
  return { success: true, source: 'mandi-api.onrender.com', data: result.value, fetchedAt: result.cachedAt || new Date().toISOString(), cache: { status: result.status, cachedAt: result.cachedAt } }
}
