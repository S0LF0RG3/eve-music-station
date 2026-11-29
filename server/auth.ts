// Shared passcode check for Cloudflare Pages Functions.
// APP_PASSCODE is a Cloudflare secret. Without it, protected routes refuse to
// run so nobody on the internet can spend your Ollama credits or wipe the library.

export interface AuthEnv {
  APP_PASSCODE?: string
  // Local development only: set DISABLE_PASSCODE=true in .dev.vars to skip the check.
  // Never set this on the deployed site.
  DISABLE_PASSCODE?: string
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

/** Returns an error Response if the request is not authorized, otherwise null. */
export function requirePasscode(request: Request, env: AuthEnv): Response | null {
  if (env.DISABLE_PASSCODE === 'true') return null
  if (!env.APP_PASSCODE) {
    return json({ error: 'APP_PASSCODE is not configured on the server' }, 500)
  }
  const given = request.headers.get('x-eve-passcode') ?? ''
  if (!safeEqual(given, env.APP_PASSCODE)) {
    return json({ error: 'Passcode required' }, 401)
  }
  return null
}
