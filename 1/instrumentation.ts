export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { envProblems } = await import('./lib/server/env')
  const { launchBlockers } = await import('./lib/site')
  const { problems } = envProblems()
  if (problems.length) console.error('Orders and /admin will not work. ' + problems.join('; '))
  const blockers = launchBlockers()
  if (blockers.length) console.warn('Hidden from search engines until set: ' + blockers.join(', '))
}
