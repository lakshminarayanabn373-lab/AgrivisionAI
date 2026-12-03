import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { CropDiagnosis } from '../models/CropDiagnosis.js'

export const specialistRouter = Router()
specialistRouter.use(requireAuth, requireRole('specialist'))
specialistRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const [total, uncertain, recent] = await Promise.all([
      CropDiagnosis.countDocuments(),
      CropDiagnosis.countDocuments({ uncertain: true }),
      CropDiagnosis.find().select('crop disease confidence uncertain createdAt userId').populate('userId', 'name').sort({ createdAt: -1 }).limit(6),
    ])
    return res.json({ metrics: { cases: total, needsReview: uncertain }, recentCases: recent.map(item => ({ id: item.id, farmer: (item.userId as unknown as { name?: string } | null)?.name || 'Farmer', crop: item.crop, disease: item.disease, confidence: item.confidence, uncertain: item.uncertain, createdAt: item.createdAt })) })
  } catch (error) { next(error) }
})
