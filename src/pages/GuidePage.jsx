import { Link } from 'react-router-dom'
import { SOURCES, TAILORING_STEPS, dailyEncouragement } from '../lib/guidance'
import SourceLink from '../components/coach/SourceLink'

/*
  The Guide: the whole job search, step by step, with what to do at each
  stage, when to follow up, and where in Pursuit to do it.
*/

const STEPS = [
  {
    id: 'organize',
    title: 'Save the jobs you want',
    body: 'Add every role you\'re interested in, even before you apply. Set an "Apply by" date and a weekly goal so you have a steady pace instead of bursts.',
    action: { to: '/applications', label: 'Open your board' },
  },
  {
    id: 'tailor',
    title: 'Tailor your resume for each one',
    body: 'Paste the job posting into the job\'s panel. Pursuit shows the words it repeats most. Use the ones you have real experience with, then work through the checklist.',
    list: TAILORING_STEPS.map((s) => s.label),
    sources: ['indeed', 'arizona'],
  },
  {
    id: 'network',
    title: 'Find someone on the inside',
    body: 'Before or right after you apply, check if you know anyone at the company. A referral or a short chat can get your resume in front of a real person.',
    action: { to: '/contacts', label: 'Open your contacts' },
    sources: ['preplounge'],
  },
  {
    id: 'apply',
    title: 'Apply and let Pursuit remember',
    body: 'Drag the job to Applied. Pursuit fills in the date and adds a reminder to check in after 2 weeks if you haven\'t heard back.',
  },
  {
    id: 'follow-up',
    title: 'Follow up on time',
    body: 'Most people wait too long, or never follow up at all. Use this timing, and always mention something specific to that person.',
    timing: true,
    sources: ['hoh', 'preplounge', 'bni'],
  },
  {
    id: 'interview',
    title: 'Interview, then say thank you',
    body: 'Send a thank-you within 24 hours of every interview. In one survey, 80% of HR managers said thank-you notes factor into their decisions, but only 24% of candidates send one. Mention something from the conversation, or a skill you didn\'t get to bring up.',
    sources: ['hoh'],
  },
  {
    id: 'decide',
    title: 'Offer or no, close the loop',
    body: 'Get offers in writing and thank the people who helped. If it\'s a no, it\'s fine to ask for brief feedback and stay in touch. People remember candidates who handle a no well.',
  },
]

const TIMING = [
  { when: 'Within 24 to 48 hours', what: 'Thank-you after a meeting, call, event, or interview', source: 'bni' },
  { when: 'After 2 to 3 weeks of silence', what: 'A short check-in: thank them again, restate interest, ask about next steps', source: 'preplounge' },
  { when: 'Every few months', what: 'Reconnect with news, congrats, or something related to your last talk', source: 'bni' },
]

export default function GuidePage() {
  return (
    <>
      <h1 className="text-5xl font-bold sm:text-6xl">The Guide</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Your job search, step by step. Pursuit handles the remembering so you can focus on the people and the work.
      </p>

      <p className="mt-8 inline-block rounded-2xl bg-cloud px-5 py-3 font-display text-lg font-semibold">
        {dailyEncouragement()}
      </p>

      <ol className="mt-12 max-w-3xl space-y-4">
        {STEPS.map((step, i) => (
          <li key={step.id} className="grid grid-cols-[2.5rem_1fr] gap-4 rounded-3xl bg-cloud p-6 sm:grid-cols-[3rem_1fr]">
            <span
              className="grid size-10 place-items-center rounded-full bg-white font-display text-lg font-bold text-primary sm:size-12"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">{step.title}</h2>
              <p className="mt-2 max-w-prose text-ink/85">{step.body}</p>

              {step.list && (
                <ul className="mt-4 space-y-1.5 text-sm">
                  {step.list.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {step.timing && (
                <dl className="mt-4 grid gap-2 sm:grid-cols-3">
                  {TIMING.map((t) => (
                    <div key={t.when} className="rounded-2xl bg-white p-4">
                      <dt className="font-display font-semibold">{t.when}</dt>
                      <dd className="mt-1 text-sm text-muted">{t.what}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                {step.action && (
                  <Link to={step.action.to} className="text-sm font-semibold text-primary hover:underline">
                    {step.action.label}
                  </Link>
                )}
                {step.sources?.map((id) => <SourceLink key={id} id={id} />)}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-14 max-w-3xl" aria-labelledby="sources-title">
        <h2 id="sources-title" className="text-lg font-semibold">Where this advice comes from</h2>
        <ul className="mt-3 space-y-1.5 text-sm">
          {Object.values(SOURCES).map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                {s.name}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
