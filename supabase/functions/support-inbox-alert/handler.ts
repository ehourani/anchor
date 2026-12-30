// Tells the owner that a message has arrived in the support inbox.
//
// Resend calls this webhook for each email the inbox receives. Support messages
// can be sensitive, so the alert never says who wrote or what about, and nothing
// from the webhook payload is logged.

export interface AlertConfig {
  webhookSecret: string
  resendApiKey: string
  alertTo: string
  alertFrom: string
}

const TOLERANCE_SECONDS = 5 * 60

const bytesFromBase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0))

/** Verifies a Svix signature (the scheme Resend uses) over the raw request body. */
export async function isValidSignature(
  secret: string,
  headers: Headers,
  body: string,
  nowMs = Date.now(),
): Promise<boolean> {
  const id = headers.get('svix-id')
  const timestamp = headers.get('svix-timestamp')
  const signatures = headers.get('svix-signature')
  if (!id || !timestamp || !signatures || !/^\d+$/.test(timestamp)) return false
  if (Math.abs(nowMs / 1000 - Number(timestamp)) > TOLERANCE_SECONDS) return false

  const key = await crypto.subtle.importKey(
    'raw',
    bytesFromBase64(secret.replace(/^whsec_/, '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const signed = new TextEncoder().encode(`${id}.${timestamp}.${body}`)

  // The header can hold several signatures while a secret is being rotated.
  for (const entry of signatures.split(' ')) {
    const [version, signature] = entry.split(',')
    if (version !== 'v1' || !signature) continue
    try {
      // subtle.verify compares in constant time.
      if (await crypto.subtle.verify('HMAC', key, bytesFromBase64(signature), signed)) return true
    } catch {
      // Not valid base64: treat it as a signature that doesn't match.
    }
  }
  return false
}

export async function handleRequest(
  req: Request,
  config: AlertConfig,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const body = await req.text()
  if (!(await isValidSignature(config.webhookSecret, req.headers, body))) {
    return new Response('Invalid signature', { status: 401 })
  }

  let event
  try {
    event = JSON.parse(body)
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  const isNewMail =
    event?.type === 'inbox.email.received' &&
    event.data?.email?.direction !== 'outbound' &&
    event.data?.thread?.folder !== 'spam'
  if (!isNewMail) return new Response('Ignored')

  try {
    const res = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json',
        // Webhook retries reuse svix-id, so a retry can't send a second alert.
        'Idempotency-Key': `support-inbox-alert/${req.headers.get('svix-id')}`,
      },
      body: JSON.stringify({
        from: config.alertFrom,
        to: [config.alertTo],
        subject: 'New message in the Anchor support inbox',
        text: 'A new message has arrived. Read and reply here:\nhttps://resend.com/inboxes',
      }),
    })
    if (res.ok) return new Response('Alert sent')
    console.error(`Support inbox alert failed: Resend returned ${res.status}`)
  } catch {
    console.error('Support inbox alert failed: could not reach Resend')
  }
  // An error status makes Resend retry the webhook.
  return new Response('Alert failed', { status: 502 })
}
