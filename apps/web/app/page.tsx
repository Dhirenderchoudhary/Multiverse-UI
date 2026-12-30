import { Suspense } from 'react'
import { Gallery, SharedPreview } from './Gallery'
export default function Page() {
  return (
    <>
      <Gallery />
      <Suspense>
        <SharedPreview />
      </Suspense>
    </>
  )
}
