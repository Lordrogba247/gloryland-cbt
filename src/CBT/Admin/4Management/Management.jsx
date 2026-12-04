import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Management.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// Admin token key (same one Dashboard.jsx uses)
const TOKEN_KEY = 'adminToken'

async function api(path, options = {}) {
    const token = sessionStorage.getItem(TOKEN_KEY)
    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...(options.headers || {}),
        },
    })
    if (res.status === 401) {
        const err = new Error('Session expired')
        err.status = 401
        throw err
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.message || 'Something went wrong. Try again.')
    return data
}

export default function ClassManagement() {
    const navigate = useNavigate()
    const [classes, setClasses] = useState([])
    const [loading, setLoading] = useState(true)
    const [name, setName] = useState('')
    const [adding, setAdding] = useState(false)
    const [editingId, setEditingId] = useState(null)
    const [editName, setEditName] = useState('')
    const [error, setError] = useState('')

    const handleError = (err) => {
        if (err.status === 401) {
            sessionStorage.removeItem(TOKEN_KEY)
            navigate('/admin', { replace: true })
            return
        }
        setError(err.message)
    }

    useEffect(() => {
        if (!sessionStorage.getItem(TOKEN_KEY)) {
            navigate('/admin', { replace: true })
            return
        }
        api('/admin/classes')
            .then((data) => setClasses(Array.isArray(data) ? data : data.classes || []))
            .catch(handleError)
            .finally(() => setLoading(false))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const isDuplicate = (value, ignoreId) =>
        classes.some(
            (c) => c.id !== ignoreId && c.name.toLowerCase() === value.toLowerCase()
        )

    const handleAdd = async (e) => {
        e.preventDefault()
        const value = name.trim()
        setError('')
        if (!value) return setError('Enter a class name.')
        if (isDuplicate(value)) return setError(`${value} already exists.`)
        setAdding(true)
        try {
            const created = await api('/admin/classes', {
                method: 'POST',
                body: JSON.stringify({ name: value }),
            })
            setClasses((prev) => [...prev, created])
            setName('')
        } catch (err) {
            handleError(err)
        } finally {
            setAdding(false)
        }
    }

    const startEdit = (c) => {
        setError('')
        setEditingId(c.id)
        setEditName(c.name)
    }

    const cancelEdit = () => {
        setEditingId(null)
        setEditName('')
    }

    const saveEdit = async (c) => {
        const value = editName.trim()
        setError('')
        if (!value) return setError('Class name cannot be empty.')
        if (value === c.name) return cancelEdit()
        if (isDuplicate(value, c.id)) return setError(`${value} already exists.`)
        try {
            const updated = await api(`/admin/classes/${c.id}`, {
                method: 'PUT',
                body: JSON.stringify({ name: value }),
            })
            setClasses((prev) => prev.map((x) => (x.id === c.id ? updated : x)))
            cancelEdit()
        } catch (err) {
            handleError(err)
        }
    }

    const handleDelete = async (c) => {
        if (!window.confirm(`Delete ${c.name}? This cannot be undone.`)) return
        setError('')
        try {
            await api(`/admin/classes/${c.id}`, { method: 'DELETE' })
            setClasses((prev) => prev.filter((x) => x.id !== c.id))
        } catch (err) {
            handleError(err)
        }
    }

    const signOut = () => {
        sessionStorage.removeItem(TOKEN_KEY)
        navigate('/admin', { replace: true })
    }

    return (
        <div className="cm-page">
            <header className="cm-header">
                <div className="cm-brand">
                    <strong>GLORYLAND SCHOOLS</strong>
                    <span>EXAM CONSOLE</span>
                </div>
                <button type="button" className="cm-signout" onClick={signOut}>
                    Sign out
                    <span className="cm-signout-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                    </span>
                </button>
            </header>

            <button type="button" className="cm-back" onClick={() => navigate('/admin/dashboard')}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 14L4 9l5-5" />
                    <path d="M4 9h10a6 6 0 0 1 6 6v3" />
                </svg>
                Back
            </button>

            <main className="cm-main">
                <h1 className="cm-title">Class Management</h1>

                <form className="cm-form" onSubmit={handleAdd}>
                    <label htmlFor="className" className="cm-label">Class name</label>
                    <div className="cm-form-row">
                        <input
                            id="className"
                            className="cm-input"
                            type="text"
                            placeholder="SSS 3F"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="off"
                        />
                        <button type="submit" className="cm-btn cm-btn-add" disabled={adding}>
                            {adding ? 'Adding…' : 'Add Class'}
                        </button>
                    </div>
                </form>

                {error && <p className="cm-error" role="alert">{error}</p>}

                <hr className="cm-divider" />

                {loading ? (
                    <p className="cm-empty">Loading classes…</p>
                ) : classes.length === 0 ? (
                    <p className="cm-empty">No classes yet. Add your first class above.</p>
                ) : (
                    <ul className="cm-list">
                        {classes.map((c) => (
                            <li className="cm-row" key={c.id}>
                                {editingId === c.id ? (
                                    <>
                                        <input
                                            className="cm-edit-input"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') saveEdit(c)
                                                if (e.key === 'Escape') cancelEdit()
                                            }}
                                            autoFocus
                                            aria-label={`New name for ${c.name}`}
                                        />
                                        <button type="button" className="cm-btn cm-btn-red" onClick={() => saveEdit(c)}>
                                            Save
                                        </button>
                                        <button type="button" className="cm-btn cm-btn-outline" onClick={cancelEdit}>
                                            Cancel
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <span className="cm-name">{c.name}</span>
                                        <button type="button" className="cm-btn cm-btn-red" onClick={() => startEdit(c)}>
                                            Edit Class Name
                                        </button>
                                        <button type="button" className="cm-btn cm-btn-outline" onClick={() => handleDelete(c)}>
                                            Delete Class
                                        </button>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </main>
        </div>
    )
}