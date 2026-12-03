import test from 'node:test'
import assert from 'node:assert/strict'
import { clearMarketPriceCache, getMarketDirectory, getMarketPrices, mapMarketRecord, MarketDataError } from '../src/services/marketPrices.ts'

const baseConfig = { DATA_GOV_API_KEY: 'test-secret-key', resourceId: '35985678-0d79-46b4-9ed6-6f13308a1d24', MARKET_CACHE_TTL_SECONDS: 60, MARKET_API_TIMEOUT_MS: 1000 }
const baseQuery = { limit: 2, offset: 0 }
const record = { State: 'Karnataka', District: 'Kolar', Market: 'Kolar', Commodity: 'Tomato', Variety: 'Local', Arrival_Date: '30/11/2026', Min_Price: '1,200', Max_Price: '1,800', Modal_Price: '1,500' }
const response = (payload, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } })
const fetcher = fn => (input, init) => fn(new URL(input instanceof Request ? input.url : input.toString()), init)
const config = overrides => ({ ...baseConfig, ...overrides })

test('rejects a missing API key without making an upstream request', async () => {
  clearMarketPriceCache()
  let calls = 0
  await assert.rejects(getMarketPrices(baseQuery, config({ DATA_GOV_API_KEY: '' }), fetcher(async () => { calls++; return response({ records: [] }) })), error => error instanceof MarketDataError && error.code === 'MARKET_API_KEY_MISSING' && !error.message.includes('test-secret-key'))
  assert.equal(calls, 0)
})

test('calls the official resource with filters and normalizes source fields without exposing its key', async () => {
  clearMarketPriceCache()
  let actualUrl
  const result = await getMarketPrices({ ...baseQuery, commodity: 'Tomato', state: 'Karnataka', district: 'Kolar', market: 'Kolar', date: '2026-11-30' }, config(), fetcher(async url => { actualUrl = url; return response({ records: [record], total: 1, updated_date: '2026-11-30' }) }), () => Date.parse('2026-11-30T10:00:00Z'))
  assert.equal(actualUrl.origin, 'https://api.data.gov.in')
  assert.equal(actualUrl.pathname, `/resource/${baseConfig.resourceId}`)
  assert.equal(actualUrl.searchParams.get('api-key'), 'test-secret-key')
  assert.equal(actualUrl.searchParams.get('filters[State]'), 'Karnataka')
  assert.equal(actualUrl.searchParams.get('filters[District]'), 'Kolar')
  assert.equal(actualUrl.searchParams.get('filters[Market]'), 'Kolar')
  assert.equal(actualUrl.searchParams.get('filters[Commodity]'), 'Tomato')
  assert.equal(actualUrl.searchParams.get('filters[Arrival_Date]'), '30/11/2026')
  assert.equal(actualUrl.searchParams.get('limit'), '2')
  assert.equal(actualUrl.searchParams.get('offset'), '0')
  assert.deepEqual(result.data[0], { state: 'Karnataka', district: 'Kolar', market: 'Kolar', commodity: 'Tomato', variety: 'Local', arrivalDate: '2026-11-30', minPrice: 1200, maxPrice: 1800, modalPrice: 1500, priceUnit: 'INR per quintal' })
  assert.equal(result.sourceUpdatedAt, '2026-11-30')
  assert.equal(JSON.stringify(result).includes('test-secret-key'), false)
})

test('maps invalid API key and resource responses to safe errors', async () => {
  for (const [status, code] of [[401, 'MARKET_UPSTREAM_AUTH'], [403, 'MARKET_UPSTREAM_AUTH'], [404, 'MARKET_UPSTREAM_RESOURCE'], [429, 'MARKET_UPSTREAM_RATE_LIMIT']]) {
    clearMarketPriceCache()
    await assert.rejects(getMarketPrices(baseQuery, config(), fetcher(async () => response({}, status))), error => error instanceof MarketDataError && error.code === code && !error.message.includes('test-secret-key'))
  }
})

test('handles empty records and pagination', async () => {
  clearMarketPriceCache()
  const result = await getMarketPrices({ limit: 50, offset: 100 }, config(), fetcher(async () => response({ records: [], total: 240 })))
  assert.deepEqual(result.data, [])
  assert.deepEqual(result.pagination, { limit: 50, offset: 100, total: 240, hasMore: true })
})

test('removes duplicate source records', async () => {
  clearMarketPriceCache()
  const result = await getMarketPrices({ ...baseQuery, limit: 50 }, config(), fetcher(async () => response({ records: [record, record], total: 2 })))
  assert.equal(result.data.length, 1)
})

test('sorts normalized prices on the requested page and sends source sort', async () => {
  clearMarketPriceCache()
  let actualUrl
  const result = await getMarketPrices({ ...baseQuery, sort: 'asc' }, config(), fetcher(async url => { actualUrl = url; return response({ records: [record, { ...record, Market: 'Mysore', Min_Price: '500', Max_Price: '800', Modal_Price: '700' }] }) }))
  assert.equal(actualUrl.searchParams.get('sort[modal_price]'), 'asc')
  assert.deepEqual(result.data.map(row => row.modalPrice), [700, 1500])
})

test('sorts highest modal prices first', async () => {
  clearMarketPriceCache()
  const result = await getMarketPrices({ ...baseQuery, sort: 'desc' }, config(), fetcher(async () => response({ records: [record, { ...record, Market: 'Mysore', Min_Price: '500', Max_Price: '800', Modal_Price: '700' }] })))
  assert.deepEqual(result.data.map(row => row.modalPrice), [1500, 700])
})

test('maps encoded official price columns and rejects invalid price ranges', () => {
  const encoded = { ...record, Min_Price: undefined, Max_Price: undefined, Min_x0020_Price: '1,200', Max_x0020_Price: '1,800', Modal_x0020_Price: '1,500' }
  assert.equal(mapMarketRecord(encoded)?.modalPrice, 1500)
  assert.equal(mapMarketRecord({ ...record, Min_Price: '1600' }), null)
  assert.equal(mapMarketRecord({ ...record, Max_Price: '1400' }), null)
})

test('builds state, district, market, and commodity selectors from source records', async () => {
  clearMarketPriceCache()
  const directory = await getMarketDirectory(config(), fetcher(async () => response({ records: [record, { ...record, Market: 'Mysore', District: 'Mysuru', State: 'Karnataka', Commodity: 'Onion' }], total: 2 })), () => Date.parse('2026-11-30T10:00:00Z'))
  assert.deepEqual(directory.states, ['Karnataka'])
  assert.deepEqual(directory.recordsByState.karnataka, ['Kolar', 'Mysuru'])
  assert.deepEqual(directory.marketsByDistrict['karnataka|kolar'], ['Kolar'])
  assert.deepEqual(directory.commodities, ['Onion', 'Tomato'])
})

test('uses a single state-filtered source request for district options and caches it', async () => {
  clearMarketPriceCache()
  let calls = 0
  let actualUrl
  const api = fetcher(async url => {
    calls++
    actualUrl = url
    return response({ records: [record], total: 2400 })
  })
  const first = await getMarketDirectory(config(), api, () => 1000, { state: 'Karnataka' })
  const second = await getMarketDirectory(config(), api, () => 2000, { state: 'Karnataka' })
  assert.equal(calls, 1)
  assert.equal(actualUrl.searchParams.get('filters[State]'), 'Karnataka')
  assert.equal(actualUrl.searchParams.get('limit'), '1000')
  assert.deepEqual(first.recordsByState.karnataka, ['Kolar'])
  assert.deepEqual(second.recordsByState.karnataka, ['Kolar'])
})

test('uses cached official directory page data when the source is rate limited', async () => {
  clearMarketPriceCache()
  const first = await getMarketDirectory(config(), fetcher(async () => response({ records: [record], total: 1 })), () => 1000, { state: 'Karnataka' })
  const stale = await getMarketDirectory(config(), fetcher(async () => response({}, 429)), () => 62_000, { state: 'Karnataka' })
  assert.deepEqual(stale.recordsByState, first.recordsByState)
})

test('uses a successful response from cache before expiry', async () => {
  clearMarketPriceCache()
  let calls = 0
  const api = fetcher(async () => { calls++; return response({ records: [record] }) })
  const first = await getMarketPrices(baseQuery, config(), api, () => 1000)
  const second = await getMarketPrices(baseQuery, config(), api, () => 2000)
  assert.equal(calls, 1)
  assert.equal(first.cache.status, 'live')
  assert.equal(second.cache.status, 'cached')
  assert.equal(second.cache.cachedAt, new Date(1000).toISOString())
})

test('fetches again after cache expiry', async () => {
  clearMarketPriceCache()
  let calls = 0
  const api = fetcher(async () => { calls++; return response({ records: [record] }) })
  await getMarketPrices(baseQuery, config(), api, () => 1000)
  await getMarketPrices(baseQuery, config(), api, () => 61_001)
  assert.equal(calls, 2)
})

test('serves explicitly stale cache when upstream fails or its key is later removed', async () => {
  clearMarketPriceCache()
  const first = await getMarketPrices(baseQuery, config(), fetcher(async () => response({ records: [record] })), () => 1000)
  const stale = await getMarketPrices(baseQuery, config(), fetcher(async () => { throw new Error('network failed') }), () => 61_001, true)
  assert.deepEqual(stale.data, first.data)
  assert.equal(stale.cache.status, 'stale')
  clearMarketPriceCache()
  await getMarketPrices(baseQuery, config(), fetcher(async () => response({ records: [record] })), () => 1000)
  const noKey = await getMarketPrices(baseQuery, config({ DATA_GOV_API_KEY: '' }), fetcher(async () => response({ records: [] })), () => 61_001)
  assert.equal(noKey.cache.status, 'stale')
})

test('reports timeout and invalid JSON safely', async () => {
  clearMarketPriceCache()
  await assert.rejects(getMarketPrices(baseQuery, config(), fetcher(async () => { const error = new Error('secret timeout'); error.name = 'TimeoutError'; throw error })), error => error instanceof MarketDataError && error.code === 'MARKET_UPSTREAM_TIMEOUT')
  clearMarketPriceCache()
  await assert.rejects(getMarketPrices(baseQuery, config(), fetcher(async () => new Response('{bad', { status: 200 }))), error => error instanceof MarketDataError && error.code === 'MARKET_INVALID_JSON')
})

test('validates resource IDs before making an upstream request', async () => {
  clearMarketPriceCache()
  let calls = 0
  await assert.rejects(getMarketPrices(baseQuery, config({ resourceId: 'https://attacker.example' }), fetcher(async () => { calls++; return response({ records: [] }) })), error => error instanceof MarketDataError && error.code === 'MARKET_RESOURCE_ID_MISSING')
  assert.equal(calls, 0)
})
