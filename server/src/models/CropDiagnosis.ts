import mongoose from 'mongoose'

const cropDiagnosisSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  imageKey: { type: String, required: true, unique: true, select: false },
  imageMime: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true, select: false },
  crop: { type: String, required: true, maxlength: 80 },
  disease: { type: String, required: true, maxlength: 160 },
  confidence: { type: Number, required: true, min: 0, max: 1 },
  uncertain: { type: Boolean, required: true },
  severity: { type: String, enum: ['not_assessed'], default: 'not_assessed' },
  symptoms: { type: [String], default: [] },
  causes: { type: [String], default: [] },
  treatment: { type: [String], default: [] },
  prevention: { type: [String], default: [] },
  modelVersion: { type: String, required: true, maxlength: 160 },
}, { timestamps: true, versionKey: false })

cropDiagnosisSchema.index({ userId: 1, createdAt: -1 })
export const CropDiagnosis = mongoose.model('CropDiagnosis', cropDiagnosisSchema)
