import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Test.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const readJson = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key))
    } catch {
        return null
    }
}

function BackIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5.5 3 2.5 6l3 3" />
            <path d="M2.5 6h6.5a4 4 0 0 1 0 8H7" />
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

function StudentTests() {
    const navigate = useNavigate()

    // set on the class select screen
    const [studentClass] = useState(() => readJson('studentClass'))

    const [tests, setTests] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    // no class picked (e.g. page opened directly): go back and pick one
    useEffect(() => {
        if (!studentClass) navigate('/classes', { replace: true })
    }, [studentClass, navigate])

    const loadTests = useCallback(
        async (signal) => {
            if (!studentClass) return
            setLoadError('')
            try {
                // SENDS TO BACKEND: GET /student/classes/:classId/tests  (no body, no token)
                const res = await fetch(
                    `${API_BASE_URL}/student/classes/${encodeURIComponent(studentClass.id)}/tests`,
                    { signal }
                )

                const data = await res.json().catch(() => ({}))
                if (!res.ok) {
                    setLoadError(data.message || 'Could not load the tests')
                    return
                }

                // EXPECTS FROM BACKEND: [ { id, className, subject, duration }, ... ]  (active tests only)
                setTests(Array.isArray(data) ? data : data.tests || [])
            } catch (err) {
                if (err.name !== 'AbortError') setLoadError('Cannot reach the server. Call the supervisor.')
            } finally {
                if (!signal?.aborted) setLoading(false)
            }
        },
        [studentClass]
    )

    useEffect(() => {
        const controller = new AbortController()
        loadTests(controller.signal)
        return () => controller.abort()
    }, [loadTests])

    const retry = () => {
        setLoading(true)
        loadTests()
    }

    // No server call here: remember the test, then the student verifies their identity
    const handleStart = (test) => {
        localStorage.setItem('selectedTest', JSON.stringify({ id: test.id, subject: test.subject }))
        navigate('/student')
    }

    const renderList = () => {
        if (loading) return <p className="tst-note">Loading tests...</p>

        if (loadError) {
            return (
                <p className="tst-note tst-note--error">
                    {loadError}{' '}
                    <button type="button" className="tst-retry" onClick={retry}>
                        Retry
                    </button>
                </p>
            )
        }

        if (!tests.length) return <p className="tst-note">You have no active test right now.</p>

        return (
            <ul className="tst-list">
                {tests.map((t) => (
                    <li className="tst-row" key={t.id}>
                        <span className="tst-row__class">{t.className || studentClass?.name}</span>
                        <span className="tst-row__subject">{t.subject}</span>
                        <button type="button" className="tst-row__start" onClick={() => handleStart(t)}>
                            Start test
                        </button>
                    </li>
                ))}
            </ul>
        )
    }

    if (!studentClass) return null

    return (
        <div className="tst-page">
            <header className="tst-header">
                <p className="tst-brand__school">GLORYLAND SCHOOLS</p>
                <p className="tst-brand__console">EXAM CONSOLE</p>
                <button type="button" className="tst-back" onClick={() => navigate('/classes')}>
                    <BackIcon />
                    Back
                </button>
            </header>

            <main className="tst-main">
                <h1 className="tst-title">Available Tests</h1>

                <p className="tst-hint">
                    <HintIcon />
                    Ensure you have confirmed this test is for your Class before taking this test
                </p>

                {renderList()}
            </main>
        </div>
    )
}

export default StudentTests