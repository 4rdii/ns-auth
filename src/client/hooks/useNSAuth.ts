import { useNSAuthContext } from '../NSAuthProvider.js'
import type { NSAuthUser } from '../../types.js'

export interface UseNSAuthResult {
  user: NSAuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  isMember: boolean
  isLongtermer: boolean
  /** Navigate to the Discord OAuth sign-in page. */
  signIn: (options?: SignInOptions) => void
  signOut: () => Promise<void>
  refresh: () => Promise<void>
}

interface SignInOptions {
  /** Where to send the user after a successful sign-in (default: current path). */
  redirectTo?: string
}

/**
 * Full NS auth hook — includes a `signIn` helper alongside the user state.
 *
 * @example
 * const { user, signIn, signOut, isAuthenticated } = useNSAuth()
 */
export function useNSAuth(): UseNSAuthResult {
  const { user, isLoading, signOut, refresh, apiBase } = useNSAuthContext()

  const signIn = ({ redirectTo }: SignInOptions = {}) => {
    const destination =
      redirectTo ?? window.location.pathname + window.location.search
    const params = new URLSearchParams({ redirect_to: destination })
    window.location.href = `${apiBase}/discord?${params.toString()}`
  }

  return {
    user,
    isLoading,
    isAuthenticated: user !== null,
    isMember: user?.roles.isMember ?? false,
    isLongtermer: user?.roles.isLongtermer ?? false,
    signIn,
    signOut,
    refresh,
  }
}
