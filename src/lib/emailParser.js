/*
  Reads a job email and works out:
  - kind: 'applied', 'interview', 'offer', or 'rejected' (or null if it isn't a job update)
  - company and role, when it can find them

  It runs entirely in the browser with simple text patterns, so the
  email never leaves your device. It won't be right every time, which
  is why Pursuit always shows you what it found before adding anything.
*/

// Phrases checked in this order. A rejection often also says
// "thank you for applying", so rejections are checked before applications.
const KIND_PHRASES = [
  {
    kind: 'offer',
    phrases: ['pleased to offer', 'offer letter', 'extend an offer', 'extend you an offer', 'offer of employment', 'excited to offer you', 'formal offer'],
  },
  {
    kind: 'rejected',
    phrases: [
      'unfortunately', 'not to move forward', 'not moving forward', "won't be moving forward", 'will not be moving forward',
      'decided to pursue other', 'move forward with other candidates', 'pursue other applicants', 'other candidates whose',
      'not been selected', 'were not selected', 'no longer under consideration', 'position has been filled', 'regret to inform',
      'decided not to proceed', 'not be proceeding', 'decided to go in a different direction',
    ],
  },
  {
    kind: 'interview',
    phrases: [
      'schedule an interview', 'schedule a call', 'schedule a time', 'interview invitation', 'invite you to interview',
      'invitation to interview', 'like to invite you', 'phone screen', 'next round', 'set up a time', 'book a time',
      'your availability', 'move you forward', 'moving you forward', 'next step in our process', 'next steps in our process',
      'coding challenge', 'take-home', 'technical assessment',
    ],
  },
  {
    kind: 'applied',
    phrases: [
      'thank you for applying', 'thanks for applying', 'application received', 'received your application',
      'application has been received', 'application has been submitted', 'application was submitted', 'application was sent',
      'thank you for your application', 'thank you for your interest in', 'thanks for your interest in', 'successfully applied',
      'successfully submitted', 'we have your application', 'your application for', 'your application to',
    ],
  },
]

// Job-board digests and alerts aren't updates about your applications.
const NOT_AN_UPDATE = ['job alert', 'jobs you may be interested', 'recommended jobs', 'new jobs for you', 'jobs similar to', 'is hiring', 'top job picks', 'unsubscribe from job']

// Applicant tracking systems and job boards send most confirmations.
// Their names say nothing about the company, so we never use them as one.
const SENDER_SERVICES = [
  'greenhouse', 'lever', 'workday', 'myworkday', 'ashby', 'ashbyhq', 'icims', 'smartrecruiters', 'jobvite', 'workable', 'workablemail',
  'bamboohr', 'breezy', 'recruitee', 'taleo', 'successfactors', 'applytojob', 'jazzhr', 'rippling', 'dover', 'gem', 'paylocity',
  'ultipro', 'linkedin', 'indeed', 'indeedapply', 'handshake', 'joinhandshake', 'ziprecruiter', 'glassdoor', 'wellfound', 'hire',
  'gmail', 'outlook', 'yahoo', 'hotmail', 'icloud', 'mail', 'email', 'notifications', 'no-reply', 'noreply', 'do-not-reply',
]

const GENERIC_NAME_WORDS = /\b(hiring|recruiting|recruitment|recruiter|careers?|talent|acquisition|jobs?|hr|human resources|people|team|ops|operations|notifications?|no-?reply|do-?not-?reply|via \w+|the)\b/gi

export function parseEmail({ subject = '', from = '', body = '' }) {
  const text = `${subject}\n${body}`
  const lower = text.toLowerCase()

  if (NOT_AN_UPDATE.some((p) => lower.includes(p))) return null

  const kind = KIND_PHRASES.find((k) => k.phrases.some((p) => lower.includes(p)))?.kind ?? null
  const company = findCompany(subject, body, from)
  const role = findRole(subject, body)

  return { kind, company, role }
}

// ------------------------------------------------------------
// Company
// ------------------------------------------------------------

// A company name: starts with a capital letter or number, up to 5 words.
const NAME = String.raw`([A-Z0-9][\w&.'’+-]*(?:[ \t]+(?:[A-Z0-9&][\w&.'’+-]*|of|and|for|de|la)){0,4})`
const END = String.raw`(?=\s*(?:[.,!?:;)\n]|$|\s(?:and|we|for|has|is|was|team|careers?|recruiting|hiring)\b))`

const COMPANY_PATTERNS = [
  new RegExp(String.raw`application (?:was )?sent to ${NAME}${END}`),
  new RegExp(String.raw`(?:position|role|opening|job)\s+(?:at|with)\s+${NAME}${END}`),
  new RegExp(String.raw`(?:applying|applied|application|interest|interested)\s+(?:to|at|with|in)\s+${NAME}${END}`),
  new RegExp(String.raw`(?:submitted|sent)\s+to\s+${NAME}${END}`),
  new RegExp(String.raw`(?:here at|join|joining|team at)\s+${NAME}${END}`),
  new RegExp(String.raw`\bat\s+${NAME}${END}`),
]

function findCompany(subject, body, from) {
  // Subject lines are short and reliable, so check them first.
  for (const source of [subject, body.slice(0, 1500)]) {
    for (const pattern of COMPANY_PATTERNS) {
      const name = clean(source.match(pattern)?.[1])
      if (name && !isGeneric(name)) return name
    }
  }

  // "Acme - Application Received" or "Acme | Thanks for applying"
  const prefix = subject.match(/^([A-Z0-9][\w&.'’ +-]{1,40}?)\s+[-|:–]\s+/)
  if (prefix && !isGeneric(prefix[1])) return clean(prefix[1])

  return companyFromSender(from)
}

// "Acme Recruiting <jobs@greenhouse.io>" -> "Acme"
// "careers@capitalone.com" -> "Capitalone"
function companyFromSender(from) {
  const match = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/) ?? [null, '', from]
  // "Jamie at Pinterest" or "Jamie from Pinterest": the company is after "at"/"from"
  const person = match[1]?.match(/\b(?:at|from)\s+(.+)$/i)
  if (person && !isGeneric(clean(person[1]))) return clean(person[1].replace(GENERIC_NAME_WORDS, ' '))
  const displayName = clean(match[1]?.replace(GENERIC_NAME_WORDS, ' ').replace(/[@|·•]/g, ' '))
  if (displayName && !isGeneric(displayName)) return displayName

  const domain = (match[2] ?? '').split('@')[1]?.toLowerCase() ?? ''
  const parts = domain.split('.').filter((p) => !['com', 'org', 'net', 'io', 'co', 'us', 'edu', 'gov', 'ai', 'app', 'hr', 'jobs', 'mail', 'email', 'careers', 'talent'].includes(p))
  const root = parts.at(-1)
  if (root && !SENDER_SERVICES.includes(root)) return root[0].toUpperCase() + root.slice(1)
  return ''
}

function isGeneric(name) {
  const lower = name.toLowerCase()
  if (SENDER_SERVICES.includes(lower.replace(/\s+/g, ''))) return true
  return /^(the|our|your|this|a|an|us|you|we|team|company|position|role|job|application|thank|thanks|hi|hello|dear|unfortunately)\b/i.test(name)
}

// ------------------------------------------------------------
// Role
// ------------------------------------------------------------

const ROLE_PATTERNS = [
  /(?:for|to|in)\s+(?:the|our|a|an)\s+(.{3,70}?)\s+(?:position|role|opening|opportunity|job)\b/i,
  /(?:position|role|title) of\s+(?:the\s+)?(.{3,70}?)\s+(?:at|with)\s/i,
  /(?:application|applying|applied)\s+(?:for|to)\s+(?:the\s+)?(.{3,70}?)\s+(?:position|role|at|with|-|–)\s/i,
  /(?:application|applied)(?:\s+received)?\s*[:|-]\s*(.{3,70}?)(?:\s+(?:at|with)\s|\s*[|(\n]|$)/i,
  /^(.{3,70}?)\s+[-|–]\s+(?:application|thank you|thanks)/i,
  /(?:for|to)\s+(?:the\s+)?(.{3,70}?)\s+(?:position|role|opening)\b/i,
]

// Words that show up in real job titles. Used to sanity-check what we found.
const TITLE_WORDS = /\b(engineer|developer|designer|manager|analyst|scientist|researcher|intern|internship|associate|specialist|coordinator|consultant|director|lead|architect|assistant|administrator|strategist|writer|editor|producer|officer|representative|technician|fellow|apprentice|ux|ui|product|design|marketing|data|software|front[- ]?end|full[- ]?stack|web)\b/i

function findRole(subject, body) {
  for (const source of [subject, body.slice(0, 1500)]) {
    for (const pattern of ROLE_PATTERNS) {
      const role = clean(source.match(pattern)?.[1])
      if (role && TITLE_WORDS.test(role) && role.split(' ').length <= 9 && !/\b(your|you|we|our)\b/i.test(role)) {
        return role.replace(/\s+(?:at|with)\s+.*$/i, '')
      }
    }
  }
  return ''
}

// ------------------------------------------------------------

function clean(value) {
  return (value ?? '')
    .replace(/[“”"'’]+/g, (m) => (m === '’' ? '’' : ''))
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.:;!|-]+|[\s,.:;!|-]+$/g, '')
    .replace(/\s+(?:and|we|for|has|is|was)$/i, '')
    .trim()
}
