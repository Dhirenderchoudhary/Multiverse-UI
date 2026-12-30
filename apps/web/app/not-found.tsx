'use client'
import Link from 'next/link'
import { emit } from '@multiverse-ui/react'
import { settings, usePrefs } from './state'
export default function NotFound() {
  const s = usePrefs()
  return (
    <div className="lost">
      <button
        title="Open a portal"
        onClick={(e) =>
          emit(
            { x: e.clientX, y: e.clientY, phase: 'release' },
            { ...settings(s), power: 'mystic-portal', radius: 210 },
          )
        }
      >
        <h1>
          4<em>0</em>4
        </h1>
      </button>
      <h2>This universe is unmapped.</h2>
      <Link className="action" href="/">
        Back to the gallery
      </Link>
    </div>
  )
}
