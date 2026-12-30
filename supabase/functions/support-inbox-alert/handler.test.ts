// @vitest-environment node
import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleRequest } from './handler'

const rawSecret = Buffer.from('a-test-secret-for-signing')
const config = {
  webhookSecret: `whsec_${rawSecret.toString('base64')}`,
  resendApiKey: 're_test',
  alertTo: 'owner@example.com',
  alertFrom: 'Anchor alerts <alerts@example.com>',
}

const received = (overrides: { type?: string; folder?: string; direction?: string } = {}) =>
  JSON.stringify({
    type: overrides.type ?? 'inbox.email.received',
    data: {
      thread: { folder: overrides.folder ?? 'inbox', subject: 'Private subject' },
      email: { direction: overrides.direction ?? 'inbound', from: 'sam@example.com' },
    },
  })

function signedRequest(body: string, { sentBody = body, ageSeconds = 0 } = {}) {
  const timestamp = String(Math.floor(Date.now() / 1000) - ageSeconds)
  const signature = createHmac('sha256', rawSecret)
    .update(`msg_1.${timestamp}.${body}`)
    .digest('base64')
  return new Request('https://example.com', {
    method: 'POST',
    body: sentBody,
    headers: {
      'svix-id': 'msg_1',
      'svix-timestamp': timestamp,
      'svix-signature': `v1,b2xk v1,${signature}`,
    },
  })
}

const okFetch = () => vi.fn<typeof fetch>(async () => new Response('{}'))

afterEach(() => vi.restoreAllMocks())

describe('support inbox alert', () => {
  it('sends an alert without the sender or subject', async () => {
    const send = okFetch()
    const res = await handleRequest(signedRequest(received()), config, send)

    expect(res.status).toBe(200)
    expect(send).toHaveBeenCalledTimes(1)
    const init = send.mock.calls[0][1]!
    expect(JSON.parse(init.body as string).to).toEqual(['owner@example.com'])
    expect(init.body).not.toContain('sam@example.com')
    expect(init.body).not.toContain('Private subject')
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe('support-inbox-alert/msg_1')
  })

  it.each([
    ['a tampered body', () => signedRequest(received(), { sentBody: received({ folder: 'sent' }) })],
    ['an old timestamp', () => signedRequest(received(), { ageSeconds: 600 })],
    ['no signature', () => new Request('https://example.com', { method: 'POST', body: received() })],
  ])('rejects %s', async (_name, makeRequest) => {
    const send = okFetch()
    expect((await handleRequest(makeRequest(), config, send)).status).toBe(401)
    expect(send).not.toHaveBeenCalled()
  })

  it.each([
    ['spam', { folder: 'spam' }],
    ['sent mail', { direction: 'outbound' }],
    ['other events', { type: 'inbox.thread.created' }],
  ])('ignores %s', async (_name, overrides) => {
    const send = okFetch()
    expect((await handleRequest(signedRequest(received(overrides)), config, send)).status).toBe(200)
    expect(send).not.toHaveBeenCalled()
  })

  it('returns an error so Resend retries, and logs no message details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const send = vi.fn<typeof fetch>(async () => new Response('', { status: 500 }))

    expect((await handleRequest(signedRequest(received()), config, send)).status).toBe(502)
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/sam@example|Private subject/)
  })
})
