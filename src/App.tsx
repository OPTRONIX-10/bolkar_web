import { useEffect, useState } from 'react'
import { access } from './api'
import { Applications } from './pages/Applications'
import { Audit } from './pages/Audit'
import { Login } from './pages/Login'
import { Schemes } from './pages/Schemes'

const PAGES = { Applications, Schemes, 'Audit log': Audit }
type PageName = keyof typeof PAGES

export function App() {
  const [signedIn, setSignedIn] = useState(access.get() !== '')
  const [page, setPage] = useState<PageName>('Applications')
  // Pressing a menu item always returns to the top of that page.
  const [visit, setVisit] = useState(0)

  useEffect(() => {
    const signOut = () => {
      access.clear()
      setSignedIn(false)
    }
    window.addEventListener('signed-out', signOut)
    return () => window.removeEventListener('signed-out', signOut)
  }, [])

  if (!signedIn) return <Login onSuccess={() => setSignedIn(true)} />

  const Page = PAGES[page]
  return (
    <div className="shell">
      <nav className="sidebar">
        <div className="brand">
          Bolkar<span>Block office</span>
        </div>
        {(Object.keys(PAGES) as PageName[]).map((name) => (
          <button key={name} type="button" aria-current={name === page ? 'page' : undefined} onClick={() => { setPage(name); setVisit(visit + 1) }}>
            {name}
          </button>
        ))}
        <button type="button" className="sign-out" onClick={() => window.dispatchEvent(new Event('signed-out'))}>
          Sign out
        </button>
      </nav>
      <main className="content">
        <Page key={visit} />
      </main>
    </div>
  )
}
