import { useNavigate } from 'react-router-dom'
import './AdminHeader.css'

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

function BackIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </svg>
    )
}

function AdminHeader({ showBack = false, backTo = '/admin/dashboard' }) {
    const navigate = useNavigate()

    const handleSignOut = () => {
        sessionStorage.removeItem('adminToken')
        navigate('/admin', { replace: true })
    }

    return (
        <div className="admin-header-wrap">
            <header className="admin-header">
                <div className="admin-brand">
                    <p className="admin-brand__school">GLORYLAND SCHOOLS</p>
                    <p className="admin-brand__console">EXAM CONSOLE</p>
                </div>

                <button type="button" className="admin-signout" onClick={handleSignOut}>
                    <span>Sign out</span>
                    <SignOutIcon />
                </button>
            </header>

            {showBack && (
                <button type="button" className="admin-back" onClick={() => navigate(backTo)}>
                    <BackIcon />
                    <span>Back</span>
                </button>
            )}
        </div>
    )
}

export default AdminHeader