import { Router } from 'express'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { User } from '../models/User.js'
import { CropDiagnosis } from '../models/CropDiagnosis.js'
import { Farm } from '../models/Platform.js'

export const dashboardRouter = Router()
dashboardRouter.get('/summary', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const [user, diagnosisCount, farmCount] = await Promise.all([User.findById(req.authUser!.id).select('name email role language location'), CropDiagnosis.countDocuments({ userId: req.authUser!.id }), Farm.countDocuments({ userId: req.authUser!.id })])
    if (!user) return res.status(404).json({ message: 'Account not found.' })
    const start = new Date()
    start.setUTCHours(0, 0, 0, 0)
    start.setUTCDate(start.getUTCDate() - 6)
    const dailyCounts = await CropDiagnosis.aggregate<{ _id: string; count: number }>([
      { $match: { userId: user._id, createdAt: { $gte: start } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ])
    const countByDate = new Map(dailyCounts.map(item => [item._id, item.count]))
    const diagnosisActivity = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start)
      date.setUTCDate(start.getUTCDate() + index)
      const key = date.toISOString().slice(0, 10)
      return { date: key, day: new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(date), count: countByDate.get(key) || 0 }
    })
    return res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, language: user.language }, phase: 8, metrics: { diagnoses: diagnosisCount, farms: farmCount }, diagnosisActivity, modules: { cropDoctor: 'available', assistant: 'available', weather: 'available', iot: 'simulation', market: 'available', schemes: 'available', community: 'available', soil: 'available', cropRecommendation: 'indicative', irrigation: 'indicative', pricePrediction: 'data-limited' } })
  } catch (error) { next(error) }
})
