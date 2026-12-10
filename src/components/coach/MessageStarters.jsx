import { useState } from 'react'
import { MESSAGE_RULES, messageStarters } from '../../lib/guidance'
import { DrawerSection } from '../Drawer'
import SourceLink from './SourceLink'

/*
  Inside the contact panel: a starting point for a thank-you, a
  check-in, or a reconnect message. The [brackets] are meant to be
  filled in, because a message only works if it's specific to them.
*/
export default function MessageStarters({ contact }) {
  const starters = messageStarters(contact)
  const [activeId, setActiveId] = useState(starters[0].id)
  const [copied, setCopied] = useState(false)
  const active = starters.find((s) => s.id === activeId)

  async function copy() {
    try {
      await navigator.clipboard.writeText(active.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const mailto = contact.email
    ? `mailto:${contact.email}?body=${encodeURIComponent(active.text)}`
    : null

  return (
    <DrawerSection title="Write a message">
      <div className="flex gap-1.5" role="tablist" aria-label="Message type">
        {starters.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === activeId}
            onClick={() => setActiveId(s.id)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              s.id === activeId ? 'bg-ink text-white' : 'bg-cloud hover:bg-line'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <p className="mt-3 rounded-2xl bg-cloud p-4 text-sm leading-relaxed" role="tabpanel">
        {active.text}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={copy} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          {copied ? 'Copied' : 'Copy'}
        </button>
        {mailto && (
          <a href={mailto} className="rounded-full bg-cloud px-4 py-2 text-sm font-semibold hover:bg-line">
            Open in email
          </a>
        )}
        <span className="ml-auto">
          <SourceLink id={active.source} prefix="Based on" />
        </span>
      </div>

      <ul className="mt-4 space-y-1 text-xs text-muted">
        {MESSAGE_RULES.map((rule) => (
          <li key={rule}>✓ {rule}</li>
        ))}
      </ul>
    </DrawerSection>
  )
}
