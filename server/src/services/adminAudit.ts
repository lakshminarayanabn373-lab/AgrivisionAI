import { AdminAuditLog } from '../models/Platform.js'

export async function writeAdminAudit(actorId: string, action: string, entityType: string, entityId: string, details: Record<string, unknown> = {}) {
  try {
    await AdminAuditLog.create({ actorId, action, entityType, entityId, details })
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', event: 'admin_audit_write_failed', action, entityType, entityId }))
    throw error
  }
}
