import mongoose, { type InferSchemaType } from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  phone: { type: String, trim: true, maxlength: 20 },
  notificationChannel: { type: String, enum: ['email', 'sms'], default: 'email' },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['farmer', 'specialist', 'admin'], default: 'farmer', required: true },
  language: { type: String, enum: ['en', 'kn'], default: 'en' },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
}, { timestamps: true, versionKey: false })

export type UserDocument = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId }
export const User = mongoose.model('User', userSchema)
