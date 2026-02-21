import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { NSAuthUser } from '../types.js'

// ─── Context ──────────────────────────────────────────────────────────────────

export interface NSAuthContextValue {
  user: NSAuthUser | null
  isLoading: boolean
  /** Base path for auth API calls (default: '/auth') */
  apiBase: string
  signOut: () => Promise<void>
  /** Re-fetch the current user from /me */
  refresh: () => Promise<void>
}

export const NSAuthContext = createContext<NSAuthContextValue | null>(null)

export function useNSAuthContext(): NSAuthContextValue {
  const ctx = useContext(NSAuthContext)
  if (!ctx) {
    throw new Error('useNSAuthContext must be used inside <NSAuthProvider>')
  }
  return ctx
}

// ─── Provider ─────────────────────────────────────────────────────────────────

interface NSAuthProviderProps {
  children: React.ReactNode
  /** Base path where the auth routes are mounted (default: '/auth') */
  apiBase?: string
}

/**
 * Wrap your app (or layout) with NSAuthProvider to enable NS auth hooks.
 *
 * @example
 * <NSAuthProvider apiBase="/auth">
 *   <App />
 * </NSAuthProvider>
 */
export function NSAuthProvider({ children, apiBase = '/auth' }: NSAuthProviderProps) {
  const [user, setUser] = useState<NSAuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/me`, { credentials: 'include' })
      if (res.ok) {
        const data = (await res.json()) as NSAuthUser
        setUser(data)
      } else {
        setUser(null)
      }
    } catch {
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [apiBase])

  useEffect(() => {
    // After a successful OAuth callback, Discord redirects back to the app.
    // We detect the ?ns_auth=1 query param, strip it from the URL, and the
    // fetchUser call below picks up the newly-set cookie automatically.
    const params = new URLSearchParams(window.location.search)
    if (params.get('ns_auth') === '1') {
      params.delete('ns_auth')
      const newSearch = params.toString()
      const newUrl =
        window.location.pathname + (newSearch ? `?${newSearch}` : '') + window.location.hash
      window.history.replaceState({}, '', newUrl)
    }

    fetchUser()
  }, [fetchUser])

  const signOut = useCallback(async () => {
    try {
      await fetch(`${apiBase}/signout`, {
        method: 'POST',
        credentials: 'include',
      })
    } finally {
      setUser(null)
    }
  }, [apiBase])

  return (
    <NSAuthContext.Provider
      value={{ user, isLoading, apiBase, signOut, refresh: fetchUser }}
    >
      {children}
    </NSAuthContext.Provider>
  )
}
