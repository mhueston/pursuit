import { supabase } from './supabase'
import { check } from './db'
import { createApplication, moveChanges, topPosition, updateApplication } from './applications'
import { sameCompany } from './links'
import { shortDate } from './dates'

/*
  Turns emails Pursuit read into a plan you review:
  "Add Spotify as Applied", "Move Figma to Closed", and so on.
  Nothing changes until you click Import.
*/

// What each kind of email does to a job's stage.
export const KIND_TO_STATUS = { applied: 'applied', interview: 'interviewing', offer: 'offer', rejected: 'closed' }

export const KIND_LABELS = {
  applied: 'Application sent',
  interview: 'Interview invite',
  offer: 'Offer',
  rejected: 'Rejection',
}

const STAGE_ORDER = ['saved', 'applied', 'interviewing', 'offer', 'closed']

// ----- Remembering which emails were reviewed -----

export async function listReviewedEmailIds() {
  const rows = check(await supabase.from('imported_emails').select('message_id'))
  return new Set(rows.map((r) => r.message_id))
}

async function recordDecisions(rows) {
  if (rows.length) check(await supabase.from('imported_emails').upsert(rows))
}

/*
  Builds the plan. Each review item looks like:
    { id, email, kind, company, role, selected }
  and comes back with an `action`:
    { type: 'create' | 'move' | 'none', status, target, label }

  Items are planned oldest first, so if one batch has both
  "thanks for applying" and a later rejection from the same company,
  the rejection moves the job the first email is about to create.
*/
export function planImports(items, applications) {
  const board = applications.map((a) => ({ id: a.id, company: a.company, role: a.role, status: a.status }))

  return items.map((item) => {
    if (!item.kind || !item.company.trim()) {
      return { ...item, action: { type: 'none', label: item.kind ? 'Add a company name to import this' : 'Pick what kind of email this is' } }
    }

    const status = KIND_TO_STATUS[item.kind]
    const match = findMatch(board, item.company, item.role)

    if (!match) {
      if (item.selected) board.push({ id: `new:${item.id}`, company: item.company, role: item.role, status })
      return { ...item, action: { type: 'create', status, label: `Add to your board as ${label(status)}` } }
    }

    const forward = STAGE_ORDER.indexOf(status) > STAGE_ORDER.indexOf(match.status)
    if (!forward) {
      return { ...item, action: { type: 'none', target: match.id, label: `Already ${label(match.status)} on your board` } }
    }

    if (item.selected) match.status = status
    return { ...item, action: { type: 'move', status, target: match.id, label: `Move ${match.company} to ${label(status)}` } }
  })
}

/*
  Finds the job on your board this email is about: same company, and if
  both have a job title, titles that share at least one real word. So an
  email about NPR's "UX Designer" role won't move your NPR "Web Developer" card.
*/
function findMatch(board, company, role) {
  const sameCo = board.filter((a) => sameCompany(a.company, company))
  if (!role.trim()) return sameCo[0] ?? null

  const words = titleWords(role)
  const score = (a) => (a.role && a.role !== 'Role from email' ? titleWords(a.role).filter((w) => words.includes(w)).length : 0.5)
  const best = [...sameCo].sort((a, b) => score(b) - score(a))[0]
  return best && score(best) > 0 ? best : null
}

const FILLER = new Set(['i', 'ii', 'iii', 'the', 'of', 'and', 'a', 'an', 'senior', 'junior', 'jr', 'sr', 'associate', 'lead', 'staff', 'intern', 'new', 'grad'])
const titleWords = (title) => title.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w && !FILLER.has(w))

const label = (status) => ({ saved: 'Saved', applied: 'Applied', interviewing: 'Interviewing', offer: 'Offer', closed: 'Closed' })[status]

/*
  Carries out the plan for every selected item, in order.
  `ignoredIds` are Gmail emails that turned out not to be job updates;
  they're remembered too so they stop showing up in future scans.
  Returns { created, updated, board } so the page can refresh its list.
*/
export async function applyImports(plannedItems, applications, ignoredIds = []) {
  let board = [...applications]
  const createdIds = new Map() // 'new:<itemId>' -> real id
  const created = []
  const updated = []
  const decisions = ignoredIds.map((id) => ({ message_id: id, decision: 'skipped' }))

  for (const item of plannedItems) {
    const fromGmail = !item.id.startsWith('paste-')

    if (!item.selected || item.action.type === 'none') {
      if (fromGmail) decisions.push({ message_id: item.id, decision: 'skipped' })
      continue
    }

    const note = `Imported from email (${shortDate(item.email.date)}): "${item.email.subject}"`
    let targetId = item.action.target?.startsWith('new:') ? createdIds.get(item.action.target) : item.action.target

    // A move whose job was going to be created by an unchecked email becomes a create.
    const type = item.action.type === 'move' && !targetId ? 'create' : item.action.type

    if (type === 'create') {
      const values = {
        company: item.company.trim(),
        role: item.role.trim() || 'Role from email',
        status: item.action.status,
        date_applied: item.email.date,
        notes: note,
      }
      const coach = item.action.status === 'applied' ? moveChanges(values, 'applied', board) : {}
      const job = await createApplication({ ...values, ...coach }, topPosition(board, item.action.status))
      createdIds.set(`new:${item.id}`, job.id)
      board = [job, ...board]
      created.push(job)
    } else {
      const current = board.find((a) => a.id === targetId)
      const changes = {
        ...moveChanges(current, item.action.status, board),
        notes: [current.notes, note].filter(Boolean).join('\n'),
      }
      if (item.kind === 'interview' && !current.next_step) {
        changes.next_step = 'Reply to schedule your interview'
        changes.next_step_date = item.email.date
      }
      const job = await updateApplication(targetId, changes)
      board = board.map((a) => (a.id === job.id ? job : a))
      updated.push(job)
    }

    if (fromGmail) decisions.push({ message_id: item.id, decision: 'imported' })
  }

  await recordDecisions(decisions)
  return { created, updated, board }
}
