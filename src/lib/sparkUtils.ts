// Formerly wrapped GitHub Spark's window.spark.llm (retired with Spark).
// Text generation now goes to /api/llm, which calls Ollama Cloud (kimi-k3.1-pro:cloud).
import { apiFetch, apiError } from './api'

export function createPrompt(strings: TemplateStringsArray, ...values: any[]): string {
  return strings.reduce(
    (out, str, i) => out + str + (i < values.length ? String(values[i] ?? '') : ''),
    ''
  )
}

/**
 * Ask Eve's LLM for text. `model` is ignored: the server picks the model
 * (OLLAMA_MODEL, default kimi-k3.1-pro:cloud). Throws on failure.
 */
export async function callLLM(prompt: string, _model?: string, jsonMode?: boolean): Promise<string> {
  const response = await apiFetch('/api/llm', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt, jsonMode: !!jsonMode }),
  })
  if (!response.ok) throw await apiError(response)
  const data = (await response.json()) as { text?: string }
  if (!data.text) throw new Error('Empty response from LLM')
  return data.text
}
