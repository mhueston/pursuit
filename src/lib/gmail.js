/*
  Reading job emails from Gmail, entirely in the browser.

  How it works:
  1. Google's sign-in popup asks for read-only access to Gmail.
  2. Google hands back a short-lived access token (about an hour).
  3. The browser searches Gmail for job emails and reads them.

  The token lives only in memory and is never saved. Email content is
  never sent to Supabase; only the ids of emails you've reviewed are
  stored, so they don't show up twice.
*/

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const API = 'https://gmail.googleapis.com/gmail/v1/users/me'

export const isGmailConfigured = Boolean(CLIENT_ID)

// Load Google's sign-in script the first time it's needed.
let scriptPromise = null
function loadGoogleScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = resolve
    script.onerror = () => {
      scriptPromise = null
      reject(new Error("Couldn't load Google sign-in. Check your connection and try again."))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

// Opens Google's popup and resolves with an access token.
export async function requestGmailAccess() {
  await loadGoogleScript()
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (response) => {
        if (response.error) reject(new Error(`Google said: ${response.error_description || response.error}`))
        else if (!window.google.accounts.oauth2.hasGrantedAllScopes(response, SCOPE)) {
          reject(new Error('Pursuit needs permission to read your email to find job updates. Try again and check the box.'))
        } else resolve(response.access_token)
      },
      error_callback: (err) => {
        reject(new Error(err.type === 'popup_closed' ? 'The Google window was closed before you finished.' : 'Google sign-in did not finish.'))
      },
    })
    client.requestAccessToken()
  })
}

// Senders and phrases that usually mean a job update. Gmail treats { } as OR.
const SEARCH_TERMS = [
  'subject:applying', 'subject:application', 'subject:applied', 'subject:interview', 'subject:offer',
  '"thank you for applying"', '"thanks for applying"', '"your application"', '"application received"',
  'from:greenhouse.io', 'from:greenhouse-mail.io', 'from:lever.co', 'from:myworkday.com', 'from:ashbyhq.com',
  'from:icims.com', 'from:smartrecruiters.com', 'from:jobvite.com', 'from:workablemail.com', 'from:applytojob.com',
  'from:jobs-noreply@linkedin.com', 'from:indeedapply@indeed.com', 'from:joinhandshake.com',
]

/*
  Finds job emails from the last `days` days.
  Returns [{ id, subject, from, date, body }], oldest first, skipping
  any ids in `skipIds` (emails you already reviewed).
*/
export async function fetchJobEmails(token, { days = 60, max = 75, skipIds = new Set(), onProgress } = {}) {
  const q = `newer_than:${days}d -in:chats {${SEARCH_TERMS.join(' ')}}`
  const list = await gmailGet(token, `/messages?maxResults=${max}&q=${encodeURIComponent(q)}`)
  const ids = (list.messages ?? []).map((m) => m.id).filter((id) => !skipIds.has(id))

  const emails = []
  let done = 0
  // Read 5 at a time so we stay well under Gmail's rate limits.
  for (let i = 0; i < ids.length; i += 5) {
    const batch = await Promise.all(ids.slice(i, i + 5).map((id) => gmailGet(token, `/messages/${id}?format=full`)))
    for (const message of batch) emails.push(toEmail(message))
    done += batch.length
    onProgress?.(done, ids.length)
  }
  return emails.sort((a, b) => a.date.localeCompare(b.date))
}

async function gmailGet(token, path) {
  const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  if (response.status === 401) throw new Error('Google access expired. Click Scan Gmail again.')
  if (!response.ok) throw new Error(`Gmail returned an error (${response.status}). Try again in a minute.`)
  return response.json()
}

function toEmail(message) {
  const headers = Object.fromEntries((message.payload?.headers ?? []).map((h) => [h.name.toLowerCase(), h.value]))
  const date = new Date(Number(message.internalDate))
  return {
    id: message.id,
    subject: headers.subject ?? '',
    from: headers.from ?? '',
    date: toDateString(date),
    body: extractText(message.payload).slice(0, 4000),
  }
}

// Prefer the plain-text version of the email; fall back to HTML with tags removed.
function extractText(part) {
  if (!part) return ''
  const plain = findPart(part, 'text/plain')
  if (plain) return decode(plain.body.data)
  const html = findPart(part, 'text/html')
  if (html) {
    return decode(html.body.data)
      .replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/tr>|<\/h\d>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&#39;|&rsquo;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/[ \t]+/g, ' ')
  }
  return ''
}

function findPart(part, mimeType) {
  if (part.mimeType === mimeType && part.body?.data) return part
  for (const child of part.parts ?? []) {
    const found = findPart(child, mimeType)
    if (found) return found
  }
  return null
}

// Gmail sends text as base64url. Decode it as UTF-8 so names like "Café" survive.
function decode(data) {
  const base64 = data.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function toDateString(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
