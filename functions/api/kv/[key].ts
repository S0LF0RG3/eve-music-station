// GET    /api/kv/:key  -> stored JSON (404 if missing). Open, so share links work.
// PUT    /api/kv/:key  -> store JSON body. Passcode required.
// DELETE /api/kv/:key  -> remove. Passcode required.
// Backed by the EVE_KV Cloudflare KV namespace binding. Replaces Spark's kv store.
import { json, requirePasscode, type AuthEnv } from '../../../server/auth'

interface KV {
  get(key: string): Promise<string | null>
  put(key: string, value: string): Promise<void>
  delete(key: string): Promise<void>
}

interface Env extends AuthEnv {
  EVE_KV?: KV
}

type Ctx = { request: Request; env: Env; params: { key: string } }

const ALLOWED_KEY = /^eve-(music-library|audio-[A-Za-z0-9-]{1,80})$/
const MAX_VALUE_BYTES = 24 * 1024 * 1024 // KV limit is 25 MiB

function check({ env, params }: Ctx): { kv: KV; key: string } | Response {
  if (!env.EVE_KV) return json({ error: 'EVE_KV binding is not configured' }, 500)
  const key = String(params.key)
  if (!ALLOWED_KEY.test(key)) return json({ error: 'Key not allowed' }, 400)
  return { kv: env.EVE_KV, key }
}

export const onRequestGet = async (ctx: Ctx) => {
  const c = check(ctx)
  if (c instanceof Response) return c
  const value = await c.kv.get(c.key)
  if (value === null) return json({ error: 'Not found' }, 404)
  return new Response(value, { headers: { 'content-type': 'application/json' } })
}

export const onRequestPut = async (ctx: Ctx) => {
  const denied = requirePasscode(ctx.request, ctx.env)
  if (denied) return denied
  const c = check(ctx)
  if (c instanceof Response) return c
  const value = await ctx.request.text()
  if (value.length > MAX_VALUE_BYTES) return json({ error: 'Value too large' }, 413)
  try {
    JSON.parse(value)
  } catch {
    return json({ error: 'Body must be JSON' }, 400)
  }
  await c.kv.put(c.key, value)
  return json({ ok: true })
}

export const onRequestDelete = async (ctx: Ctx) => {
  const denied = requirePasscode(ctx.request, ctx.env)
  if (denied) return denied
  const c = check(ctx)
  if (c instanceof Response) return c
  await c.kv.delete(c.key)
  return json({ ok: true })
}
