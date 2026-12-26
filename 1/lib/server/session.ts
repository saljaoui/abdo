/** The browser never needs the session, so scripts cannot read it. */
export const sessionCookie = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
} as const
