import React from 'react'
import { NSAuthProvider } from 'ns-auth/client'
import { Router } from './Router.js'

const styles: Record<string, React.CSSProperties> = {
  nav: {
    display: 'flex',
    gap: '1rem',
    padding: '1rem 2rem',
    background: '#1a1d2e',
    borderBottom: '1px solid #2d3148',
    alignItems: 'center',
  },
  navBrand: {
    fontWeight: 700,
    fontSize: '1.1rem',
    color: '#7b8cff',
    marginRight: 'auto',
    textDecoration: 'none',
  },
  navLink: {
    color: '#a0aec0',
    textDecoration: 'none',
    fontSize: '0.9rem',
    padding: '0.25rem 0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    background: 'none',
    border: 'none',
    fontFamily: 'inherit',
  },
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    window.history.pushState({}, '', href)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
  return (
    <a href={href} onClick={handleClick} style={styles.navLink}>
      {children}
    </a>
  )
}

export function App() {
  return (
    <NSAuthProvider apiBase="/auth">
      <nav style={styles.nav}>
        <NavLink href="/">
          <span style={styles.navBrand}>NS Auth</span>
        </NavLink>
        <NavLink href="/">Home</NavLink>
        <NavLink href="/dashboard">Dashboard</NavLink>
        <NavLink href="/longtermer">Long-termer</NavLink>
      </nav>
      <Router />
    </NSAuthProvider>
  )
}
