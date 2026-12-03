# AgriVision API setup

## data.gov.in market prices

1. Create/sign in to your account on [data.gov.in](https://data.gov.in/) and generate an API key from your profile/API key settings. Keep it in the server environment; never put it in React or commit it.
2. The market service uses the official [Variety-wise Daily Market Prices Data of Commodity](https://data.gov.in/resource/variety-wise-daily-market-prices-data-commodity) resource configured in `server/.env.example`. Verify the resource UUID and confirm that API access is enabled for your data.gov.in account before deployment. The separate [Current Daily Price API page](https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070) currently reports that its API does not exist.
3. Copy `server/.env.example` to `server/.env` if needed. Set:

   ```env
   DATA_GOV_API_KEY=your_private_key
   AGMARKNET_RESOURCE_ID=35985678-0d79-46b4-9ed6-6f13308a1d24
   MARKET_CACHE_TTL_SECONDS=300
   MARKET_API_TIMEOUT_MS=12000
   MARKET_DEFAULT_LIMIT=50
   MARKET_MAX_LIMIT=100
   ```

   `MANDI_RESOURCE_ID` and `DATA_GOV_MANDI_RESOURCE_ID` remain accepted for older local configs. Dotenv resolves `server/.env` from the server config file location. Empty or placeholder API keys trigger a sanitized startup warning and a clear 503 response for market requests.

## Start or restart

From the repository root, start the API with `npm run dev:server`; from `server/`, use `npm run dev`. To restart, stop the existing process with Ctrl+C in its terminal and run the command again. The API loads environment values at startup.

## Endpoints

Live mandi prices are read-only government data. These endpoints are public, rate-limited, and available under both `/api/mandi` and `/api/v1/mandi`:

- `GET /api/mandi/commodities`
- `GET /api/mandi/states`
- `GET /api/mandi/districts?state=Karnataka`
- `GET /api/mandi/markets?state=Karnataka&district=Kolar`
- `GET /api/mandi/prices?commodity=Tomato&state=Karnataka&district=Kolar&market=Kolar&arrivalDate=2026-11-30&sort=desc&page=1&limit=50`

Price filters accept `commodity`, `state`, `district`, `market`, `arrivalDate` (`YYYY-MM-DD`), `sort` (`asc` or `desc`), `page`, and `limit`. Results include normalized prices in INR per quintal, total/pagination metadata, source timestamps, and a cache status. Invalid rows and duplicate rows are discarded. A missing government API key or upstream failure returns a clear error; no demo prices are used.

These authenticated legacy endpoints remain available under `/api/v1`:

- `GET /api/v1/market/prices?commodity=Tomato&state=Karnataka&district=Kolar&market=Kolar&limit=50&offset=0&sort=desc`
- `GET /api/v1/market/filters?state=Karnataka&district=Kolar`
- `GET /api/v1/market/history?date=2026-11-30&commodity=Tomato`

Add `refresh=true` to bypass a fresh cache entry. The response has normalized price fields (`minPrice`, `maxPrice`, `modalPrice` in INR per quintal), pagination, source/fetch timestamps, and a `cache.status` of `live`, `cached`, or `stale`. Date is an exact `Arrival_Date` filter. Source field mapping accepts underscore, spaced, title-case, and common case variants.

The server cache is in-memory, bounded to 256 query keys, and falls back only to a successful prior response for the exact same query. Cached fallback keeps its original fetched timestamp and is explicitly marked stale. Upstream credentials and raw error bodies are never returned or logged.

## Tests and common errors

Run mocked tests with `npm test` from the repository root, or `npm test` within `server/`. Tests do not need a real API key.

- `MARKET_API_KEY_MISSING`: set a valid key in `server/.env`, then restart the API.
- `MARKET_UPSTREAM_AUTH`: data.gov.in rejected the key; check it is active and belongs to the account.
- `MARKET_UPSTREAM_RESOURCE`: verify the resource UUID on the official resource API page.
- `MARKET_UPSTREAM_RATE_LIMIT`: wait for the portal's quota window; successful cached reads remain available.
- `MARKET_UPSTREAM_TIMEOUT` / `MARKET_UPSTREAM_UNAVAILABLE`: retry later; an exact-query cached response is labelled stale when available.
