import { config as loadDotenv } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const serverEnvPath = resolve(dirname(fileURLToPath(import.meta.url)), '../../.env')
loadDotenv({ path: serverEnvPath })

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(5001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
  RESEND_API_KEY: z.string().optional(),
  NOTIFICATION_FROM_EMAIL: z.preprocess(value => value === '' ? undefined : value, z.string().email().optional()),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_FROM_NUMBER: z.string().optional(),
  DATA_GOV_API_KEY: z.string().optional(),
  AGMARKNET_RESOURCE_ID: z.string().optional(),
  MANDI_RESOURCE_ID: z.string().optional(),
  DATA_GOV_MANDI_RESOURCE_ID: z.string().optional(),
  MANDI_API_BASE_URL: z.string().url().default('https://mandi-api.onrender.com/v1'),
  MARKET_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).max(86400).default(300),
  MARKET_API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(12000),
  MARKET_DEFAULT_LIMIT: z.coerce.number().int().min(1).max(1000).default(50),
  MARKET_MAX_LIMIT: z.coerce.number().int().min(1).max(1000).default(100),
})
const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid server environment configuration:', parsed.error.flatten().fieldErrors)
  throw new Error('Server environment configuration is invalid. Copy server/.env.example and set required values.')
}
if (parsed.data.NODE_ENV === 'production' && /^mongodb(?:\+srv)?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|\[?::1\])(?::|\/|$)/i.test(parsed.data.MONGODB_URI)) {
  console.error('Invalid server environment configuration: MONGODB_URI points to localhost. Set it to a reachable hosted MongoDB database in the deployment environment.')
  throw new Error('MONGODB_URI must point to a hosted MongoDB database in production.')
}
export const env = parsed.data
export const mandiResourceId = env.AGMARKNET_RESOURCE_ID?.trim() || env.MANDI_RESOURCE_ID?.trim() || env.DATA_GOV_MANDI_RESOURCE_ID?.trim() || '35985678-0d79-46b4-9ed6-6f13308a1d24'
