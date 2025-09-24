import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_URL}/auth/session`, { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) throw new Error('No session')
        return r.json()
      })
      .then((data) => setSession(data))
      .catch(() => setSession(null))
      .finally(() => setLoading(false))
  }, [])

  const [cacheKey, setCacheKey] = useState('')
  const [cacheValue, setCacheValue] = useState('')
  const [readValue, setReadValue] = useState('')

  const writeCache = async () => {
    await fetch(`${API_URL}/api/cache`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: cacheKey, value: cacheValue })
    })
    alert('Cached!')
  }

  const readCache = async () => {
    const res = await fetch(`${API_URL}/api/cache/${encodeURIComponent(cacheKey)}`, { credentials: 'include' })
    const txt = await res.text()
    setReadValue(txt || '(empty)')
  }

  return (
    <div className="container py-4">
      <h1 className="mb-4">React + NestJS + Auth.js + SQLite + Redis</h1>

      {loading ? (
        <p>Loading session...</p>
      ) : session?.user ? (
        <div className="alert alert-success">
          Signed in as <strong>{session.user.name || session.user.email}</strong>
          <div className="mt-2">
            <a className="btn btn-outline-danger btn-sm" href={`${API_URL}/auth/signout`}>Sign out</a>
          </div>
        </div>
      ) : (
        <div className="alert alert-warning">
          Not signed in
          <div className="mt-2">
            <a className="btn btn-primary btn-sm" href={`${API_URL}/auth/signin/github`}>Sign in with GitHub</a>
          </div>
        </div>
      )}

      <hr />

      <h2 className="h5">Redis cache demo</h2>
      <div className="row g-2">
        <div className="col-md-4">
          <input className="form-control" placeholder="key" value={cacheKey} onChange={(e) => setCacheKey(e.target.value)} />
        </div>
        <div className="col-md-4">
          <input className="form-control" placeholder="value" value={cacheValue} onChange={(e) => setCacheValue(e.target.value)} />
        </div>
        <div className="col-md-4 d-flex gap-2">
          <button className="btn btn-outline-primary" onClick={writeCache}>Write</button>
          <button className="btn btn-outline-secondary" onClick={readCache}>Read</button>
        </div>
      </div>
      <div className="mt-2"><code>{readValue}</code></div>
    </div>
  )
}

export default App