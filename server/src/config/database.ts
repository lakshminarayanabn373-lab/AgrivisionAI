import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDatabase() {
  mongoose.set('sanitizeFilter', true)
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  console.info('Connected to MongoDB')
}
