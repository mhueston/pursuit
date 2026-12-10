import { useState } from 'react'
import { suggestFollowUps } from '../../lib/guidance'
import { relativeDay } from '../../lib/dates'
import SourceLink from './SourceLink'

/*
  Under the touchpoint log: when to reach out next, based on the most
  recent touchpoint. One click sets the contact's follow-up date.
*/
export default function FollowUpSuggestions({ lastTouchpoint, currentFollowUp, onPick }) {
  const suggestions = suggestFollowUps(lastTouchpoint)
  const [error, setError] = useState('')

  async function pick(date) {
    setError('')
    try {
      await onPick(date)
    } catch (err) {
      setError(`Couldn't set the follow-up. ${err.message}`)
    }
  }

  return (
    <div className="mt-5 rounded-2xl bg-primary/8 p-4">
      <p className="text-xs font-semibold text-primary">Coach</p>
      <p className="mt-1 text-sm font-medium">
        {lastTouchpoint ? 'When to reach out next' : 'Stay in touch'}
      </p>

      <ul className="mt-3 space-y-3">
        {suggestions.map((s) => {
          const isSet = currentFollowUp === s.date
          return (
            <li key={s.label} className="rounded-xl bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {s.label}
                  <span className="font-normal text-muted">, {relativeDay(s.date)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => pick(s.date)}
                  disabled={isSet}
                  className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white hover:bg-primary-dark disabled:bg-offer"
                >
                  {isSet ? 'Follow-up set' : 'Set follow-up'}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-muted">{s.reason}</p>
              <div className="mt-1">
                <SourceLink id={s.source} />
              </div>
            </li>
          )
        })}
      </ul>
      {error && <p className="mt-2 text-sm text-coral" role="alert">{error}</p>}
    </div>
  )
}
