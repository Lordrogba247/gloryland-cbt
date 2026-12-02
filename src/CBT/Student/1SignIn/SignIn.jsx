import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './SignIn.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const readJson = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key))
    } catch {
        return null
    }
}

function StudentSignIn() {
    const navigate = useNavigate()

    // set by the class and test screens
    const [studentClass] = useState(() => readJson('studentClass'))
    const [selectedTest] = useState(() => readJson('selectedTest'))

    const [fullName, setFullName] = useState('')
    const [admissionNo, setAdmissionNo] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    // opened directly without picking a class and test: send them back to pick
    useEffect(() => {
        if (!studentClass || !selectedTest) navigate('/classes', { replace: true })
    }, [studentClass, selectedTest, navigate])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        // collapse double spaces so "Ade  Bola" matches "Ade Bola"
        const name = fullName.trim().replace(/\s+/g, ' ')
        const admNo = admissionNo.trim()

        if (!name || !admNo) {
            setError('Enter your full name and admission number')
            return
        }

        setLoading(true)
        try {
            // SENDS TO BACKEND: POST /student/verify-exam  (JSON, no token)
            const res = await fetch(`${API_BASE_URL}/student/verify-exam`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fullName: name,
                    admissionNo: admNo, // always a string, may be alphanumeric
                    classId: studentClass.id,
                    testId: selectedTest.id,
                }),
            })

            const data = await res.json().catch(() => ({}))

            if (!res.ok) {
                setError(data.message || 'Could not start the test. Check your details and try again.')
                return
            }

            // EXPECTS FROM BACKEND: { student: {...}, test: { id, subject, duration, ... } }
            // localStorage (not sessionStorage) so the exam can resume after a refresh or power cut
            localStorage.setItem(
                'studentSession',
                JSON.stringify({ student: data.student, test: data.test })
            )
            navigate('/exam', { replace: true })
        } catch {
            setError('Cannot reach the server. Call the supervisor.')
        } finally {
            setLoading(false)
        }
    }

    if (!studentClass || !selectedTest) return null

    return (
        <div className="stud-signin-page">
            <div className="stud-signin-wrap">
                <header className="stud-signin-brand">
                    <h1 className="stud-signin-brand__school">GLORYLAND SCHOOLS</h1>
                    <p className="stud-signin-brand__console">EXAM CONSOLE</p>
                </header>

                <form className="stud-signin-card" onSubmit={handleSubmit} noValidate>
                    <div className="stud-signin-field">
                        <label htmlFor="fullName">Full name</label>
                        <input
                            id="fullName"
                            type="text"
                            placeholder="Type here..."
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            autoComplete="off"
                            spellCheck="false"
                        />
                    </div>

                    <div className="stud-signin-field">
                        <label htmlFor="admissionNo">Admission No</label>
                        <input
                            id="admissionNo"
                            type="text"
                            placeholder="Type here..."
                            value={admissionNo}
                            onChange={(e) => setAdmissionNo(e.target.value)}
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck="false"
                        />
                    </div>

                    {error && <p className="stud-signin-error" role="alert">{error}</p>}

                    <button type="submit" className="stud-signin-btn" disabled={loading}>
                        {loading ? 'Starting...' : 'Start Test'}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default StudentSignIn