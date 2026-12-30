import '@fontsource/anton/latin-400.css'
import '@multiverse-ui/react/styles.css'
import './site.css'
import { Shell } from './Shell'

export const metadata = {
  title: 'Multiverse UI · Interactive component library',
  authors: [{ name: 'Dhirender Choudhary', url: 'https://github.com/Dhirenderchoudhary' }],
  description:
    'Every interaction has a superpower. Interactive React components, effects and comic lettering.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  )
}
