import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js'
import { User } from '../models/User.js'
import { CropDiagnosis } from '../models/CropDiagnosis.js'
import { AdminAuditLog, AdminCatalogEntry, CommunityPost, Conversation, Farm, MarketplaceListing, SensorReading } from '../models/Platform.js'
import { defaultSchemes } from '../data/schemes.js'
import { writeAdminAudit } from '../services/adminAudit.js'

export const adminRouter = Router()
adminRouter.use(requireAuth, requireRole('admin'))
adminRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const start = new Date()
    start.setUTCHours(0, 0, 0, 0)
    start.setUTCDate(start.getUTCDate() - 6)
    const [farmers, activeFarmers, suspended, diagnoses, posts, aiQueries, catalog, auditCount, dailyCounts, recentActivity] = await Promise.all([
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'farmer', status: 'active' }),
      User.countDocuments({ status: 'suspended' }),
      CropDiagnosis.countDocuments(),
      CommunityPost.countDocuments({ status: 'published' }),
      Conversation.aggregate([{ $unwind: '$messages' }, { $match: { 'messages.role': 'user' } }, { $count: 'count' }]).then(result => result[0]?.count || 0),
      AdminCatalogEntry.find({ type: 'scheme' }).select('slug status').lean(),
      AdminAuditLog.countDocuments(),
      CropDiagnosis.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: start } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      ]),
      AdminAuditLog.find().populate('actorId', 'name email').sort({ createdAt: -1 }).limit(6).lean(),
    ])
    const countByDate = new Map(dailyCounts.map(item => [item._id, item.count]))
    const diagnosisActivity = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start)
      date.setUTCDate(start.getUTCDate() + index)
      const key = date.toISOString().slice(0, 10)
      return { date: key, day: new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(date), count: countByDate.get(key) || 0 }
    })
    const defaultSchemeIds = new Set(defaultSchemes.map(item => item.id))
    const archivedDefaults = catalog.filter(item => defaultSchemeIds.has(item.slug) && item.status === 'archived').length
    const extraActiveSchemes = catalog.filter(item => !defaultSchemeIds.has(item.slug) && item.status === 'active').length
    const crops = await AdminCatalogEntry.countDocuments({ type: 'crop', status: 'active' })
    return res.json({ metrics: { farmers, activeFarmers, suspended, diagnoses, posts, aiQueries, schemes: defaultSchemes.length - archivedDefaults + extraActiveSchemes, crops, adminActions: auditCount }, diagnosisActivity, recentActivity: recentActivity.map(item => ({ id: String(item._id), action: item.action, entityType: item.entityType, entityId: item.entityId, details: item.details, actor: item.actorId, createdAt: item.createdAt })), status: 'active' })
  } catch (error) { next(error) }
})
adminRouter.get('/users', async (req, res, next) => { try { const page = Math.max(1, Number(req.query.page) || 1); const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20)); const [users, total] = await Promise.all([User.find().select('name email role status createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments()]); return res.json({ users, page, limit, total }) } catch (error) { next(error) } })
adminRouter.get('/diagnoses', async (req, res, next) => { try { const page = Math.max(1, Number(req.query.page) || 1); const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20)); const [diagnoses, total] = await Promise.all([CropDiagnosis.find().populate('userId', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), CropDiagnosis.countDocuments()]); return res.json({ diagnoses: diagnoses.map(item => ({ id: item.id, user: item.userId, crop: item.crop, disease: item.disease, confidence: item.confidence, uncertain: item.uncertain, modelVersion: item.modelVersion, createdAt: item.createdAt })), page, limit, total }) } catch (error) { next(error) } })
adminRouter.get('/community/posts', async (req, res, next) => { try { const page = Math.max(1, Number(req.query.page) || 1); const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20)); const [posts, total] = await Promise.all([CommunityPost.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), CommunityPost.countDocuments()]); return res.json({ posts, page, limit, total }) } catch (error) { next(error) } })
adminRouter.get('/reports', async (_req, res, next) => {
  try {
    const [users, farmers, activeFarmers, suspended, diagnoses, communityPosts, conversations, farms, listings, sensorReadings, adminActions, questions] = await Promise.all([
      User.countDocuments(), User.countDocuments({ role: 'farmer' }), User.countDocuments({ role: 'farmer', status: 'active' }), User.countDocuments({ status: 'suspended' }),
      CropDiagnosis.countDocuments(), CommunityPost.countDocuments(), Conversation.countDocuments(), Farm.countDocuments(), MarketplaceListing.countDocuments(), SensorReading.countDocuments(), AdminAuditLog.countDocuments(),
      Conversation.aggregate([{ $unwind: '$messages' }, { $match: { 'messages.role': 'user' } }, { $count: 'count' }]).then(result => result[0]?.count || 0),
    ])
    const [schemes, crops] = await Promise.all([AdminCatalogEntry.find({ type: 'scheme' }).select('slug status').lean(), AdminCatalogEntry.countDocuments({ type: 'crop', status: 'active' })])
    const baseIds = new Set(defaultSchemes.map(item => item.id))
    const activeSchemes = defaultSchemes.length - schemes.filter(item => baseIds.has(item.slug) && item.status === 'archived').length + schemes.filter(item => !baseIds.has(item.slug) && item.status === 'active').length
    return res.json({ users, farmers, activeFarmers, suspended, diagnoses, communityPosts, conversations, questions, farms, listings, sensorReadings, schemes: activeSchemes, crops, adminActions, generatedAt: new Date().toISOString() })
  } catch (error) { return next(error) }
})

const catalogTypeSchema = z.enum(['scheme', 'crop'])
const catalogInputSchema = z.object({
  type: catalogTypeSchema,
  level: z.enum(['Central', 'State']).optional(),
  state: z.string().trim().max(80).optional(),
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(5).max(2000),
  officialUrl: z.string().url().max(1000).optional().or(z.literal('')),
  source: z.string().trim().max(160).optional(),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
}).strict()
const catalogPatchSchema = z.object({
  level: z.enum(['Central', 'State']).optional(),
  state: z.string().trim().max(80).optional(),
  title: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  summary: z.string().trim().min(5).max(2000).optional(),
  officialUrl: z.string().url().max(1000).optional().or(z.literal('')),
  source: z.string().trim().max(160).optional(),
  status: z.enum(['active', 'archived']).optional(),
}).strict().refine(value => Object.keys(value).length > 0)
const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120)

adminRouter.get('/activity', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30))
    const [items, total] = await Promise.all([AdminAuditLog.find().populate('actorId', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), AdminAuditLog.countDocuments()])
    return res.json({ activity: items.map(item => ({ id: String(item._id), action: item.action, entityType: item.entityType, entityId: item.entityId, details: item.details, actor: item.actorId, createdAt: item.createdAt })), page, limit, total })
  } catch (error) { return next(error) }
})

adminRouter.get('/catalog', async (req, res, next) => {
  const type = catalogTypeSchema.safeParse(req.query.type)
  if (!type.success) return res.status(400).json({ message: 'Choose scheme or crop catalog.' })
  try {
    const entries = await AdminCatalogEntry.find({ type: type.data }).sort({ title: 1 }).lean()
    const bySlug = new Map(entries.map(item => [item.slug, item]))
    const builtIns = type.data === 'scheme' ? defaultSchemes.map(item => {
      const saved = bySlug.get(item.id)
      return { id: item.id, type: 'scheme', level: item.level, state: item.state, title: saved?.title || item.name, category: saved?.category || item.category, summary: saved?.summary || item.summary, officialUrl: saved?.officialUrl || item.officialUrl, source: saved?.source || item.source, status: saved?.status || 'active', builtIn: true, updatedAt: saved?.updatedAt || null }
    }) : []
    const custom = entries.filter(item => type.data === 'crop' || !defaultSchemes.some(base => base.id === item.slug)).map(item => ({ id: item.slug, type: item.type, level: item.level || 'Central', state: item.state || '', title: item.title, category: item.category, summary: item.summary, officialUrl: item.officialUrl || '', source: item.source || '', status: item.status, builtIn: false, updatedAt: item.updatedAt }))
    return res.json({ entries: [...builtIns, ...custom] })
  } catch (error) { return next(error) }
})

adminRouter.post('/catalog', async (req: AuthRequest, res, next) => {
  const parsed = catalogInputSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Enter a title, category, summary, and a valid optional source URL.' })
  try {
    const slug = parsed.data.slug || slugify(parsed.data.title)
    const entry = await AdminCatalogEntry.create({ ...parsed.data, slug, officialUrl: parsed.data.officialUrl || undefined, createdBy: req.authUser!.id, updatedBy: req.authUser!.id })
    await writeAdminAudit(req.authUser!.id, 'catalog.created', parsed.data.type, entry.id, { title: entry.title, slug: entry.slug })
    return res.status(201).json({ entry })
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) return res.status(409).json({ message: 'A catalog entry with that name already exists.' })
    return next(error)
  }
})

adminRouter.patch('/catalog/:type/:slug', async (req: AuthRequest, res, next) => {
  const type = catalogTypeSchema.safeParse(req.params.type)
  const parsed = catalogPatchSchema.safeParse(req.body)
  if (!type.success || !parsed.success) return res.status(400).json({ message: 'Catalog update is invalid.' })
  try {
    const slug = req.params.slug!
    const saved = await AdminCatalogEntry.findOne({ type: type.data, slug })
    const base = type.data === 'scheme' ? defaultSchemes.find(item => item.id === slug) : undefined
    if (!saved && !base) return res.status(404).json({ message: 'Catalog entry not found.' })
    const initial = saved ? {} : { type: type.data, slug, title: base!.name, level: base!.level, state: base!.state, category: base!.category, summary: base!.summary, officialUrl: base!.officialUrl, source: base!.source, createdBy: req.authUser!.id }
    const entry = await AdminCatalogEntry.findOneAndUpdate({ type: type.data, slug }, { $set: { ...parsed.data, updatedBy: req.authUser!.id }, $setOnInsert: initial }, { upsert: true, new: true, runValidators: true })
    await writeAdminAudit(req.authUser!.id, parsed.data.status === 'archived' ? 'catalog.archived' : 'catalog.updated', type.data, slug, { changedFields: Object.keys(parsed.data) })
    return res.json({ entry })
  } catch (error) { return next(error) }
})
