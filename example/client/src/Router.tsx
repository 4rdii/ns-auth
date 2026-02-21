import React, { useEffect, useState } from 'react'
import { Home } from './pages/Home.js'
import { Dashboard } from './pages/Dashboard.js'
import { Longtermer } from './pages/Longtermer.js'

export function Router() {
  const [path, setPath] = useState(window.location.pathname)

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  if (path === '/dashboard') return <Dashboard />
  if (path === '/longtermer') return <Longtermer />
  return <Home />
}
