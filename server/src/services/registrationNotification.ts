import { env } from '../config/env.js'

export type RegistrationNotificationResult = 'sent' | 'not_configured' | 'failed'

export async function sendRegistrationNotification(input: { name: string; email: string; phone?: string | null; channel: 'email' | 'sms' }): Promise<RegistrationNotificationResult> {
  try {
    if (input.channel === 'email') {
      if (!env.RESEND_API_KEY || !env.NOTIFICATION_FROM_EMAIL) return 'not_configured'
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: `AgriVision AI <${env.NOTIFICATION_FROM_EMAIL}>`,
          to: [input.email],
          subject: 'Welcome to AgriVision AI',
          text: `Hello ${input.name},\n\nYour AgriVision farmer account is ready. Sign in to explore crop guidance, weather, market information, and your AI agriculture assistant.\n\nAgriVision AI`,
        }),
        signal: AbortSignal.timeout(10000),
      })
      return response.ok ? 'sent' : 'failed'
    }

    if (!input.phone || !env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM_NUMBER) return 'not_configured'
    const body = new URLSearchParams({ To: input.phone, From: env.TWILIO_FROM_NUMBER, Body: `Welcome to AgriVision AI, ${input.name}! Your farmer account is ready. Sign in to explore your agriculture tools.` })
    const credentials = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64')
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(10000),
    })
    return response.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
