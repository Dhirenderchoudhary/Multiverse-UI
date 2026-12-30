import { readFileSync } from 'node:fs'
import type { NextConfig } from 'next'
const config: NextConfig = {
  env: {
    MV_LETTERING_MOTION: readFileSync('../../packages/ui/src/lettering/motion.css', 'utf8'),
  },
  devIndicators: false,
  transpilePackages: ['@multiverse-ui/react'],
  poweredByHeader: false,
}
export default config
