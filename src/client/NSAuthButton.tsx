import React from 'react'
import { useNSAuthContext } from './NSAuthProvider.js'
import type { NSAuthUser } from '../types.js'

// Omit 'onError' because ButtonHTMLAttributes defines it as a React event handler,
// but we want it to accept a plain Error object.
interface NSAuthButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onError'> {
  /** Called with the user object after a successful sign-in redirect. */
  onSuccess?: (user: NSAuthUser) => void
  /** Called if an error occurs (currently informational — errors surface via the redirect). */
  onError?: (err: Error) => void
  /**
   * Where to redirect the user after successful sign-in.
   * Defaults to the current page path.
   */
  successRedirect?: string
}

/**
 * Drop-in "Sign in with NS Discord" button.
 *
 * On click it redirects to the Discord OAuth flow. After the user authorises,
 * Discord redirects back to your callback endpoint, which issues a JWT and
 * redirects the user to `successRedirect` (or the current page).
 *
 * @example
 * <NSAuthButton onSuccess={(user) => console.log('Signed in as', user.username)} />
 */
export function NSAuthButton({
  onSuccess,
  onError,
  successRedirect,
  children,
  ...buttonProps
}: NSAuthButtonProps) {
  const { apiBase, user, isLoading } = useNSAuthContext()

  const handleClick = () => {
    const redirectTo =
      successRedirect ?? window.location.pathname + window.location.search
    const params = new URLSearchParams({ redirect_to: redirectTo })
    window.location.href = `${apiBase}/discord?${params.toString()}`
  }

  // If already authenticated, don't render the button
  if (!isLoading && user) return null

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLoading}
      {...buttonProps}
    >
      {children ?? 'Sign in with NS Discord'}
    </button>
  )
}
