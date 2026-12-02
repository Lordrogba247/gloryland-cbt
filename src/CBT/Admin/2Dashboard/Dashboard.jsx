import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Dashboard.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function SignOutIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="12" fill="currentColor" />
            <path
                d="M7 12h9m0 0-3.5-3.5M16 12l-3.5 3.5"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
            />
        </svg>
    )
}

function ClassIcon({ size = 12 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="4" width="18" height="6" rx="1.5" />
            <rect x="3" y="14" width="18" height="6" rx="1.5" />
        </svg>
    )
}

function TestIcon({ size = 12 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M8 9h8M8 13h8M8 17h5" />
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

function NoteIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 20 20">
            <path d="M0 0h20v20H0z" fill="none" />
            <path fill="#8f1918" d="M2.466 12.25a5.158 5.158 0 0 1 9.424-4.197l1.224 2.749l1.664 1.619a.75.75 0 0 1-.218 1.222l-9.727 4.331a.75.75 0 0 1-1.054-.656l-.09-2.32zm6.364 5.087a1.49 1.49 0 0 0 2.685-1.195zm3.256-12.609a.5.5 0 0 1 .694-.134c1.608 1.085 2.715 2.638 2.888 4.424q.024.24.024.487a.5.5 0 1 1-1 0a4 4 0 0 0-.02-.39c-.136-1.418-1.024-2.728-2.452-3.693a.5.5 0 0 1-.134-.694m.49-2.485a.5.5 0 0 1 .688-.165c2.458 1.506 4.58 3.805 4.736 7.904a.5.5 0 0 1-1 .038c-.14-3.676-2-5.706-4.259-7.09a.5.5 0 0 1-.165-.687" />
        </svg>
    )
}

function Dashboard() {
    const navigate = useNavigate()
    const [stats, setStats] = useState(null)
    const [statsError, setStatsError] = useState(false)

    useEffect(() => {
        const controller = new AbortController()

        const loadStats = async () => {
            try {
                // SENDS TO BACKEND: GET /admin/dashboard/stats  (no body, token in header)
                const res = await fetch(`${API_BASE_URL}/admin/dashboard/stats`, {
                    headers: { Authorization: `Bearer ${sessionStorage.getItem('adminToken')}` },
                    signal: controller.signal,
                })

                if (res.status === 401) {
                    sessionStorage.removeItem('adminToken')
                    navigate('/admin', { replace: true })
                    return
                }
                if (!res.ok) throw new Error('Failed to load stats')

                // EXPECTS FROM BACKEND: { activeTests, closedTests, classes }
                setStats(await res.json())
            } catch (err) {
                if (err.name !== 'AbortError') setStatsError(true)
            }
        }

        loadStats()
        return () => controller.abort()
    }, [navigate])

    const handleSignOut = () => {
        sessionStorage.removeItem('adminToken')
        navigate('/admin', { replace: true })
    }

    const goBackToWelcome = () => {
        navigate('/', { replace: true })
    }

    const show = (value) => (stats ? value : '--')

    return (
        <div className="dash-page">
            <header className="dash-header">
                <div className="dash-brand">
                    <p className="dash-brand__school">GLORYLAND SCHOOLS</p>
                    <p className="dash-brand__console">EXAM CONSOLE</p>
                </div>

                <button type="button" className="dash-signout" onClick={handleSignOut}>
                    <span>Sign out</span>
                    <SignOutIcon />
                </button>
                <button type="button" className="dash-back" onClick={goBackToWelcome}>
                    <BackIcon />
                    <span>Back to welcome</span>
                </button>
            </header>

            <main className="dash-main">
                <h1 className="dash-title">Welcome</h1>
                <p className="dash-subtitle">Welcome back to your Exam Console</p>

                <div className="dash-stats">
                    <div className="dash-stat dash-stat--primary">
                        <span className="dash-stat__label">
                            <TestIcon size={10} />
                            Active Tests
                        </span>
                        <span className="dash-stat__value">{show(stats?.activeTests)}</span>
                    </div>

                    <div className="dash-stat dash-stat--light">
                        <span className="dash-stat__label">
                            <TestIcon size={10} />
                            Closed Tests
                        </span>
                        <span className="dash-stat__value">{show(stats?.closedTests)}</span>
                    </div>

                    <div className="dash-stat dash-stat--gray">
                        <span className="dash-stat__label">
                            <ClassIcon size={10} />
                            Classes
                        </span>
                        <span className="dash-stat__value">{show(stats?.classes)}</span>
                    </div>
                </div>

                {statsError && <p className="dash-stats-error">Could not load the totals right now.</p>}

                <div className="dash-cards">
                    <button
                        type="button"
                        className="dash-card dash-card--primary"
                        onClick={() => navigate('/admin/management')}
                    >
                        <span className="dash-card__label">
                            <ClassIcon />
                            Manage Class
                        </span>
                        <span className="dash-card__title">Class</span>
                        <span className="dash-card__desc">
                            Create, remove, class for students test scheduling
                        </span>
                    </button>

                    <button
                        type="button"
                        className="dash-card dash-card--light"
                        onClick={() => navigate('/admin/schedule')}
                    >
                        <span className="dash-card__label">
                            <TestIcon />
                            Manage Tests
                        </span>
                        <span className="dash-card__title">Test Schedule</span>
                        <span className="dash-card__desc">
                            Schedule, upload test files, Print Test Results, manage tests and more...
                        </span>
                    </button>
                </div>

                <p className="dash-note">
                    <NoteIcon />
                    <span>
                        Kindly Note that exams/tests uploads require assigning classes hence create the
                        class (if not already added) before scheduling/uploading an exam
                    </span>
                </p>
            </main>
        </div>
    )
}

export default Dashboard