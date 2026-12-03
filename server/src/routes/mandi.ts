import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { env, mandiResourceId } from '../config/env.js'
import { findIndianStateName, getMarketDirectory, getMarketPrices, INDIAN_STATES_AND_UTS, LAST_KNOWN_MANDI_COMMODITIES, MarketDataError, toDisplayStateName, toMandiStateName } from '../services/marketPrices.js'
import { getOpenMandiCommodities, getOpenMandiHistory, getOpenMandiMarkets, getOpenMandiPrices, OpenMandiApiError } from '../services/openMandiApi.js'

export const mandiRouter = Router()
mandiRouter.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 90, standardHeaders: 'draft-7', legacyHeaders: false }))

const serviceConfig = {
  DATA_GOV_API_KEY: env.DATA_GOV_API_KEY,
  resourceId: mandiResourceId,
  MARKET_CACHE_TTL_SECONDS: env.MARKET_CACHE_TTL_SECONDS,
  MARKET_API_TIMEOUT_MS: env.MARKET_API_TIMEOUT_MS,
}
const hasDataGovKey = Boolean(env.DATA_GOV_API_KEY?.trim() && !/^(your_|replace|placeholder)/i.test(env.DATA_GOV_API_KEY.trim()))

function sendMarketError(error: unknown, res: import('express').Response) {
  if (error instanceof OpenMandiApiError) return res.status(502).json({ success: false, source: 'mandi-api.onrender.com', code: 'MANDI_API_UNAVAILABLE', message: error.message })
  if (error instanceof MarketDataError) return res.status(error.status).json({ success: false, source: 'data.gov.in', code: error.code, message: error.message })
  console.error(JSON.stringify({ level: 'error', event: 'mandi_api_unexpected_error' }))
  return res.status(502).json({ success: false, source: 'data.gov.in', code: 'MARKET_UPSTREAM_UNAVAILABLE', message: 'The government market-price service is unavailable. Please try again.' })
}

async function readDirectory(res: import('express').Response, context: string, filters: { state?: string; district?: string } = {}) {
  try { return await getMarketDirectory(serviceConfig, fetch, Date.now, filters) }
  catch (error) {
    if (error instanceof MarketDataError) {
      const cause = error.code === 'MARKET_API_KEY_MISSING'
        ? 'The data.gov.in API key is not configured.'
        : error.code === 'MARKET_RESOURCE_ID_MISSING'
          ? 'The AGMARKNET resource is not configured.'
          : 'Government mandi records are temporarily unavailable.'
      res.status(error.status).json({ success: false, source: 'data.gov.in', code: error.code, message: `Could not load ${context}. ${cause}` })
      return null
    }
    sendMarketError(error, res)
    return null
  }
}

mandiRouter.get('/commodities', async (_req, res) => {
  try { return res.json({ success: true, source: 'mandi-api.onrender.com', ...(await getOpenMandiCommodities({})) }) }
  catch (error) {
    if (hasDataGovKey) {
      try {
        const directory = await getMarketDirectory(serviceConfig)
        return res.json({ success: true, source: 'data.gov.in', commodities: directory.commodities, fetchedAt: directory.fetchedAt, sourceUpdatedAt: directory.sourceUpdatedAt })
      } catch { /* Keep the last known names available when both sources are throttled. */ }
    }
    return res.json({
      success: true,
      source: 'last-known official commodity catalogue',
      commodities: LAST_KNOWN_MANDI_COMMODITIES,
      message: 'Live commodity options are temporarily unavailable. Showing the last-known catalogue; prices still require a live government data response.',
      upstreamCode: error instanceof OpenMandiApiError ? 'MANDI_API_UNAVAILABLE' : undefined,
    })
  }
})

mandiRouter.get('/states', async (_req, res) => {
  return res.json({ success: true, source: 'static master list', states: INDIAN_STATES_AND_UTS })
})

mandiRouter.get('/districts', async (req, res) => {
  const parsed = z.object({ state: z.string().trim().min(1).max(80) }).strict().safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Choose a valid state to load districts.' })
  const state = findIndianStateName(parsed.data.state)
  if (!state) return res.status(400).json({ success: false, message: 'Choose a state from the Indian state and union territory list.' })
  try {
    const { markets } = await getOpenMandiMarkets(state)
    const districts = [...new Set(markets.map(item => item.district).filter(Boolean))].sort((a, b) => a.localeCompare(b))
    return res.json({ success: true, source: 'mandi-api.onrender.com', state, districts })
  } catch (error) { if (!hasDataGovKey) return sendMarketError(error, res) }
  const directory = await readDirectory(res, `districts for ${state}`, { state: toMandiStateName(state) })
  if (directory) {
    const sourceState = toMandiStateName(state)
    const displayState = toDisplayStateName(sourceState)
    const districts = directory.recordsByState[displayState.toLowerCase()] || []
    return res.json({ success: true, source: 'data.gov.in', state, districts, message: districts.length ? undefined : `No mandi districts are currently available for ${state}.`, fetchedAt: directory.fetchedAt })
  }
})

mandiRouter.get('/markets', async (req, res) => {
  const parsed = z.object({ state: z.string().trim().min(1).max(80), district: z.string().trim().min(1).max(80) }).strict().safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Choose a valid state and district to load markets.' })
  const state = findIndianStateName(parsed.data.state)
  if (!state) return res.status(400).json({ success: false, message: 'Choose a state from the Indian state and union territory list.' })
  try {
    const { markets } = await getOpenMandiMarkets(state)
    return res.json({ success: true, source: 'mandi-api.onrender.com', state, district: parsed.data.district, markets: markets.filter(item => item.district.toLowerCase() === parsed.data.district.toLowerCase()).map(item => item.market) })
  } catch (error) { if (!hasDataGovKey) return sendMarketError(error, res) }
  const directory = await readDirectory(res, `markets for ${parsed.data.district}, ${state}`, { state: toMandiStateName(state), district: parsed.data.district })
  if (directory) {
    const sourceState = toMandiStateName(state)
    const displayState = toDisplayStateName(sourceState)
    const key = `${displayState.toLowerCase()}|${parsed.data.district.trim().toLowerCase()}`
    const markets = directory.marketsByDistrict[key] || []
    return res.json({ success: true, source: 'data.gov.in', state, district: parsed.data.district, markets, message: markets.length ? undefined : `No mandi markets are currently available for ${parsed.data.district}, ${state}.`, fetchedAt: directory.fetchedAt })
  }
})

const priceQuery = z.object({
  commodity: z.string().trim().min(1).max(80).optional(),
  state: z.string().trim().min(1).max(80).optional(),
  district: z.string().trim().min(1).max(80).optional(),
  market: z.string().trim().min(1).max(100).optional(),
  arrivalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sort: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(env.MARKET_MAX_LIMIT).default(env.MARKET_DEFAULT_LIMIT),
  refresh: z.enum(['true', 'false', '1', '0']).default('false'),
}).strict()

mandiRouter.get('/prices', async (req, res) => {
  const parsed = priceQuery.safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Market price filters are invalid. Check commodity, state, district, market, arrival date, sort, page, and limit.' })
  const { page, limit, arrivalDate, refresh, ...filters } = parsed.data
  try {
    const result = await getOpenMandiPrices({ ...filters, date: arrivalDate, limit, offset: (page - 1) * limit }, refresh === 'true' || refresh === '1')
    return res.json({ ...result, page, resultsCount: result.data.length })
  } catch (error) {
    if (!hasDataGovKey) return sendMarketError(error, res)
    // Keep the documented data.gov.in adapter available as a configured fallback.
  }
  try {
    const result = await getMarketPrices({ ...filters, state: filters.state ? toMandiStateName(filters.state) : undefined, date: arrivalDate, limit, offset: (page - 1) * limit }, serviceConfig, fetch, Date.now, refresh === 'true' || refresh === '1')
    return res.json({ ...result, page, resultsCount: result.data.length })
  } catch (error) { return sendMarketError(error, res) }
})

mandiRouter.get('/prices/history', async (req, res) => {
  const parsed = z.object({ state: z.string().trim().min(1).max(80), commodity: z.string().trim().min(1).max(80), market: z.string().trim().max(100).optional(), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).strict().safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Choose a state and commodity, with optional market and date range.' })
  try { return res.json(await getOpenMandiHistory(parsed.data)) }
  catch (error) { return sendMarketError(error, res) }
})
