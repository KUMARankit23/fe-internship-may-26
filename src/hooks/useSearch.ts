import { useState, useEffect, useRef } from 'react'
import type { Item } from '../types'
import { searchItems } from '../services/mockApi'

export interface UseSearchReturn {
  query: string
  setQuery: (q: string) => void
  results: Item[]
  isLoading: boolean
  error: string | null
}

export function useSearch(): UseSearchReturn {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Holds the debounce timer so we can cancel it on each new keystroke
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Increments with every search dispatch; lets us discard stale responses
  const requestIdRef = useRef(0)

  useEffect(() => {
    // Cancel any pending debounce timer from the previous render
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(async () => {
      // Capture the request ID for this specific invocation
      const currentId = ++requestIdRef.current

      setIsLoading(true)
      setError(null)

      try {
        // Treat whitespace-only queries the same as an empty query
        const results = await searchItems(query.trim())

        // Discard this response if a newer request has already been dispatched
        if (currentId !== requestIdRef.current) return

        setResults(results)
      } catch (err) {
        if (currentId !== requestIdRef.current) return

        setError(err instanceof Error ? err.message : 'Something went wrong')
      } finally {
        // Only update loading state if this is still the latest request
        if (currentId === requestIdRef.current) {
          setIsLoading(false)
        }
      }
    }, 300)

    // Cleanup: cancel the timer and invalidate any in-flight request on
    // unmount or before the next effect run (new query)
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
      }
      // Bump the request ID so any in-flight promise's response is ignored
      requestIdRef.current++
    }
  }, [query])

  return { query, setQuery, results, isLoading, error }
}
