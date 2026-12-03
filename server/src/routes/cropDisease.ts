import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Router } from 'express'
import type { Request } from 'express'
import axios from 'axios'
import FormData from 'form-data'
import multer from 'multer'
import { rateLimit } from 'express-rate-limit'
import mongoose from 'mongoose'
import { fileTypeFromBuffer } from 'file-type'
import { env } from '../config/env.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { CropDiagnosis } from '../models/CropDiagnosis.js'

export const cropDiseaseRouter = Router()
cropDiseaseRouter.use(requireAuth)

const MAX_IMAGE_BYTES = 8 * 1024 * 1024
const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp'])
const extensionByMime: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0 }, fileFilter: (_req: Request, file, callback) => {
  if (!allowedMime.has(file.mimetype)) return callback(new Error('Upload a JPEG, PNG, or WebP plant image.'))
  callback(null, true)
} })
const imageDirectory = fileURLToPath(new URL('../../uploads/diagnoses/', import.meta.url))
const imageUrl = (id: string) => `/api/v1/crop-disease/${id}/image`
const predictionLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many image analyses. Please wait before trying again.' } })

function getServiceErrorDetail(error: unknown, status: number): string | undefined {
  if (!axios.isAxiosError(error) || error.response?.status !== status) return undefined
  const data: unknown = error.response.data
  if (typeof data !== 'object' || data === null || !('detail' in data)) return undefined
  return typeof data.detail === 'string' ? data.detail : undefined
}

function toPublicDiagnosis(doc: any) {
  return { id: doc.id, imageUrl: imageUrl(doc.id), crop: doc.crop, disease: doc.disease, confidence: doc.confidence, uncertain: doc.uncertain, severity: doc.severity, symptoms: doc.symptoms, causes: doc.causes, treatment: doc.treatment, prevention: doc.prevention, modelVersion: doc.modelVersion, createdAt: doc.createdAt }
}

cropDiseaseRouter.get('/model-status', async (_req, res) => {
  try {
    const response = await axios.get(`${env.AI_SERVICE_URL}/health`, { timeout: 4000 })
    return res.json({ available: response.data?.model_ready === true, modelId: response.data?.model_id, revision: response.data?.model_revision })
  } catch {
    return res.json({ available: false, message: 'The AI service is not reachable.' })
  }
})

cropDiseaseRouter.post('/predict', predictionLimit, upload.single('image'), async (req: AuthRequest, res, next) => {
  let savedPath: string | undefined
  try {
    const file = req.file
    if (!file) return res.status(400).json({ message: 'Choose a plant image to continue.' })
    const detectedType = await fileTypeFromBuffer(file.buffer)
    if (!detectedType || !allowedMime.has(detectedType.mime) || detectedType.mime !== file.mimetype) return res.status(415).json({ message: 'The file contents do not match a supported JPEG, PNG, or WebP image.' })

    const form = new FormData()
    form.append('file', file.buffer, { filename: `plant-leaf${extensionByMime[detectedType.mime]}`, contentType: detectedType.mime })
    let result
    try {
      const response = await axios.post(`${env.AI_SERVICE_URL}/predict`, form, { headers: form.getHeaders(), timeout: 120_000, maxBodyLength: MAX_IMAGE_BYTES + 1024, maxContentLength: MAX_IMAGE_BYTES + 1024 })
      result = response.data
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 503) return res.status(503).json({ message: getServiceErrorDetail(error, 503) || 'The crop model is unavailable. Try again when the AI service is ready.' })
      if (axios.isAxiosError(error) && error.response?.status === 415) return res.status(415).json({ message: getServiceErrorDetail(error, 415) || 'The image format is not supported.' })
      if (axios.isAxiosError(error) && error.response?.status === 413) return res.status(413).json({ message: 'Image must be 8 MB or smaller.' })
      if (axios.isAxiosError(error) && !error.response) return res.status(503).json({ message: 'The AI service is not reachable. Start the Python service and try again.' })
      throw error
    }

    if (typeof result?.confidence !== 'number' || !Number.isFinite(result.confidence) || result.confidence < 0 || result.confidence > 1 || typeof result?.crop !== 'string' || typeof result?.disease !== 'string' || typeof result?.model_version !== 'string') return res.status(502).json({ message: 'The AI service returned an invalid prediction.' })

    const diagnosisId = new mongoose.Types.ObjectId()
    const imageKey = randomUUID()
    const filePath = path.join(imageDirectory, imageKey + extensionByMime[detectedType.mime])
    await mkdir(imageDirectory, { recursive: true })
    await writeFile(filePath, file.buffer, { flag: 'wx' })
    savedPath = filePath
    const diagnosis = await CropDiagnosis.create({
      _id: diagnosisId,
      userId: req.authUser!.id,
      imageKey,
      imageMime: detectedType.mime,
      crop: result.crop,
      disease: result.disease,
      confidence: result.confidence,
      uncertain: result.uncertain === true,
      severity: 'not_assessed',
      symptoms: Array.isArray(result.symptoms) ? result.symptoms : [],
      causes: Array.isArray(result.causes) ? result.causes : [],
      treatment: Array.isArray(result.treatment) ? result.treatment : [],
      prevention: Array.isArray(result.prevention) ? result.prevention : [],
      modelVersion: result.model_version,
    })
    return res.status(201).json({ diagnosis: toPublicDiagnosis(diagnosis), disclaimer: result.disclaimer || 'AI results are indicative and should be confirmed locally.' })
  } catch (error) {
    if (savedPath) await unlink(savedPath).catch(() => undefined)
    return next(error)
  }
})

cropDiseaseRouter.get('/history', async (req: AuthRequest, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10))
    const filter = { userId: req.authUser!.id }
    const [items, total] = await Promise.all([CropDiagnosis.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), CropDiagnosis.countDocuments(filter)])
    return res.json({ diagnoses: items.map(toPublicDiagnosis), page, limit, total, pages: Math.ceil(total / limit) })
  } catch (error) { return next(error) }
})

cropDiseaseRouter.get('/:id/image', async (req: AuthRequest, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Diagnosis not found.' })
    const diagnosis = await CropDiagnosis.findOne({ _id: req.params.id, userId: req.authUser!.id }).select('+imageKey +imageMime')
    if (!diagnosis) return res.status(404).json({ message: 'Diagnosis not found.' })
    const filePath = path.join(imageDirectory, diagnosis.imageKey + extensionByMime[diagnosis.imageMime])
    const image = await readFile(filePath).catch(() => null)
    if (!image) return res.status(404).json({ message: 'The saved image is no longer available.' })
    res.setHeader('Cache-Control', 'private, max-age=3600')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    return res.type(diagnosis.imageMime).send(image)
  } catch (error) { return next(error) }
})

cropDiseaseRouter.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Diagnosis not found.' })
    const diagnosis = await CropDiagnosis.findOne({ _id: req.params.id, userId: req.authUser!.id })
    if (!diagnosis) return res.status(404).json({ message: 'Diagnosis not found.' })
    return res.json({ diagnosis: toPublicDiagnosis(diagnosis) })
  } catch (error) { return next(error) }
})
