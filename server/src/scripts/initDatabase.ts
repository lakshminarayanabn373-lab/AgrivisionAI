import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import '../models/User.js'
import '../models/CropDiagnosis.js'
import '../models/Platform.js'

try {
  await connectDatabase()

  const models = mongoose.modelNames().map(name => mongoose.model(name))
  for (const model of models) {
    await model.init()
    console.info(`Initialized collection: ${model.collection.name}`)
  }

  console.info(`Initialized ${models.length} AgriVision collections and their schema indexes.`)
} catch (error) {
  console.error('Could not initialize the database. Check MONGODB_URI and Atlas network access.', error)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
