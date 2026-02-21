import React from 'react'
import { NSAuthButton, useNSUser } from 'ns-auth/client'

const s: Record<string, React.CSSProperties> = {
  page: { padding: '2rem', maxWidth: '680px', margin: '0 auto' },
  heading: { fontSize: '1.5rem', marginBottom: '0.5rem', color: '#c3caf5' },
  sub: { color: '#8892b0', marginBottom: '2rem', lineHeight: 1.6 },
  card: {
    background: '#1a1d2e',
    border: '1px solid #2d3148',
    borderRadius: '8px',
    padding: '1.5rem',
    marginBottom: '1.5rem',
  },
  label: { fontSize: '0.75rem', color: '#5c6a8c', textTransform: 'uppercase', letterSpacing: '0.08em' },
  value: { fontSize: '1rem', color: '#e8e8e8', margin: '0.25rem 0 1rem' },
  badge: (ok: boolean): React.CSSProperties => ({
    display: 'inline-block',
    padding: '0.1rem 0.5rem',
    borderRadius: '999px',
    fontSize: '0.8rem',
    background: ok ? '#1a3a2a' : '#3a1a1a',
    color: ok ? '#4ade80' : '#f87171',
    border: `1px solid ${ok ? '#166534' : '#7f1d1d'}`,
  }),
  pre: {
    background: '#0d1020',
    border: '1px solid #2d3148',
    borderRadius: '6px',
    padding: '1rem',
    overflowX: 'auto',
    fontSize: '0.8rem',
    color: '#a8b4d8',
    lineHeight: 1.6,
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
  signOut: {
    padding: '0.5rem 1rem',
    background: 'transparent',
    color: '#f87171',
    border: '1px solid #7f1d1d',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '0.85rem',
    marginTop: '1rem',
  },
}

export function Home() {
  const { user, isAuthenticated, isLoading, signOut } = useNSUser()

  return (
    <div style={s.page}>
      <h1 style={s.heading}>NS Auth Example</h1>
      <p style={s.sub}>
        A reference integration demonstrating Discord-based authentication for Network School
        applications. Sign in with your NS Discord account to explore member and long-termer
        protected pages.
      </p>

      {isLoading && <p style={{ color: '#5c6a8c' }}>Loading…</p>}

      {!isLoading && !isAuthenticated && (
        <div style={s.card}>
          <p style={{ marginTop: 0, color: '#8892b0' }}>
            Sign in with your NS Discord account to continue.
          </p>
          <NSAuthButton style={s.button} />
        </div>
      )}

      {!isLoading && isAuthenticated && user && (
        <>
          <div style={s.card}>
            <p style={s.label}>Signed in as</p>
            <p style={s.value}>{user.username}</p>

            <p style={s.label}>Discord ID</p>
            <p style={s.value}>{user.sub}</p>

            <p style={s.label}>Roles</p>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <span style={s.badge(user.roles.isMember)}>
                {user.roles.isMember ? '✓' : '✗'} ns-member
              </span>
              <span style={s.badge(user.roles.isLongtermer)}>
                {user.roles.isLongtermer ? '✓' : '✗'} ns-longtermer
              </span>
            </div>

            <p style={s.label}>Session expires</p>
            <p style={s.value}>{new Date(user.exp * 1000).toLocaleString()}</p>

            <button style={s.signOut} onClick={signOut}>
              Sign out
            </button>
          </div>

          <div style={s.card}>
            <p style={{ ...s.label, marginBottom: '0.75rem' }}>JWT payload (decoded)</p>
            <pre style={s.pre}>{JSON.stringify(user, null, 2)}</pre>
          </div>
        </>
      )}
    </div>
  )
}
