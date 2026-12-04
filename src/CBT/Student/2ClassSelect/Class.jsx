import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Class.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function ClassIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
      <path d="M4.5 6h2M4.5 9h2M9.5 6h2M9.5 9h2" />
    </svg>
  )
}

function ListIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
      <path d="M1.5 6h13M1.5 9.5h13M6 6v7.5" />
    </svg>
  )
}

function HintIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 20 20">
      <path d="M0 0h20v20H0z" fill="none" />
      <path fill="#8f1918" d="M2.466 12.25a5.158 5.158 0 0 1 9.424-4.197l1.224 2.749l1.664 1.619a.75.75 0 0 1-.218 1.222l-9.727 4.331a.75.75 0 0 1-1.054-.656l-.09-2.32zm6.364 5.087a1.49 1.49 0 0 0 2.685-1.195zm3.256-12.609a.5.5 0 0 1 .694-.134c1.608 1.085 2.715 2.638 2.888 4.424q.024.24.024.487a.5.5 0 1 1-1 0a4 4 0 0 0-.02-.39c-.136-1.418-1.024-2.728-2.452-3.693a.5.5 0 0 1-.134-.694m.49-2.485a.5.5 0 0 1 .688-.165c2.458 1.506 4.58 3.805 4.736 7.904a.5.5 0 0 1-1 .038c-.14-3.676-2-5.706-4.259-7.09a.5.5 0 0 1-.165-.687" />
    </svg>

  )
}

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  )
}

function StudentClassSelect() {
  const navigate = useNavigate()

  const goBackToWelcome = () => {
    navigate('/', { replace: true })
  }

  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const loadClasses = useCallback(async (signal) => {
    setError(false)
    try {
      // SENDS TO BACKEND: GET /student/classes  (no body, no token)
      const res = await fetch(`${API_BASE_URL}/student/classes`, { signal })
      if (!res.ok) throw new Error('Failed to load classes')

      // EXPECTS FROM BACKEND: [ { id, name, hasActiveTest: true | false }, ... ]
      const data = await res.json()
      setClasses(Array.isArray(data) ? data : data.classes || [])
    } catch (err) {
      if (err.name !== 'AbortError') setError(true)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadClasses(controller.signal)
    return () => controller.abort()
  }, [loadClasses])

  const retry = () => {
    setLoading(true)
    loadClasses()
  }

  const handleSelect = (c) => {
    localStorage.setItem('studentClass', JSON.stringify({ id: c.id, name: c.name }))
    localStorage.removeItem('selectedTest') // a new class means the test must be picked again
    navigate('/tests')
  }

  const renderGrid = () => {
    if (loading) return <p className="cls-note">Loading classes...</p>

    if (error) {
      return (
        <p className="cls-note cls-note--error">
          Could not load classes.{' '}
          <button type="button" className="cls-retry" onClick={retry}>
            Retry
          </button>
        </p>
      )
    }

    if (!classes.length) return <p className="cls-note">No classes available. Call the supervisor.</p>

    return (
      <ul className="cls-grid">
        {classes.map((c) => {
          const unavailable = !c.hasActiveTest

          return (
            <li key={c.id}>
              <button
                type="button"
                className={`cls-card${unavailable ? ' is-unavailable' : ''}`}
                disabled={unavailable}
                title={unavailable ? 'No active test for this class' : undefined}
                onClick={() => handleSelect(c)}
              >
                <span className="cls-card__label">
                  {unavailable ? <ListIcon /> : <ClassIcon />}
                  Testing Class
                </span>
                <span className="cls-card__name">{c.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="cls-page">
      <div className="cls-wrap">
        <header className="cls-brand">
          <h1 className="cls-brand__school">GLORYLAND SCHOOLS</h1>
          <p className="cls-brand__console">EXAM CONSOLE</p>
        </header>

        <button type="button" className="cls-back" onClick={goBackToWelcome}>
          <BackIcon />
          <span>Back</span>
        </button>

        <p className="cls-hint">
          <HintIcon />
          Choose your class to view and take tests assigned for your class
        </p>

        {renderGrid()}
      </div>
    </div>
  )
}

export default StudentClassSelect