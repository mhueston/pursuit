import { SOURCES } from '../../lib/guidance'

// A small "Source: Indeed" link so every tip can be traced back.
export default function SourceLink({ id, prefix = 'Source' }) {
  const source = SOURCES[id]
  if (!source) return null
  return (
    <a href={source.url} target="_blank" rel="noreferrer" className="text-xs text-muted underline-offset-2 hover:text-primary hover:underline">
      {prefix}: {source.name}
    </a>
  )
}
