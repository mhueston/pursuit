import { useMemo, useState } from 'react'
import { parseEmail } from '../lib/emailParser'
import { fetchJobEmails, isGmailConfigured, requestGmailAccess } from '../lib/gmail'
import { KIND_LABELS, applyImports, listReviewedEmailIds, planImports } from '../lib/emailImport'
import { shortDate, today } from '../lib/dates'
import Drawer, { closeDrawer } from './Drawer'
import { inputClass, smallInputClass } from './FormField'

/*
  Import from email. Two ways in:
  - Scan Gmail: read recent job emails (read-only, in your browser)
  - Paste an email: works for any inbox

  Either way you get a review list, and nothing changes until you click Import.
*/
export default function ImportDrawer({ applications, onImported, onClose }) {
  const [tab, setTab] = useState(isGmailConfigured ? 'gmail' : 'paste')
  const [items, setItems] = useState([])
  const [ignoredIds, setIgnoredIds] = useState([])
  const [days, setDays] = useState(60)
  const [status, setStatus] = useState('') // progress or result message
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pasted, setPasted] = useState('')
  const [result, setResult] = useState(null)

  const planned = useMemo(() => planImports(items, applications), [items, applications])
  const toImport = planned.filter((i) => i.selected && i.action.type !== 'none')

  function toItem(email, parsed) {
    return { id: email.id, email, kind: parsed?.kind ?? '', company: parsed?.company ?? '', role: parsed?.role ?? '', selected: true }
  }

  async function scanGmail() {
    setError('')
    setBusy(true)
    setStatus('Waiting for Google…')
    try {
      const token = await requestGmailAccess()
      setStatus('Searching your inbox…')
      const reviewed = await listReviewedEmailIds()
      const emails = await fetchJobEmails(token, {
        days,
        skipIds: reviewed,
        onProgress: (done, total) => setStatus(`Reading emails… ${done} of ${total}`),
      })

      const found = []
      const ignored = []
      for (const email of emails) {
        const parsed = parseEmail(email)
        if (parsed?.kind) found.push(toItem(email, parsed))
        else ignored.push(email.id)
      }
      setItems((current) => [...current.filter((i) => i.id.startsWith('paste-')), ...found])
      setIgnoredIds(ignored)
      setStatus(
        found.length
          ? `Found ${found.length} job ${found.length === 1 ? 'update' : 'updates'} from the last ${days} days. Check them over below.`
          : `No new job updates in the last ${days} days.${reviewed.size ? ' Emails you already reviewed are hidden.' : ''}`,
      )
    } catch (err) {
      setError(err.message)
      setStatus('')
    }
    setBusy(false)
  }

  function readPasted() {
    const text = pasted.trim()
    if (!text) return
    // Treat a short first line as the subject, like most copied emails.
    const [first, ...rest] = text.split('\n')
    const email = {
      id: `paste-${Date.now()}`,
      subject: first.length < 140 ? first : '',
      from: '',
      date: today(),
      body: first.length < 140 ? rest.join('\n') : text,
    }
    const parsed = parseEmail(email)
    setItems((current) => [...current, toItem(email, parsed)])
    setPasted('')
    setStatus(parsed?.kind ? 'Added to the list below. Check it over before importing.' : "Couldn't tell what kind of email that is. Pick one below.")
  }

  function updateItem(id, changes) {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...changes } : i)))
  }

  async function handleImport() {
    setBusy(true)
    setError('')
    try {
      const { created, updated, board } = await applyImports(planned, applications, ignoredIds)
      onImported(board)
      setResult({ created: created.length, updated: updated.length })
    } catch (err) {
      setError(`Import stopped partway. ${err.message} Anything already added is on your board.`)
    }
    setBusy(false)
  }

  // ----- After importing -----
  if (result) {
    return (
      <Drawer title="Import from email" onClose={onClose} wide>
        <div className="rounded-3xl bg-offer/10 px-6 py-10 text-center">
          <p className="font-display text-2xl font-bold">
            {result.created + result.updated === 0 ? 'Nothing to change' : 'Your board is up to date'}
          </p>
          <p className="mt-2 text-muted">
            Added {result.created} {result.created === 1 ? 'job' : 'jobs'} and updated {result.updated}.
          </p>
          <button type="button" onClick={closeDrawer} className="mt-6 rounded-full bg-ink px-6 py-3 font-semibold text-white">
            See your board
          </button>
        </div>
      </Drawer>
    )
  }

  return (
    <Drawer
      title="Import from email"
      subtitle="Pursuit finds job updates and shows you what it'll change. Nothing is added until you say so."
      onClose={onClose}
      wide
      footer={
        <>
          {error && <p className="w-full text-sm text-coral" role="alert">{error}</p>}
          <p className="text-sm text-muted">
            {items.length > 0 && `${toImport.length} of ${items.length} selected`}
          </p>
          <button type="button" onClick={closeDrawer} className="ml-auto rounded-full px-5 py-2.5 text-sm font-semibold text-muted hover:bg-cloud hover:text-ink">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={busy || toImport.length === 0}
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-40"
          >
            {busy && items.length ? 'Importing…' : `Import ${toImport.length || ''}`.trim()}
          </button>
        </>
      }
    >
      <div className="flex gap-1.5" role="tablist" aria-label="Import method">
        {[
          ['gmail', 'Scan Gmail'],
          ['paste', 'Paste an email'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${tab === id ? 'bg-ink text-white' : 'bg-cloud hover:bg-line'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl bg-cloud p-5" role="tabpanel">
        {tab === 'gmail' && !isGmailConfigured && (
          <p className="text-sm text-muted">
            Gmail scanning isn't set up on this copy of Pursuit yet. You can still paste emails in the other tab.
          </p>
        )}

        {tab === 'gmail' && isGmailConfigured && (
          <>
            <p className="text-sm">
              Pursuit reads your recent job emails in this browser only. It never stores your email, just which ones you've reviewed.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label htmlFor="scan-days" className="text-sm font-medium">Look back</label>
              <select id="scan-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary">
                <option value={30}>30 days</option>
                <option value={60}>60 days</option>
                <option value={90}>90 days</option>
              </select>
              <button
                type="button"
                onClick={scanGmail}
                disabled={busy}
                className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
              >
                {busy ? 'Scanning…' : 'Scan Gmail'}
              </button>
            </div>
          </>
        )}

        {tab === 'paste' && (
          <>
            <label htmlFor="pasted-email" className="text-sm font-medium">
              Paste a job email, subject line first
            </label>
            <textarea
              id="pasted-email"
              rows={6}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder={'Thank you for applying to Spotify!\n\nHi Madison, thanks for your interest in the Associate Front End Engineer position…'}
              className={`${inputClass} resize-y text-sm`}
            />
            <button
              type="button"
              onClick={readPasted}
              disabled={!pasted.trim()}
              className="mt-3 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-40"
            >
              Read email
            </button>
          </>
        )}

        <p className="mt-3 min-h-5 text-sm text-muted" role="status" aria-live="polite">
          {status}
        </p>
      </div>

      {planned.length > 0 && (
        <ul className="mt-6 space-y-3" aria-label="Emails to review">
          {planned.map((item) => (
            <ReviewItem key={item.id} item={item} onChange={(changes) => updateItem(item.id, changes)} />
          ))}
        </ul>
      )}
    </Drawer>
  )
}

const ACTION_STYLE = {
  create: 'bg-primary/10 text-primary',
  move: 'bg-interviewing/15 text-ink',
  none: 'bg-cloud text-muted',
}

function ReviewItem({ item, onChange }) {
  const { email, action } = item
  const disabled = action.type === 'none'
  const checked = item.selected && !disabled

  return (
    <li className={`rounded-2xl border p-4 transition-colors ${checked ? 'border-primary/40 bg-white' : 'border-line bg-white/60'}`}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange({ selected: e.target.checked })}
          aria-label={`Import ${item.company || 'this email'}`}
          className="mt-1 size-4 shrink-0 accent-primary"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold" title={email.subject}>{email.subject || '(no subject)'}</p>
          <p className="truncate text-xs text-muted">
            {[email.from.replace(/<.*>/, '').trim(), shortDate(email.date)].filter(Boolean).join(', ')}
          </p>

          <div className="mt-3 grid gap-2 sm:grid-cols-[9.5rem_1fr_1fr]">
            <label className="sr-only" htmlFor={`kind-${item.id}`}>Kind of email</label>
            <select id={`kind-${item.id}`} value={item.kind} onChange={(e) => onChange({ kind: e.target.value })} className={smallInputClass}>
              <option value="">What is this?</option>
              {Object.entries(KIND_LABELS).map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor={`company-${item.id}`}>Company</label>
            <input id={`company-${item.id}`} placeholder="Company" value={item.company} onChange={(e) => onChange({ company: e.target.value })} className={smallInputClass} />
            <label className="sr-only" htmlFor={`role-${item.id}`}>Role</label>
            <input id={`role-${item.id}`} placeholder="Role" value={item.role} onChange={(e) => onChange({ role: e.target.value })} className={smallInputClass} />
          </div>

          <p className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-medium ${ACTION_STYLE[action.type]}`}>{action.label}</p>
        </div>
      </div>
    </li>
  )
}
