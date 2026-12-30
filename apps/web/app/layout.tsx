import '@fontsource/anton/latin-400.css'
import '@multiverse-ui/react/styles.css'
import './site.css'
import './worlds.css'
import './arena.css'
import type { Metadata } from 'next'
import { Shell } from './Shell'
import { Analytics } from '@vercel/analytics/next'

const preview = {
  url: '/multiverse-ui.jpg',
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: 'Multiverse UI. Every interaction has a superpower.',
}

export const metadata: Metadata = {
  metadataBase: new URL(
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'multiverse-ui-rho.vercel.app'}`,
  ),
  title: 'Multiverse UI · Interactive component library',
  authors: [{ name: 'Dhirender Choudhary', url: 'https://github.com/Dhirenderchoudhary' }],
  description:
    'Every interaction has a superpower. Interactive React components, effects and comic lettering.',
  openGraph: { type: 'website', siteName: 'Multiverse UI', url: './', images: [preview] },
  twitter: { card: 'summary_large_image', images: [preview] },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
        {process.env.VERCEL === '1' && <Analytics />}
      </body>
    </html>
  )
}
