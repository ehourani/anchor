import { handleRequest } from './handler.ts'

function requireEnv(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing function secret: ${name}`)
  return value
}

const config = {
  webhookSecret: requireEnv('SUPPORT_WEBHOOK_SECRET'),
  resendApiKey: requireEnv('SUPPORT_ALERT_RESEND_API_KEY'),
  alertTo: requireEnv('SUPPORT_ALERT_TO'),
  alertFrom: 'Anchor alerts <alerts@anchortoolkit.com>',
}

Deno.serve((req) => handleRequest(req, config))
