import type { NextConfig } from 'next'
import { storefrontPolicy } from './lib/csp'

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  images: { localPatterns: [{ pathname: '/images/**', search: '' }] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
      {
        // proxy.ts sets a stricter policy for /admin.
        source: '/((?!admin).*)',
        headers: [{ key: 'Content-Security-Policy', value: storefrontPolicy() }],
      },
    ]
  },
}
export default config
