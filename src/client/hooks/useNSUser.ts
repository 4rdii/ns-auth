import { useNSAuthContext } from '../NSAuthProvider.js'
import type { NSAuthUser } from '../../types.js'

export interface UseNSUserResult {
  /** The authenticated user, or null if not signed in. */
  user: NSAuthUser | null
  /** True once the initial /me check has completed. */
  isLoading: boolean
  /** True when a valid session exists. */
  isAuthenticated: boolean
  /** True when the user holds the ns-member role. */
  isMember: boolean
  /** True when the user holds the ns-longtermer role. */
  isLongtermer: boolean
  /** Sign the user out (clears the session cookie). */
  signOut: () => Promise<void>
  /** Re-fetch the user from the server (useful after role changes). */
  refresh: () => Promise<void>
}

/**
 * Access the current NS auth user and session state.
 *
 * Must be used inside <NSAuthProvider>.
 *
 * @example
 * function MyComponent() {
 *   const { user, isAuthenticated, signOut } = useNSUser()
 *   if (!isAuthenticated) return <NSAuthButton />
 *   return <p>Welcome, {user.username}</p>
 * }
 */
export function useNSUser(): UseNSUserResult {
  const { user, isLoading, signOut, refresh } = useNSAuthContext()

  return {
    user,
    isLoading,
    isAuthenticated: user !== null,
    isMember: user?.roles.isMember ?? false,
    isLongtermer: user?.roles.isLongtermer ?? false,
    signOut,
    refresh,
  }
}
