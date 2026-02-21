import React, { useEffect, useState } from 'react'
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
    background: '#5865F2',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '0.95rem',
    fontWeight: 600,
  },
  pre: {
    background: '#0d1020',
    border: '1px solid #2d3148',
    borderRadius: '6px',
    padding: '1rem',
    overflowX: 'auto',
    fontSize: '0.8rem',
    color: '#a8b4d8',
    lineHeight: 1.6,
    whiteSpace: 'pre-wrap',
  },
  restricted: { color: '#f87171', fontStyle: 'italic' },
}

export function Dashboard() {
  const { user, isAuthenticated, isLoading, isMember } = useNSUser()
  const [apiData, setApiData] = useState<object | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthenticated) return
    fetch('/api/member-area', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : r.json().then((e: object) => Promise.reject(e))))
      .then(setApiData)
      .catch((e: { message?: string }) => setApiError(e?.message ?? 'API error'))
  }, [isAuthenticated])

  if (isLoading) return <div style={s.page}><p>Loading…</p></div>

  if (!isAuthenticated) {
    return (
      <div style={s.page}>
        <h1 style={s.heading}>Member Dashboard</h1>
        <div style={s.card}>
          <p style={{ color: '#8892b0', marginTop: 0 }}>
            Sign in to access the member dashboard.
          </p>
          <NSAuthButton style={s.button} successRedirect="/dashboard" />
        </div>
      </div>
    )
  }

  if (!isMember) {
    return (
      <div style={s.page}>
        <h1 style={s.heading}>Member Dashboard</h1>
        <div style={s.card}>
          <p style={s.restricted}>
            This page is restricted to NS members. Your account ({user?.username}) does not hold
            the <strong>ns-member</strong> role.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={s.page}>
      <h1 style={s.heading}>Member Dashboard</h1>
      <p style={{ color: '#8892b0', marginBottom: '1.5rem' }}>
        Welcome, <strong style={{ color: '#e8e8e8' }}>{user?.username}</strong>. This page is only
        visible to NS members.
      </p>

      <div style={s.card}>
        <p style={{ margin: '0 0 0.5rem', color: '#5c6a8c', fontSize: '0.75rem', textTransform: 'uppercase' }}>
          GET /api/member-area response
        </p>
        {apiError && <p style={s.restricted}>{apiError}</p>}
        {apiData && <pre style={s.pre}>{JSON.stringify(apiData, null, 2)}</pre>}
      </div>
    </div>
  )
}
