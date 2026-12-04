import mongoose, { type InferSchemaType } from 'mongoose'

const commentSchema = new mongoose.Schema({ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, authorName: { type: String, required: true }, content: { type: String, required: true, maxlength: 1200 }, createdAt: { type: Date, default: Date.now } }, { _id: true })
const communityPostSchema = new mongoose.Schema({ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, authorName: { type: String, required: true }, title: { type: String, required: true, trim: true, maxlength: 120 }, content: { type: String, required: true, trim: true, maxlength: 3000 }, category: { type: String, enum: ['Crop Diseases', 'Organic Farming', 'Irrigation', 'Market Prices', 'Government Schemes', 'Fertilizers', 'Other'], default: 'Other' }, likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], comments: { type: [commentSchema], default: [] }, status: { type: String, enum: ['published', 'hidden'], default: 'published', index: true } }, { timestamps: true })
communityPostSchema.index({ status: 1, createdAt: -1 })
export type CommunityPostDocument = InferSchemaType<typeof communityPostSchema> & { _id: mongoose.Types.ObjectId }
export const CommunityPost = mongoose.model('CommunityPost', communityPostSchema)

const conversationSchema = new mongoose.Schema({ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, title: { type: String, required: true, maxlength: 100 }, messages: [{ role: { type: String, enum: ['user', 'assistant'], required: true }, content: { type: String, required: true, maxlength: 4000 }, language: { type: String, enum: ['English', 'Kannada'], required: true }, createdAt: { type: Date, default: Date.now } }] }, { timestamps: true })
export const Conversation = mongoose.model('Conversation', conversationSchema)

const sensorReadingSchema = new mongoose.Schema({ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, deviceId: { type: String, default: 'MANUAL-DEMO' }, soilMoisture: { type: Number, min: 0, max: 100, required: true }, temperature: { type: Number, min: -20, max: 70, required: true }, humidity: { type: Number, min: 0, max: 100, required: true }, waterLevel: { type: Number, min: 0, max: 100, required: true }, lightIntensity: { type: Number, min: 0, max: 200000, required: true }, mode: { type: String, enum: ['simulation', 'sensor'], default: 'simulation' } }, { timestamps: true })
sensorReadingSchema.index({ userId: 1, createdAt: -1 })
export const SensorReading = mongoose.model('SensorReading', sensorReadingSchema)

const farmSchema = new mongoose.Schema({ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, name: { type: String, required: true, trim: true, maxlength: 80 }, areaAcres: { type: Number, required: true, min: 0.01, max: 100000 }, state: { type: String, required: true, maxlength: 80 }, district: { type: String, required: true, maxlength: 80 }, village: { type: String, maxlength: 100 }, soilType: { type: String, maxlength: 80 }, crop: { type: String, maxlength: 80 }, sowingDate: { type: Date }, harvestDate: { type: Date }, activities: [{ type: { type: String, required: true, maxlength: 60 }, note: { type: String, required: true, maxlength: 500 }, date: { type: Date, default: Date.now } }] }, { timestamps: true })
farmSchema.index({ userId: 1, createdAt: -1 })
export const Farm = mongoose.model('Farm', farmSchema)

const listingSchema = new mongoose.Schema({ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, sellerName: { type: String, required: true }, title: { type: String, required: true, trim: true, maxlength: 100 }, crop: { type: String, required: true, trim: true, maxlength: 80 }, quantity: { type: Number, required: true, min: 0.01 }, unit: { type: String, enum: ['kg', 'quintal', 'tonne', 'piece'], default: 'quintal' }, pricePerUnit: { type: Number, required: true, min: 0 }, state: { type: String, required: true, maxlength: 80 }, district: { type: String, required: true, maxlength: 80 }, description: { type: String, maxlength: 1000 }, imageUrl: { type: String, maxlength: 1000 }, status: { type: String, enum: ['active', 'closed'], default: 'active', index: true } }, { timestamps: true })
listingSchema.index({ status: 1, createdAt: -1 })
export const MarketplaceListing = mongoose.model('MarketplaceListing', listingSchema)

const marketplaceMessageSchema = new mongoose.Schema({ listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'MarketplaceListing', required: true, index: true }, senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, content: { type: String, required: true, maxlength: 1200 }, readAt: { type: Date } }, { timestamps: true })
marketplaceMessageSchema.index({ listingId: 1, createdAt: 1 })
export const MarketplaceMessage = mongoose.model('MarketplaceMessage', marketplaceMessageSchema)

const notificationSchema = new mongoose.Schema({ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, title: { type: String, required: true, maxlength: 120 }, message: { type: String, required: true, maxlength: 500 }, type: { type: String, enum: ['weather', 'diagnosis', 'system', 'community'], default: 'system' }, isRead: { type: Boolean, default: false } }, { timestamps: true })
notificationSchema.index({ userId: 1, createdAt: -1 })
export const Notification = mongoose.model('Notification', notificationSchema)

const adminCatalogSchema = new mongoose.Schema({
  type: { type: String, enum: ['scheme', 'crop'], required: true, index: true },
  level: { type: String, enum: ['Central', 'State'], default: 'Central' },
  state: { type: String, trim: true, maxlength: 80, default: '' },
  slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  summary: { type: String, required: true, trim: true, maxlength: 2000 },
  officialUrl: { type: String, trim: true, maxlength: 1000 },
  source: { type: String, trim: true, maxlength: 160 },
  status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })
adminCatalogSchema.index({ type: 1, slug: 1 }, { unique: true })
adminCatalogSchema.index({ type: 1, status: 1, title: 1 })
export const AdminCatalogEntry = mongoose.model('AdminCatalogEntry', adminCatalogSchema)

const adminAuditSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: { type: String, required: true, maxlength: 80 },
  entityType: { type: String, required: true, maxlength: 60 },
  entityId: { type: String, required: true, maxlength: 80 },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true })
adminAuditSchema.index({ createdAt: -1 })
export const AdminAuditLog = mongoose.model('AdminAuditLog', adminAuditSchema)
