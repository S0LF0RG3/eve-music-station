// Small client for Eve Music Station's Cloudflare Pages Functions.
// Protected routes need the app passcode; we ask once and remember it in this browser.

const PASSCODE_KEY = 'eve-app-passcode'

function getPasscode(): string {
  try {
    return localStorage.getItem(PASSCODE_KEY) ?? ''
  } catch {
    return ''
  }
}

function setPasscode(value: string) {
  try {
    if (value) localStorage.setItem(PASSCODE_KEY, value)
    else localStorage.removeItem(PASSCODE_KEY)
  } catch {
    /* storage unavailable */
  }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const send = (passcode: string) =>
    fetch(path, {
      ...init,
      headers: { ...(init.headers || {}), ...(passcode ? { 'x-eve-passcode': passcode } : {}) },
    })

  let response = await send(getPasscode())
  if (response.status === 401) {
    const entered = window.prompt('Enter the Eve Music Station passcode')
    if (entered) {
      setPasscode(entered)
      response = await send(entered)
      if (response.status === 401) setPasscode('')
    }
  }
  return response
}

export async function apiError(response: Response): Promise<Error> {
  let message = `Request failed (${response.status})`
  try {
    const body = await response.json()
    if (body?.error) message = body.detail ? `${body.error}: ${body.detail}` : body.error
  } catch {
    /* not JSON */
  }
  return new Error(message)
}
