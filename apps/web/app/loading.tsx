'use client'
import { usePrefs } from './state'
import { universes } from '@multiverse-ui/react'
export default function Loading() {
  const u = usePrefs((s) => s.universe)
  return (
    <div className="lost" role="status">
      <div className="page-title animate-pulse" style={{ color: 'var(--accent)' }}>
        Entering {universes[u]}…
      </div>
    </div>
  )
}
