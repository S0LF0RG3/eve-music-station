// POST /api/llm  { prompt: string, jsonMode?: boolean } -> { text: string }
// Proxies Eve's text generation to Ollama Cloud. The API key never reaches the browser.
import { json, requirePasscode, type AuthEnv } from '../../server/auth'

interface Env extends AuthEnv {
  OLLAMA_API_KEY?: string
  OLLAMA_MODEL?: string
  OLLAMA_BASE_URL?: string
}

const DEFAULT_MODEL = 'kimi-k3.1-pro:cloud'
const MAX_PROMPT_CHARS = 50_000

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const denied = requirePasscode(request, env)
  if (denied) return denied

  if (!env.OLLAMA_API_KEY) {
    return json({ error: 'OLLAMA_API_KEY is not configured on the server' }, 500)
  }

  let body: { prompt?: unknown; jsonMode?: unknown }
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const prompt = body.prompt
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return json({ error: 'prompt is required' }, 400)
  }
  if (prompt.length > MAX_PROMPT_CHARS) {
    return json({ error: 'prompt is too long' }, 413)
  }

  const baseUrl = (env.OLLAMA_BASE_URL || 'https://ollama.com').replace(/\/$/, '')
  let upstream: Response
  try {
    upstream = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${env.OLLAMA_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OLLAMA_MODEL || DEFAULT_MODEL,
        messages: [{ role: 'user', content: prompt }],
        stream: false,
        ...(body.jsonMode === true ? { format: 'json' } : {}),
      }),
    })
  } catch (error) {
    return json({ error: 'Could not reach Ollama', detail: String(error).slice(0, 300) }, 502)
  }

  if (!upstream.ok) {
    const detail = (await upstream.text()).slice(0, 500)
    return json({ error: `Ollama returned ${upstream.status}`, detail }, 502)
  }

  const data = (await upstream.json()) as { message?: { content?: string } }
  // Some reasoning models inline their thinking; keep only the answer.
  const text = (data.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim()
  if (!text) {
    return json({ error: 'Ollama returned an empty response' }, 502)
  }
  return json({ text })
}
