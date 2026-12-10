import { useState } from 'react'
import { TAILORING_STEPS, findKeywords } from '../../lib/guidance'
import { updateApplication } from '../../lib/applications'
import { DrawerSection } from '../Drawer'
import { inputClass } from '../FormField'
import SourceLink from './SourceLink'

/*
  Inside the job panel: paste the job posting, see the words it
  repeats most, and check off the tailoring steps as you go.

  - description / onDescriptionChange: the posting text, saved with the form
  - application: the saved job (the checklist saves right away), or null for a new job
*/
export default function TailoringHelper({ description, onDescriptionChange, application, onApplicationChanged }) {
  const [done, setDone] = useState(application?.tailoring_done ?? [])
  const [error, setError] = useState('')
  const keywords = findKeywords(description)

  async function toggle(stepId) {
    const next = done.includes(stepId) ? done.filter((d) => d !== stepId) : [...done, stepId]
    setDone(next) // show the check right away
    setError('')
    try {
      const updated = await updateApplication(application.id, { tailoring_done: next })
      onApplicationChanged?.(updated)
    } catch (err) {
      setDone(done) // undo on failure
      setError(err.message)
    }
  }

  return (
    <DrawerSection title="Tailor your resume">
      <label htmlFor="job_description" className="text-sm font-medium">
        Job posting <span className="font-normal text-muted">(optional)</span>
      </label>
      <textarea
        id="job_description"
        rows={5}
        placeholder="Paste the job description here to see the words it repeats most."
        value={description}
        onChange={onDescriptionChange}
        className={`${inputClass} resize-y text-sm`}
      />

      {keywords.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-medium">Words this posting repeats</p>
          <p className="text-xs text-muted">
            Use the ones you have real experience with, 1 to 3 times each, in your summary, bullets, and skills.
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Keywords">
            {keywords.map(({ term, count }) => (
              <li key={term} className="rounded-full bg-cloud px-3 py-1 text-sm">
                {term}
                {count > 1 && <span className="ml-1 text-xs text-muted">×{count}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {application?.id ? (
        <fieldset className="mt-6">
          <legend className="text-sm font-medium">
            Checklist <span className="font-normal text-muted">{done.length} of {TAILORING_STEPS.length}</span>
          </legend>
          <ul className="mt-2 space-y-1">
            {TAILORING_STEPS.map((step) => (
              <li key={step.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-cloud">
                  <input
                    type="checkbox"
                    checked={done.includes(step.id)}
                    onChange={() => toggle(step.id)}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <span className={done.includes(step.id) ? 'text-muted line-through' : ''}>{step.label}</span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-3 px-2">
            <SourceLink id="indeed" prefix="Steps from" />
            <SourceLink id="arizona" prefix="and" />
          </div>
          {error && <p className="mt-2 text-sm text-coral" role="alert">{error}</p>}
        </fieldset>
      ) : (
        <p className="mt-4 text-sm text-muted">After you add this job, a step-by-step tailoring checklist will show up here.</p>
      )}
    </DrawerSection>
  )
}
