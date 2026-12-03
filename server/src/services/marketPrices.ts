import type { env as environment } from '../config/env.js'

export type MarketQuery = {
  state?: string
  district?: string
  market?: string
  commodity?: string
  date?: string
  limit: number
  offset: number
  sort?: 'asc' | 'desc'
}

export type MarketRecord = {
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

export const INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi',
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
] as const

// Last-known commodity names from official mandi records. This is only a
// selector fallback when data.gov.in is throttling; prices always come from
// live official API records and are never synthesized.
export const LAST_KNOWN_MANDI_COMMODITIES = [
  'Amaranthus', 'Amla(Nelli Kai)', 'Apple', 'Bajra(Pearl Millet/Cumbu)', 'Banana - Green', 'Beans', 'Beetroot',
  'Bengal Gram(Gram)(Whole)', 'Bhindi(Ladies Finger)', 'Bitter gourd', 'Bottle gourd', 'Brinjal', 'Cabbage',
  'Capsicum', 'Carrot', 'Cashewnuts', 'Chow Chow', 'Cluster beans', 'Coconut', 'Cucumbar(Kheera)', 'Drumstick',
  'Elephant Yam(Suran)/Amorphophallus', 'Garlic', 'Ginger(Green)', 'Green Avare(W)', 'Green Chilli', 'Green Peas',
  'Groundnut', 'Guava', 'Gur(Jaggery)', 'Knool Khol', 'Lemon', 'Maize', 'Marigold(Calcutta)', 'Mint(Pudina)',
  'Onion', 'Onion Green', 'Orange', 'Paddy(Fine/Superfine/Grade A)', 'Papaya', 'Potato', 'Raddish',
  'Red gram/Arhar/Tur(whole)', 'Ridgeguard(Tori)', 'Sweet Potato', 'Tender Coconut', 'Thondekai', 'Tomato',
  'Water Melon', 'Yam(Ratalu)',
].sort((a, b) => a.localeCompare(b))
const mandiStateNames: Record<string, string> = { Kerala: 'Keralam', 'Andaman and Nicobar Islands': 'Andaman and Nicobar' }
export function findIndianStateName(value: string) {
  const normalized = value.trim().toLocaleLowerCase('en-IN')
  return INDIAN_STATES_AND_UTS.find(state => state.toLocaleLowerCase('en-IN') === normalized)
    || Object.entries(mandiStateNames).find(([, source]) => source.toLocaleLowerCase('en-IN') === normalized)?.[0]
    || null
}
export function toMandiStateName(value: string) {
  const canonical = findIndianStateName(value) || value.trim()
  return mandiStateNames[canonical] || canonical
}
export function toDisplayStateName(value: string) {
  const sourceName = value.trim()
  return Object.entries(mandiStateNames).find(([, source]) => source.toLocaleLowerCase('en-IN') === sourceName.toLocaleLowerCase('en-IN'))?.[0]
    || findIndianStateName(sourceName)
    || sourceName
}

type Config = Pick<typeof environment, 'DATA_GOV_API_KEY' | 'MARKET_CACHE_TTL_SECONDS' | 'MARKET_API_TIMEOUT_MS'> & { resourceId: string }
type Envelope = { success: true; source: 'data.gov.in'; data: MarketRecord[]; pagination: { limit: number; offset: number; total: number | null; hasMore: boolean }; fetchedAt: string; sourceUpdatedAt: string | null; cache: { status: 'live' | 'cached' | 'stale'; cachedAt: string | null } }
type CachedResponse = { envelope: Envelope; cachedAt: number; expiresAt: number }
type Upstream = { records?: unknown[]; total?: number | string; count?: number | string; updated_date?: string; updatedAt?: string; updated_at?: string }

const cache = new Map<string, CachedResponse>()
type MarketDirectory = { states: string[]; districts: string[]; markets: string[]; commodities: string[]; recordsByState: Record<string, string[]>; marketsByDistrict: Record<string, string[]>; fetchedAt: string; sourceUpdatedAt: string | null }
const directoryCache = new Map<string, { value: MarketDirectory; expiresAt: number }>()
const directoryInflight = new Map<string, Promise<MarketDirectory>>()
const normaliseKey = (key: string) => key.toLowerCase().replace(/x0020/g, '').replace(/[^a-z0-9]/g, '')
const pick = (row: Record<string, unknown>, ...names: string[]) => {
  const fields = new Map(Object.entries(row).map(([key, value]) => [normaliseKey(key), value]))
  for (const name of names) {
    const value = fields.get(normaliseKey(name))
    if (value !== undefined && value !== null && String(value).trim() !== '') return value
  }
  return null
}
const text = (value: unknown) => value === null ? '' : String(value).trim()
const isoDate = (value: string) => {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) return value
  const dayFirst = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (dayFirst) return `${dayFirst[3]!}-${dayFirst[2]!.padStart(2, '0')}-${dayFirst[1]!.padStart(2, '0')}`
  return value
}
const sourceDate = (value: string) => {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return iso ? `${iso[3]!}/${iso[2]!}/${iso[1]!}` : value
}
const price = (value: unknown) => {
  if (value === null) return null
  const parsed = Number(String(value).replace(/,/g, '').trim())
  return Number.isFinite(parsed) ? parsed : null
}

export function mapMarketRecord(value: unknown): MarketRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  const state = toDisplayStateName(text(pick(row, 'State', 'state')))
  const district = text(pick(row, 'District', 'district'))
  const market = text(pick(row, 'Market', 'Mandi', 'market'))
  const commodity = text(pick(row, 'Commodity', 'Crop', 'commodity'))
  const modalPrice = price(pick(row, 'Modal_Price', 'Modal Price', 'modalPrice', 'ModalPrice'))
  const rawMinPrice = pick(row, 'Min_Price', 'Min_x0020_Price', 'Min Price', 'Minimum_Price', 'minPrice')
  const rawMaxPrice = pick(row, 'Max_Price', 'Max_x0020_Price', 'Max Price', 'Maximum_Price', 'maxPrice')
  const minPrice = price(rawMinPrice)
  const maxPrice = price(rawMaxPrice)
  const arrivalDateSource = text(pick(row, 'Arrival_Date', 'Arrival Date', 'Date', 'arrivalDate'))
  const arrivalDate = arrivalDateSource ? isoDate(arrivalDateSource) : null
  // Ignore rows that do not match the source dataset's market-price record shape.
  if (!state || !district || !market || !commodity || modalPrice === null || modalPrice < 0) return null
  if ((rawMinPrice !== null && minPrice === null) || (rawMaxPrice !== null && maxPrice === null)) return null
  if (minPrice !== null && (minPrice < 0 || minPrice > modalPrice)) return null
  if (maxPrice !== null && (maxPrice < modalPrice || maxPrice < 0)) return null
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) return null
  return {
    state, district, market, commodity,
    variety: text(pick(row, 'Variety', 'variety')) || null,
    arrivalDate, minPrice, maxPrice, modalPrice,
    priceUnit: 'INR per quintal',
  }
}

function uniqueMarketRecords(records: MarketRecord[]) {
  const seen = new Set<string>()
  return records.filter(record => {
    const key = [record.state, record.district, record.market, record.commodity, record.variety, record.arrivalDate, record.minPrice, record.maxPrice, record.modalPrice].map(value => String(value ?? '').toLowerCase()).join('|')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function cacheKey(query: MarketQuery, resourceId: string) {
  return JSON.stringify({ resourceId, ...query })
}

function buildUrl(query: MarketQuery, resourceId: string, apiKey: string) {
  const url = new URL(`https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}`)
  url.searchParams.set('api-key', apiKey)
  url.searchParams.set('format', 'json')
  url.searchParams.set('limit', String(query.limit))
  url.searchParams.set('offset', String(query.offset))
  for (const [key, field] of [['state', 'State'], ['district', 'District'], ['market', 'Market'], ['commodity', 'Commodity'], ['date', 'Arrival_Date']] as const) {
    const value = query[key]
    if (value) url.searchParams.set(`filters[${field}]`, key === 'date' ? sourceDate(value) : value)
  }
  if (query.sort) url.searchParams.set('sort[modal_price]', query.sort)
  return url
}

export class MarketDataError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, message: string, code: string) { super(message); this.status = status; this.code = code; this.name = 'MarketDataError' }
}

export async function getMarketPrices(
  query: MarketQuery,
  config: Config,
  fetcher: typeof fetch = fetch,
  now: () => number = Date.now,
  forceRefresh = false,
): Promise<Envelope> {
  if (!config.resourceId || !/^[a-f\d-]{36}$/i.test(config.resourceId)) throw new MarketDataError(503, 'Set AGMARKNET_RESOURCE_ID to the data.gov.in mandi resource UUID with API access enabled.', 'MARKET_RESOURCE_ID_MISSING')
  const key = cacheKey(query, config.resourceId)
  const previous = cache.get(key)
  const currentTime = now()
  const apiKey = config.DATA_GOV_API_KEY?.trim()
  if (!apiKey || /^(your_|replace|placeholder)/i.test(apiKey)) {
    if (previous) return { ...previous.envelope, cache: { status: 'stale', cachedAt: new Date(previous.cachedAt).toISOString() } }
    throw new MarketDataError(503, 'Live market prices need a data.gov.in API key. Set DATA_GOV_API_KEY in server/.env and restart the API.', 'MARKET_API_KEY_MISSING')
  }
  if (!forceRefresh && previous && currentTime < previous.expiresAt) {
    return { ...previous.envelope, cache: { status: 'cached', cachedAt: new Date(previous.cachedAt).toISOString() } }
  }

  try {
    const response = await fetcher(buildUrl(query, config.resourceId, apiKey), { signal: AbortSignal.timeout(config.MARKET_API_TIMEOUT_MS) })
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new MarketDataError(502, 'data.gov.in rejected the API key. Check that the key is valid and active.', 'MARKET_UPSTREAM_AUTH')
      if (response.status === 404) throw new MarketDataError(502, 'data.gov.in could not find an API for the configured resource. Verify AGMARKNET_RESOURCE_ID and that API access is enabled for it.', 'MARKET_UPSTREAM_RESOURCE')
      if (response.status === 429) throw new MarketDataError(503, 'data.gov.in rate limit reached. Try again after a short delay.', 'MARKET_UPSTREAM_RATE_LIMIT')
      throw new MarketDataError(502, 'The data.gov.in market-price service is temporarily unavailable.', 'MARKET_UPSTREAM_ERROR')
    }
    let payload: Upstream
    try { payload = await response.json() as Upstream } catch { throw new MarketDataError(502, 'data.gov.in returned an invalid response. Try again later.', 'MARKET_INVALID_JSON') }
    if (!Array.isArray(payload.records)) throw new MarketDataError(502, 'data.gov.in response did not contain market records. Verify the resource ID and API access.', 'MARKET_INVALID_RESPONSE')
    const data = uniqueMarketRecords(payload.records.map(mapMarketRecord).filter((record): record is MarketRecord => record !== null))
    if (query.sort) data.sort((a, b) => query.sort === 'asc' ? a.modalPrice! - b.modalPrice! : b.modalPrice! - a.modalPrice!)
    const totalValue = Number(payload.total ?? payload.count)
    const total = Number.isFinite(totalValue) ? totalValue : null
    const fetchedAt = new Date(currentTime).toISOString()
    const envelope: Envelope = {
      success: true, source: 'data.gov.in', data,
      pagination: { limit: query.limit, offset: query.offset, total, hasMore: total === null ? data.length === query.limit : query.offset + query.limit < total },
      fetchedAt, sourceUpdatedAt: payload.updated_date || payload.updatedAt || payload.updated_at || null,
      cache: { status: 'live', cachedAt: null },
    }
    if (config.MARKET_CACHE_TTL_SECONDS > 0) {
      if (cache.size >= 256) cache.delete(cache.keys().next().value as string)
      cache.set(key, { envelope, cachedAt: currentTime, expiresAt: currentTime + config.MARKET_CACHE_TTL_SECONDS * 1000 })
    }
    return envelope
  } catch (error) {
    if (previous) return { ...previous.envelope, cache: { status: 'stale', cachedAt: new Date(previous.cachedAt).toISOString() } }
    if (error instanceof MarketDataError) throw error
    const message = error instanceof Error && error.name === 'TimeoutError' ? 'The data.gov.in request timed out. Try again later.' : 'Could not reach the data.gov.in market-price service.'
    throw new MarketDataError(502, message, error instanceof Error && error.name === 'TimeoutError' ? 'MARKET_UPSTREAM_TIMEOUT' : 'MARKET_UPSTREAM_UNAVAILABLE')
  }
}

export async function getMarketDirectory(
  config: Config,
  fetcher: typeof fetch = fetch,
  now: () => number = Date.now,
  filters: Pick<MarketQuery, 'state' | 'district'> = {},
): Promise<MarketDirectory> {
  const resourceId = config.resourceId
  if (!resourceId || !/^[a-f\d-]{36}$/i.test(resourceId)) throw new MarketDataError(503, 'Set AGMARKNET_RESOURCE_ID to the verified data.gov.in mandi resource UUID.', 'MARKET_RESOURCE_ID_MISSING')
  const directoryKey = JSON.stringify({ resourceId, state: filters.state || '', district: filters.district || '' })
  const cached = directoryCache.get(directoryKey)
  if (cached && now() < cached.expiresAt) return cached.value
  const pending = directoryInflight.get(directoryKey)
  if (pending) return pending

  const request = (async () => {
    // Options only need distinct names. A single, location-filtered page avoids
    // the previous burst of up to 50,000 rows (and many parallel API calls) on
    // every cold cache. Commodity options use the latest 1,000 records; geography
    // requests are narrowed to the selected state and district.
    const pageSize = 1000
    const first = await getMarketPrices({ ...filters, limit: pageSize, offset: 0 }, config, fetcher, now)
    const records = [...first.data]
    const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
    const districtsByState = new Map<string, Set<string>>()
    const marketsByLocation = new Map<string, Set<string>>()
    for (const record of records) {
      const stateKey = record.state.toLowerCase()
      const locationKey = `${stateKey}|${record.district.toLowerCase()}`
      if (!districtsByState.has(stateKey)) districtsByState.set(stateKey, new Set())
      if (!marketsByLocation.has(locationKey)) marketsByLocation.set(locationKey, new Set())
      districtsByState.get(stateKey)!.add(record.district)
      marketsByLocation.get(locationKey)!.add(record.market)
    }
    const value: MarketDirectory = {
      states: unique(records.map(row => row.state)),
      districts: unique(records.map(row => row.district)),
      markets: unique(records.map(row => row.market)),
      commodities: unique(records.map(row => row.commodity)),
      recordsByState: Object.fromEntries([...districtsByState].map(([key, values]) => [key, unique([...values])])),
      marketsByDistrict: Object.fromEntries([...marketsByLocation].map(([key, values]) => [key, unique([...values])])),
      fetchedAt: first.fetchedAt,
      sourceUpdatedAt: first.sourceUpdatedAt,
    }
    if (config.MARKET_CACHE_TTL_SECONDS > 0) directoryCache.set(directoryKey, { value, expiresAt: now() + config.MARKET_CACHE_TTL_SECONDS * 1000 })
    return value
  })()

  directoryInflight.set(directoryKey, request)
  try { return await request } finally { directoryInflight.delete(directoryKey) }
}

export function clearMarketPriceCache() { cache.clear(); directoryCache.clear(); directoryInflight.clear() }
