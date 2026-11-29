// Drop-in replacement for @github/spark/hooks useKV.
// Form settings (and the ElevenLabs key) are kept in this browser's localStorage.
import { useCallback, useState } from 'react'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function useKV<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const [value, setState] = useState<T>(() => read(key, initialValue))

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      setState(prev => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        try {
          localStorage.setItem(key, JSON.stringify(resolved))
        } catch {
          /* storage unavailable */
        }
        return resolved
      })
    },
    [key]
  )

  const deleteValue = useCallback(() => {
    try {
      localStorage.removeItem(key)
    } catch {
      /* storage unavailable */
    }
    setState(initialValue)
  }, [key, initialValue])

  return [value, setValue, deleteValue]
}
