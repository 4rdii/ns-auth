import React, { useState } from 'react'
import { NSAuthButton, useNSUser } from 'ns-auth/client'

const s: Record<string, React.CSSProperties> = {
  page: { padding: '2rem', maxWidth: '680px', margin: '0 auto' },
  heading: { fontSize: '1.5rem', marginBottom: '0.5rem', color: '#c3caf5' },
  card: {
    background: '#1a1d2e',
    border: '1px solid #2d3148',
    borderRadius: '8px',
    padding: '1.5rem',
    marginBottom: '1.5rem',
  },
  button: {
    padding: '0.6rem 1.2rem',
    background: '#7c3aed',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '0.95rem',
    fontWeight: 600,
  },
  signIn: {
    padding: '0.6rem 1.2rem',
    background: '#5865F2',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '0.95rem',
    fontWeight: 600,
  },
  success: {
    background: '#1a3a2a',
    border: '1px solid #166534',
    borderRadius: '6px',
    padding: '1rem',
    color: '#4ade80',
    fontSize: '0.9rem',
  },
  restricted: { color: '#f87171', fontStyle: 'italic' },
}

export function Longtermer() {
  const { user, isAuthenticated, isLoading, isLongtermer } = useNSUser()
  const [endorseResult, setEndorseResult] = useState<string | null>(null)
  const [endorseError, setEndorseError] = useState<string | null>(null)

  const handleEndorse = async () => {
    setEndorseResult(null)
    setEndorseError(null)
    try {
      const res = await fetch('/api/endorse', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'example-endorsement' }),
      })
      const data = await res.json() as { message?: string }
      if (res.ok) {
        setEndorseResult(data.message ?? 'Endorsed!')
      } else {
        setEndorseError(data.message ?? 'Error endorsing')
      }
    } catch {
      setEndorseError('Network error')
    }
  }

  if (isLoading) return <div style={s.page}><p>Loading…</p></div>

  if (!isAuthenticated) {
    return (
      <div style={s.page}>
        <h1 style={s.heading}>Long-termer Area</h1>
        <div style={s.card}>
          <p style={{ color: '#8892b0', marginTop: 0 }}>
            Sign in to access the long-termer area.
          </p>
          <NSAuthButton style={s.signIn} successRedirect="/longtermer" />
        </div>
      </div>
    )
  }

  if (!isLongtermer) {
    return (
      <div style={s.page}>
        <h1 style={s.heading}>Long-termer Area</h1>
        <div style={s.card}>
          <p style={s.restricted}>
            This page is restricted to NS long-termers. Your account ({user?.username}) does not
            hold the <strong>ns-longtermer</strong> role.
          </p>
          <p style={{ color: '#5c6a8c', fontSize: '0.85rem' }}>
            Member status: {user?.roles.isMember ? 'ns-member ✓' : 'not a member'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={s.page}>
      <h1 style={s.heading}>Long-termer Area</h1>
      <p style={{ color: '#8892b0', marginBottom: '1.5rem' }}>
        Welcome, <strong style={{ color: '#e8e8e8' }}>{user?.username}</strong>. This page is only
        visible to NS long-termers.
      </p>

      <div style={s.card}>
        <p style={{ margin: '0 0 1rem', color: '#c3caf5' }}>
          Submit a test endorsement via <code>POST /api/endorse</code>:
        </p>
        <button style={s.button} onClick={handleEndorse}>
          Submit endorsement
        </button>

        {endorseResult && (
          <div style={{ ...s.success, marginTop: '1rem' }}>
            {endorseResult}
          </div>
        )}
        {endorseError && (
          <p style={{ ...s.restricted, marginTop: '0.75rem' }}>{endorseError}</p>
        )}
      </div>
    </div>
  )
}
