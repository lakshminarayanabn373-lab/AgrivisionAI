# API reference (Phases 1–2)

Base URL: `/api/v1`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | API and database status |
| POST | `/auth/register` | Public | Create a farmer account; sets HTTP-only session cookie |
| POST | `/auth/login` | Public | Authenticate and set session cookie |
| GET | `/auth/me` | Signed in | Return current user's public profile |
| POST | `/auth/logout` | Public | Clear the session cookie |
| GET | `/dashboard/summary` | Signed in | Current account and Phase 1 module status |
| POST | `/crop-disease/predict` | Farmer | Upload `image` (JPEG, PNG, WebP; max 8 MB), call the real AI model, and save diagnosis history |
| GET | `/crop-disease/history?page=1&limit=10` | Farmer | Paginated current-user diagnosis history |
| GET | `/crop-disease/:id` | Owning farmer | Read one diagnosis |
| GET | `/crop-disease/:id/image` | Owning farmer | Read the locally stored image for a diagnosis |
| GET | `/crop-disease/model-status` | Farmer | Check whether the AI model is loaded |
| POST | `/translation/translate` | Signed in | Translate up to 1,200 characters between English and the 22 scheduled Indian languages using the server-side Gemini key |
| GET | `/admin/dashboard` | Admin | Live farmer/diagnosis totals and 7-day diagnosis history |
| GET | `/admin/users?page=1&limit=20` | Admin | Paginated user list |
| GET | `/admin/diagnoses?page=1&limit=20` | Admin | Paginated diagnosis review list |

Registration accepts `name`, `email`, and `password`; it does not accept role. The session token is an HTTP-only cookie and is never returned in JSON. All requests from the Vite app include credentials.

The model service returns a 503 if the real model has not loaded; there are no mock predictions. `severity` is `not_assessed` because the classifier does not assess severity. Uploaded images are stored outside MongoDB in `server/uploads/diagnoses` and are served only after an ownership check. Diagnosis history and image reads are paginated or owner-scoped.

Translation requires `GEMINI_API_KEY` in the Node server environment. The key never reaches the browser. Translation requests are limited to 12 per 15 minutes per client and are sent to Google's Gemini Interactions API; the translator UI advises users not to submit sensitive information. The default model is `gemini-3.8-flash`, configurable with `GEMINI_MODEL`.

## Agriculture modules

All of these routes require a signed-in account unless marked Admin or Specialist.

## Live mandi prices

Read-only government price endpoints are rate-limited and public under `/api/mandi` and `/api/v1/mandi`:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/mandi/commodities` | List commodities in the cached official market directory |
| GET | `/api/mandi/states` | List states supported by the keyless Mandi Price API (five states in v1) |
| GET | `/api/mandi/districts?state=Karnataka` | List available districts for one state |
| GET | `/api/mandi/markets?state=Karnataka&district=Kolar` | List available markets for one district |
| GET | `/api/mandi/prices?commodity=Tomato&state=Karnataka&arrivalDate=2026-11-30&sort=desc&page=1&limit=50` | Fetch sorted, validated, paginated government price records |
| GET | `/api/mandi/prices/history?state=Karnataka&commodity=Tomato&from=2026-01-01&to=2026-11-30` | Fetch the source-provided price history and trends |

The default upstream is the keyless `https://mandi-api.onrender.com/v1` service, configured by `MANDI_API_BASE_URL`. It is documented as sourcing prices from data.gov.in and currently supports Maharashtra, Uttar Pradesh, Punjab, Madhya Pradesh, and Karnataka. Responses are normalized and cached in memory; stale data is labelled. When a valid `DATA_GOV_API_KEY` and `AGMARKNET_RESOURCE_ID` are configured, the existing direct data.gov.in adapter remains available as a fallback for price and directory requests. No demo prices are generated.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/weather/current?location=Kolar` | Geocode a location and return current Open-Meteo conditions plus a seven-day forecast |
| POST | `/assistant/chat` | Ask Gemini an English or Kannada question; conversation is stored per account |
| GET | `/assistant/conversations` | List the current user's conversations |
| GET | `/assistant/conversations/:id` | Read an owned conversation |
| GET | `/market/prices?commodity=Tomato&state=Karnataka&limit=50&offset=0&sort=desc` | Fetch normalized, paginated official mandi prices |
| GET | `/market/filters?state=Karnataka` | Return state/district/market/commodity options observed in source results |
| GET | `/market/history?date=2026-11-30&commodity=Tomato` | Fetch records for one source arrival date |
| GET | `/schemes?q=insurance&level=State&state=Telangana` | Search official scheme links; optional `level` (`Central` or `State`) and `state` filters |
| POST | `/soil/analyze` | Run transparent, non-lab soil screening on user-entered values |
| POST | `/crop-recommendation/predict` | Return broad, uncalibrated rule-based options, not an ML prediction |
| POST | `/irrigation/recommend` | Return a threshold advisory; does not control a pump |
| GET / POST | `/iot/readings` | List/save user-entered sensor simulation readings |
| POST | `/iot/pump/simulate` | Change simulated pump state only |
| GET / POST / DELETE | `/farms` | List, create, or delete current-user farm records |
| POST | `/farms/:id/activities` | Add an activity to an owned farm |
| GET / POST | `/community/posts` | Browse/create farmer discussions |
| POST | `/community/posts/:id/comments` | Comment on a published discussion |
| POST | `/community/posts/:id/like` | Toggle a like on a published discussion |
| DELETE | `/community/posts/:id` | Delete an owned discussion |
| GET / POST / DELETE | `/marketplace/listings` | Browse, create, or delete crop listings |
| GET | `/reports/summary` | Current-user diagnoses, farms, and simulation counts |
| GET | `/reports/export?type=diagnoses` | Export diagnoses, farms, or simulated readings as CSV |
| GET | `/notifications` | List current-user notifications |
| PATCH | `/notifications/:id/read` | Mark an owned notification read |
| PATCH | `/admin/users/:id/status` | Admin activate/suspend user |
| PATCH | `/admin/community/posts/:id/moderate` | Admin publish/hide a post |
| GET | `/admin/reports` | Admin platform record totals |
| GET | `/admin/activity` | Paginated administrator audit log |
| GET | `/admin/catalog?type=scheme` | Admin list/editable official scheme entries; use `type=crop` for crop references |
| POST | `/admin/catalog` | Admin add a scheme or crop reference |
| PATCH | `/admin/catalog/:type/:slug` | Admin update or archive/restore a scheme or crop reference |

Weather is live model output and includes its fetch timestamp. Mandi records use the configured official data.gov.in resource and require `DATA_GOV_API_KEY` in `server/.env`; `AGMARKNET_RESOURCE_ID` selects the UUID (legacy resource variable names remain supported). Results and the source-derived geography directory are cached in memory for `MARKET_CACHE_TTL_SECONDS`; stale price fallback is labelled and retains the original source timestamp. Invalid and duplicate price records are dropped. The client does not show fabricated prices. Scheme entries link to official portals and do not assess eligibility. Soil, crop recommendation, and irrigation responses are explicitly indicative. IoT readings are simulation-only unless a real sensor integration is added.
