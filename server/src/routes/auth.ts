import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import type { Response } from 'express'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { sendRegistrationNotification } from '../services/registrationNotification.js'
import { Notification } from '../models/Platform.js'

export const authRouter = Router()
const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254), password: z.string().min(8).max(128), notificationChannel: z.enum(['email', 'sms']).default('email'), phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, 'Enter the mobile number in international format, for example +919876543210.').optional() }).strict().superRefine((data, context) => {
  if (data.notificationChannel === 'sms' && !data.phone) context.addIssue({ code: 'custom', path: ['phone'], message: 'A mobile number is required for SMS notifications.' })
})
const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(8).max(128) }).strict()
function issueSession(userId: string, res: Response) {
  const token = jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: '7d' })
  res.cookie('agrivision_session', token, { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 24 * 60 * 60 * 1000 })
}
function publicUser(user: { _id: { toString: () => string }; name: string; email: string; role: string; language: string }) { return { id: user._id.toString(), name: user.name, email: user.email, role: user.role, language: user.language } }

authRouter.post('/register', async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body)
    const email = input.email.toLowerCase()
    if (await User.exists({ email })) return res.status(409).json({ message: 'An account with that email already exists.' })
    const passwordHash = await bcrypt.hash(input.password, 12)
    const user = await User.create({ name: input.name, email, phone: input.phone, notificationChannel: input.notificationChannel, passwordHash, role: 'farmer', language: 'en' })
    issueSession(user._id.toString(), res)
    try {
      await Notification.create({
        userId: user._id,
        title: 'Welcome to AgriVision',
        message: 'Your farmer account is ready. You can now explore crop guidance, market prices, and the agriculture assistant.',
        type: 'system',
      })
    } catch { console.warn('[auth] Could not save the in-app registration notification.') }
    const notification = await sendRegistrationNotification({ name: user.name, email: user.email, phone: user.phone, channel: input.notificationChannel })
    return res.status(201).json({ user: publicUser(user), notification })
  } catch (error) { next(error) }
})

authRouter.post('/login', async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body)
    const user = await User.findOne({ email: input.email.toLowerCase() }).select('+passwordHash')
    if (!user || user.status !== 'active' || !await bcrypt.compare(input.password, user.passwordHash)) return res.status(401).json({ message: 'Email or password is incorrect.' })
    issueSession(user._id.toString(), res)
    return res.json({ user: publicUser(user) })
  } catch (error) { next(error) }
})

authRouter.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try { const user = await User.findById(req.authUser!.id); if (!user) return res.status(401).json({ message: 'Account not found.' }); return res.json({ user: publicUser(user) }) } catch (error) { next(error) }
})
authRouter.post('/logout', (_req, res) => { res.clearCookie('agrivision_session', { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/' }); res.status(204).end() })
