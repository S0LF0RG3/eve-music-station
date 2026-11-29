// Shared key-value store backed by Cloudflare KV via /api/kv (replaces window.spark.kv).
import { apiFetch, apiError } from './api'

const url = (key: string) => `/api/kv/${encodeURIComponent(key)}`

export const kv = {
  async get<T>(key: string): Promise<T | undefined> {
    const response = await fetch(url(key))
    if (response.status === 404) return undefined
    if (!response.ok) throw await apiError(response)
    return (await response.json()) as T
  },

  async set<T>(key: string, value: T): Promise<void> {
    const response = await apiFetch(url(key), {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(value),
    })
    if (!response.ok) throw await apiError(response)
  },

  async delete(key: string): Promise<void> {
    const response = await apiFetch(url(key), { method: 'DELETE' })
    if (!response.ok && response.status !== 404) throw await apiError(response)
  },
}
