import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './SignIn.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function BackIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </svg>
    )
}

function SignIn() {
    const navigate = useNavigate()
    const [adminId, setAdminId] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!adminId.trim() || !password) {
            setError('Enter your Admin ID and password')
            return
        }

        setLoading(true)
        try {
            // SENDS TO BACKEND: POST /admin/login  (JSON)
            const res = await fetch(`${API_BASE_URL}/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ adminId: adminId.trim(), password }),
            })

            const data = await res.json().catch(() => ({}))

            if (!res.ok) {
                setError(data.message || 'Invalid Admin ID or password')
                return
            }

            // EXPECTS FROM BACKEND: { token, admin: { id, name } }
            sessionStorage.setItem('adminToken', data.token)
            navigate('/admin/dashboard')
        } catch {
            setError('Cannot reach the server. Check the connection and try again.')
        } finally {
            setLoading(false)
        }
    }

    const goBackToWelcome = () => {
        navigate('/', { replace: true })
    }

    return (
        <div className="signin-page">
            <div className="signin-wrap">
                <header className="signin-brand">
                    <h1 className="signin-brand__school">GLORYLAND SCHOOLS</h1>
                    <p className="signin-brand__console">EXAM CONSOLE</p>
                </header>

                <button type="button" className="signin-back" onClick={goBackToWelcome}>
                    <BackIcon />
                    <span>Back</span>
                </button>

                <form className="signin-card" onSubmit={handleSubmit} noValidate>
                    <div className="signin-field">
                        <label htmlFor="adminId">Admin ID</label>
                        <input
                            id="adminId"
                            type="text"
                            placeholder="Type here..."
                            value={adminId}
                            onChange={(e) => setAdminId(e.target.value)}
                            autoComplete="username"
                            autoCapitalize="off"
                            spellCheck="false"
                        />
                    </div>

                    <div className="signin-field">
                        <label htmlFor="password">Password</label>
                        <input
                            id="password"
                            type="password"
                            placeholder="Type here..."
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                        />
                    </div>

                    {error && <p className="signin-error" role="alert">{error}</p>}

                    <button type="submit" className="signin-btn" disabled={loading}>
                        {loading ? 'Signing in...' : 'Sign in'}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default SignIn