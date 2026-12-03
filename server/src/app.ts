import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { ZodError } from 'zod'
import mongoose from 'mongoose'
import { env } from './config/env.js'
import { authRouter } from './routes/auth.js'
import { adminRouter } from './routes/admin.js'
import { dashboardRouter } from './routes/dashboard.js'
import { specialistRouter } from './routes/specialist.js'
import { cropDiseaseRouter } from './routes/cropDisease.js'
import { translationRouter } from './routes/translation.js'
import { agricultureRouter } from './routes/agriculture.js'
import { mandiRouter } from './routes/mandi.js'
import multer from 'multer'

export const app = express()
app.disable('x-powered-by')
app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false)
app.use(helmet())
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }))
app.get('/api/v1/health', (_req, res) => res.json({ status: mongoose.connection.readyState === 1 ? 'ok' : 'database-unavailable', service: 'agrivision-api' }))
app.use('/api/v1/auth', authRouter)
app.use('/api/v1/dashboard', dashboardRouter)
app.use('/api/v1/crop-disease', cropDiseaseRouter)
app.use('/api/v1/translation', translationRouter)
app.use('/api/v1/admin', adminRouter)
app.use('/api/v1/specialist', specialistRouter)
// Read-only government market data is public; keep both the versioned project API and requested path.
app.use('/api/v1/mandi', mandiRouter)
app.use('/api/mandi', mandiRouter)
app.use('/api/v1', agricultureRouter)
app.use('/api/v1', (_req, res) => res.status(404).json({ message: 'This API route is not available in the current development phase.' }))

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof multer.MulterError) return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 8 MB or smaller.' : 'Upload one image using the image field.' })
  if (error instanceof Error && error.message === 'Only JPEG, PNG, or WebP images are supported.') return res.status(415).json({ message: error.message })
  if (error instanceof Error && error.message === 'Only JPEG, PNG, or WebP images are supported.') return res.status(415).json({ message: error.message })
  if (error instanceof ZodError) return res.status(400).json({ message: 'Please check the information you entered.', errors: error.issues.map(issue => ({ field: issue.path.join('.'), message: issue.message })) })
  if (error instanceof mongoose.Error.ValidationError) return res.status(400).json({ message: 'Some account details are invalid.' })
  if (error instanceof mongoose.Error || error?.code === 11000) return res.status(409).json({ message: error?.code === 11000 ? 'An account with that email already exists.' : 'The database is temporarily unavailable.' })
  console.error(error)
  return res.status(500).json({ message: 'Something went wrong. Please try again.' })
}
app.use(errorHandler)
