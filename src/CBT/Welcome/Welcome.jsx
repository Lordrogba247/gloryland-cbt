import { useNavigate } from 'react-router-dom'
import './Welcome.css'

function StudentIcon() {
    return (
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
            <path d="M4.5 6h2M4.5 9h2M9.5 6h2M9.5 9h2" />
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

function Welcome() {
    const navigate = useNavigate()

    return (
        <div className="wel-page">
            <div className="wel-wrap">
                <header className="wel-brand">
                    <h1 className="wel-brand__school">GLORYLAND SCHOOLS</h1>
                    <p className="wel-brand__console">EXAM CONSOLE</p>
                </header>

                <p className="wel-hint">
                    <HintIcon />
                    Click Student to take your test
                </p>

                <div className="wel-choices">
                    <button type="button" className="wel-card" onClick={() => navigate('/classes')}>
                        <span className="wel-card__label">
                            <StudentIcon />
                            Take a test
                        </span>
                        <span className="wel-card__name">Student</span>
                    </button>

                    <button type="button" className="wel-admin" onClick={() => navigate('/admin')}>
                        Login as Admin
                    </button>
                    {/* <p className="wel-admin-hint">
                        Admin ID: <strong>ADM-001a</strong> &nbsp;•&nbsp; Password: <strong>secret123</strong>
                    </p> */}
                </div>
            </div>
        </div>
    )
}

export default Welcome