import { STAGE_TIPS } from '../../lib/guidance'
import SourceLink from './SourceLink'

// The coach's tips for where this job is right now.
export default function StageTips({ status }) {
  const stage = STAGE_TIPS[status]
  if (!stage) return null

  return (
    <section className="mt-8 rounded-2xl bg-primary/8 p-5" aria-labelledby="stage-tips-title">
      <p className="text-xs font-semibold text-primary">Coach</p>
      <h3 id="stage-tips-title" className="mt-1 text-lg font-semibold">
        {stage.title}
      </h3>
      <ul className="mt-3 space-y-2.5">
        {stage.tips.map((tip) => (
          <li key={tip} className="flex gap-3 text-sm">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
            <span>{tip}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <SourceLink id={stage.source} prefix="Based on" />
      </div>
    </section>
  )
}
