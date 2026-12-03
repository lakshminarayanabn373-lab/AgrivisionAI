import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { User } from '../models/User.js'

export type UserRole = 'farmer' | 'specialist' | 'admin'
export interface AuthRequest extends Request { authUser?: { id: string; role: UserRole } }
export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.agrivision_session
  if (!token) return res.status(401).json({ message: 'Please log in to continue.' })
  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    if (typeof payload === 'string' || !mongoose.isValidObjectId(payload.sub)) return res.status(401).json({ message: 'Your session is invalid. Please log in again.' })
    const user = await User.findById(payload.sub).select('_id role status')
    if (!user || user.status !== 'active') return res.status(401).json({ message: 'This account is unavailable.' })
    req.authUser = { id: user.id, role: user.role as UserRole }
    next()
  } catch { return res.status(401).json({ message: 'Your session has expired. Please log in again.' }) }
}
export function requireRole(role: UserRole) { return (req: AuthRequest, res: Response, next: NextFunction) => { if (req.authUser?.role !== role) return res.status(403).json({ message: 'You do not have access to this page.' }); next() } }
