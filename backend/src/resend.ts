const RESEND_URL = 'https://api.resend.com/emails'
const TIMEOUT_MS = 10_000

interface ResendResponse {
  id?: string
  name?: string
  message?: string
  statusCode?: number
}

export interface SendEmailOptions {
  /** Resend API key */
  token: string
  from: string
  to: string
  replyTo: string
  subject: string
  htmlBody: string
  textBody: string
}

/**
 * Sends a message through Resend's REST API.
 *
 * @returns the Resend message ID
 * @throws if Resend rejects the message; the error carries provider detail
 *   for the logs and must not be shown to the client
 */
export const sendEmail = async (options: SendEmailOptions): Promise<string> => {
  const response = await fetch(RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${options.token}`,
      'Content-Type': 'application/json',
      // Resend rejects raw HTTP requests without a User-Agent (HTTP 403).
      'User-Agent': 'abbondanzo-mail/1.0'
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      from: options.from,
      to: [options.to],
      reply_to: options.replyTo,
      subject: options.subject,
      html: options.htmlBody,
      text: options.textBody
    })
  })

  const result = (await response.json().catch(() => ({}))) as ResendResponse

  if (!response.ok) {
    const code = result.name ?? 'none'
    const detail = result.message ?? 'no detail'
    throw new Error(
      `Resend rejected the message (HTTP ${response.status}, error ${code}): ${detail}`
    )
  }

  return result.id ?? 'unknown'
}
