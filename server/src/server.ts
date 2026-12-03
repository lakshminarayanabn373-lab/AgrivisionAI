import { app } from './app.js'
import { connectDatabase } from './config/database.js'
import { env } from './config/env.js'

try {
  if (!env.DATA_GOV_API_KEY?.trim() || /^(your_|replace|placeholder)/i.test(env.DATA_GOV_API_KEY.trim())) console.warn(JSON.stringify({ level: 'warn', event: 'market_api_key_missing', message: 'Live mandi prices are disabled. Set DATA_GOV_API_KEY in server/.env and restart the API.' }))
  await connectDatabase()
  app.listen(env.PORT, () => console.info(`AgriVision API listening on http://localhost:${env.PORT}`))
} catch (error) {
  console.error('Could not connect to MongoDB. Check MONGODB_URI and ensure MongoDB is running.', error)
  process.exit(1)
}
