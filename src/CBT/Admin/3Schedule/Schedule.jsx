import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminHeader from '../AdminHeader/AdminHeader'
import './Schedule.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const EXAM_FILE_ACCEPT = '.xlsx,.xls, .csv, .docx, .doc, .pdf, .jpg, .jpeg, .png, .gif' // confirm accepted formats with the backend dev

const authHeader = () => ({ Authorization: `Bearer ${sessionStorage.getItem('adminToken')}` })

const escapeHtml = (value) =>
    String(value ?? '').replace(
        /[&<>"']/g,
        (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
    )

// Builds the printable results page opened by "Print Results"
function buildResultsHtml(test, data) {
    const info = data.test || {}
    const results = Array.isArray(data.results) ? data.results : []

    const rows = results
        .map(
            (r, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${escapeHtml(r.studentId)}</td>
          <td>${escapeHtml(r.name)}</td>
          <td>${escapeHtml(r.score)} / ${escapeHtml(r.total)}</td>
        </tr>`
        )
        .join('')

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(info.subject || test.subject)} - Results</title>
  <style>
    body { font-family: Inter, system-ui, sans-serif; color: #2a0505; margin: 32px; }
    h1 { margin: 0; font-size: 16px; }
    h2 { margin: 2px 0 0; font-size: 13px; font-weight: 400; }
    .meta { margin: 16px 0; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #999; padding: 6px 8px; text-align: left; }
    th { background: #f0e6e6; }
    .empty { font-size: 12px; font-style: italic; }
  </style>
</head>
<body>
  <h1>GLORYLAND SCHOOLS</h1>
  <h2>EXAM CONSOLE - TEST RESULTS</h2>
  <p class="meta">
    <strong>Subject:</strong> ${escapeHtml(info.subject || test.subject)} &nbsp;|&nbsp;
    <strong>Class:</strong> ${escapeHtml(info.className || test.className)} &nbsp;|&nbsp;
    <strong>Students:</strong> ${results.length}
  </p>
  ${results.length
            ? `<table>
          <thead><tr><th>S/N</th><th>Student ID</th><th>Name</th><th>Score</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`
            : '<p class="empty">No student has taken this test yet.</p>'
        }
  <script>window.onload = () => window.print()</script>
</body>
</html>`
}

function PlusIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10.5" />
            <path d="M12 7.5v9M7.5 12h9" />
        </svg>
    )
}

function MinusIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10.5" />
            <path d="M7.5 12h9" />
        </svg>
    )
}

function Schedule() {
    const navigate = useNavigate()

    const nextId = useRef(1)
    const makeRow = () => ({ id: nextId.current++, file: null, questionNumber: '' })

    // form
    const [subject, setSubject] = useState('')
    const [classId, setClassId] = useState('')
    const [duration, setDuration] = useState('')
    const [examFile, setExamFile] = useState(null)
    const [images, setImages] = useState(() => [makeRow()])
    const [formKey, setFormKey] = useState(0)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [loading, setLoading] = useState(false)

    // class dropdown
    const [classes, setClasses] = useState([])
    const [classesError, setClassesError] = useState(false)

    // scheduled tests list
    const [tests, setTests] = useState([])
    const [testsLoading, setTestsLoading] = useState(true)
    const [testsError, setTestsError] = useState(false)
    const [busy, setBusy] = useState(null) // { id, action: 'print' | 'close' | 'reactivate' }
    const [listMessage, setListMessage] = useState('')

    const handleUnauthorized = useCallback(() => {
        sessionStorage.removeItem('adminToken')
        navigate('/admin', { replace: true })
    }, [navigate])

    /* ---------- load classes ---------- */
    useEffect(() => {
        const controller = new AbortController()

        const loadClasses = async () => {
            try {
                // SENDS TO BACKEND: GET /admin/classes  (no body, token in header)
                const res = await fetch(`${API_BASE_URL}/admin/classes`, {
                    headers: authHeader(),
                    signal: controller.signal,
                })

                if (res.status === 401) return handleUnauthorized()
                if (!res.ok) throw new Error('Failed to load classes')

                // EXPECTS FROM BACKEND: [ { id, name }, ... ]
                const data = await res.json()
                setClasses(Array.isArray(data) ? data : data.classes || [])
            } catch (err) {
                if (err.name !== 'AbortError') setClassesError(true)
            }
        }

        loadClasses()
        return () => controller.abort()
    }, [handleUnauthorized])

    /* ---------- load scheduled tests ---------- */
    const loadTests = useCallback(
        async (signal) => {
            setTestsError(false)
            try {
                // SENDS TO BACKEND: GET /admin/tests  (no body, token in header)
                const res = await fetch(`${API_BASE_URL}/admin/tests`, { headers: authHeader(), signal })

                if (res.status === 401) return handleUnauthorized()
                if (!res.ok) throw new Error('Failed to load tests')

                // EXPECTS FROM BACKEND: [ { id, subject, className, status: 'active' | 'closed' }, ... ]
                const data = await res.json()
                setTests(Array.isArray(data) ? data : data.tests || [])
            } catch (err) {
                if (err.name !== 'AbortError') setTestsError(true)
            } finally {
                if (!signal?.aborted) setTestsLoading(false)
            }
        },
        [handleUnauthorized]
    )

    useEffect(() => {
        const controller = new AbortController()
        loadTests(controller.signal)
        return () => controller.abort()
    }, [loadTests])

    const retryTests = () => {
        setTestsLoading(true)
        loadTests()
    }

    /* ---------- image rows ---------- */
    const setRowFile = (id, file) => {
        setImages((prev) => prev.map((r) => (r.id === id ? { ...r, file } : r)))
    }

    const setRowNumber = (id, value) => {
        setImages((prev) => prev.map((r) => (r.id === id ? { ...r, questionNumber: value } : r)))
    }

    const addRowAfter = (id) => {
        setImages((prev) => {
            const index = prev.findIndex((r) => r.id === id)
            const rows = [...prev]
            rows.splice(index + 1, 0, makeRow())
            return rows
        })
    }

    const removeRow = (id) => {
        // always keep one row on screen
        setImages((prev) => (prev.length === 1 ? [makeRow()] : prev.filter((r) => r.id !== id)))
    }

    // "Add images" button: pick several images at once, one row each
    const handleBulkPick = (e) => {
        const files = Array.from(e.target.files || [])
        e.target.value = ''
        if (!files.length) return

        setImages((prev) => {
            const rows = [...prev]
            files.forEach((file) => {
                const blank = rows.findIndex((r) => !r.file)
                if (blank !== -1) rows[blank] = { ...rows[blank], file }
                else rows.push({ ...makeRow(), file })
            })
            return rows
        })
    }

    /* ---------- schedule test ---------- */
    const resetForm = () => {
        setSubject('')
        setClassId('')
        setDuration('')
        setExamFile(null)
        setImages([makeRow()])
        setFormKey((k) => k + 1)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        const minutes = Number(duration)
        if (!subject.trim()) return setError('Enter the subject')
        if (!classId) return setError('Select a class')
        if (!Number.isInteger(minutes) || minutes < 1) return setError('Enter the duration in whole minutes')
        if (!examFile) return setError('Attach the exam file')

        // rows the admin actually touched
        const filled = images.filter((r) => r.file || r.questionNumber.trim())
        for (const r of filled) {
            const q = Number(r.questionNumber)
            if (!r.file) return setError('Each question number needs an image')
            if (!Number.isInteger(q) || q < 1) return setError('Each image needs a valid question number')
        }

        // SENDS TO BACKEND: POST /admin/tests  (multipart/form-data)
        const body = new FormData()
        body.append('subject', subject.trim())
        body.append('classId', classId)
        body.append('duration', String(minutes))
        body.append('examFile', examFile)
        filled.forEach((r) => {
            body.append('images', r.file)
            body.append('imageQuestionNumbers', r.questionNumber.trim()) // same order as images
        })

        setLoading(true)
        try {
            const res = await fetch(`${API_BASE_URL}/admin/tests`, {
                method: 'POST',
                headers: authHeader(), // no Content-Type, the browser sets it
                body,
            })

            if (res.status === 401) return handleUnauthorized()

            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                setError(data.message || 'Could not schedule the test')
                return
            }

            // EXPECTS FROM BACKEND: { message }
            setSuccess(data.message || 'Test scheduled successfully')
            resetForm()
            loadTests() // refresh the list below
        } catch {
            setError('Cannot reach the server. Check the connection and try again.')
        } finally {
            setLoading(false)
        }
    }

    /* ---------- list actions ---------- */
    const handlePrint = async (test) => {
        setListMessage('')

        // open the window first, or the browser blocks it as a pop-up
        const win = window.open('', '_blank')
        if (!win) {
            setListMessage('Allow pop-ups for this page to print results')
            return
        }
        win.document.write('<p style="font-family:sans-serif">Loading results...</p>')

        setBusy({ id: test.id, action: 'print' })
        try {
            // SENDS TO BACKEND: GET /admin/tests/:id/results  (no body, token in header)
            const res = await fetch(`${API_BASE_URL}/admin/tests/${encodeURIComponent(test.id)}/results`, {
                headers: authHeader(),
            })

            if (res.status === 401) {
                win.close()
                return handleUnauthorized()
            }

            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                win.close()
                setListMessage(data.message || 'Could not load the results')
                return
            }

            // EXPECTS FROM BACKEND:
            // { test: { subject, className }, results: [ { studentId, name, score, total }, ... ] }
            win.document.open()
            win.document.write(buildResultsHtml(test, data))
            win.document.close()
        } catch {
            win.close()
            setListMessage('Cannot reach the server. Check the connection and try again.')
        } finally {
            setBusy(null)
        }
    }

    const handleClose = async (test) => {
        const ok = window.confirm(
            `Close "${test.subject}" for ${test.className}? Students will no longer be able to take it.`
        )
        if (!ok) return

        setListMessage('')
        setBusy({ id: test.id, action: 'close' })
        try {
            // SENDS TO BACKEND: PATCH /admin/tests/:id/close  (no body, token in header)
            const res = await fetch(`${API_BASE_URL}/admin/tests/${encodeURIComponent(test.id)}/close`, {
                method: 'PATCH',
                headers: authHeader(),
            })

            if (res.status === 401) return handleUnauthorized()

            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                setListMessage(data.message || 'Could not close the test')
                return
            }

            // EXPECTS FROM BACKEND: { message }
            setTests((prev) => prev.map((t) => (t.id === test.id ? { ...t, status: 'closed' } : t)))
        } catch {
            setListMessage('Cannot reach the server. Check the connection and try again.')
        } finally {
            setBusy(null)
        }
    }

    const handleReactivate = async (test) => {
        const ok = window.confirm(
            `Reactivate "${test.subject}" for ${test.className}? Students will be able to take it again.`
        )
        if (!ok) return

        setListMessage('')
        setBusy({ id: test.id, action: 'reactivate' })
        try {
            // SENDS TO BACKEND: PATCH /admin/tests/:id/reactivate  (no body, token in header)
            const res = await fetch(
                `${API_BASE_URL}/admin/tests/${encodeURIComponent(test.id)}/reactivate`,
                {
                    method: 'PATCH',
                    headers: authHeader(),
                }
            )

            if (res.status === 401) return handleUnauthorized()

            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                setListMessage(data.message || 'Could not reactivate the test')
                return
            }

            // EXPECTS FROM BACKEND: { message }
            setTests((prev) => prev.map((t) => (t.id === test.id ? { ...t, status: 'active' } : t)))
        } catch {
            setListMessage('Cannot reach the server. Check the connection and try again.')
        } finally {
            setBusy(null)
        }
    }

    /* ---------- render ---------- */
    const renderList = () => {
        if (testsLoading) return <p className="sched-list__note">Loading tests...</p>

        if (testsError) {
            return (
                <p className="sched-list__note sched-list__note--error">
                    Could not load scheduled tests.{' '}
                    <button type="button" className="sched-list__retry" onClick={retryTests}>
                        Retry
                    </button>
                </p>
            )
        }

        if (!tests.length) return <p className="sched-list__note">No tests scheduled yet.</p>

        return (
            <ul className="sched-tests">
                {tests.map((t) => {
                    const closed = t.status === 'closed'
                    const isBusy = busy?.id === t.id

                    return (
                        <li className={`sched-test${closed ? ' is-closed' : ''}`} key={t.id}>
                            <span className="sched-test__class">{t.className}</span>
                            <span className="sched-test__subject">{t.subject}</span>

                            <button
                                type="button"
                                className="sched-test__print"
                                disabled={isBusy}
                                onClick={() => handlePrint(t)}
                            >
                                {isBusy && busy.action === 'print' ? 'Loading...' : 'Print Results'}
                            </button>

                            {closed ? (
                                <button
                                    type="button"
                                    className="sched-test__reactivate"
                                    disabled={isBusy}
                                    onClick={() => handleReactivate(t)}
                                >
                                    {isBusy && busy.action === 'reactivate' ? 'Reactivating...' : 'Reactivate'}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="sched-test__close"
                                    disabled={isBusy}
                                    onClick={() => handleClose(t)}
                                >
                                    {isBusy && busy.action === 'close' ? 'Closing...' : 'Close Test'}
                                </button>
                            )}
                        </li>
                    )
                })}
            </ul>
        )
    }

    return (
        <div className="sched-page">
            <AdminHeader showBack backTo="/admin/dashboard" />

            <main className="sched-main">
                <h1 className="sched-title">Schedule Test</h1>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="sched-grid">
                        <div className="sched-field">
                            <label htmlFor="subject">Subject</label>
                            <input
                                id="subject"
                                type="text"
                                className="sched-input"
                                placeholder="Type here..."
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                            />
                        </div>

                        <div className="sched-field">
                            <label htmlFor="classId">Class</label>
                            <select
                                id="classId"
                                className={`sched-input sched-select${classId ? '' : ' is-placeholder'}`}
                                value={classId}
                                onChange={(e) => setClassId(e.target.value)}
                            >
                                <option value="">{classesError ? 'Could not load classes' : 'Select class'}</option>
                                {classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="sched-field">
                            <label htmlFor="duration">Duration (in minutes)</label>
                            <input
                                id="duration"
                                type="number"
                                inputMode="numeric"
                                min="1"
                                step="1"
                                className="sched-input"
                                placeholder="Type here..."
                                value={duration}
                                onChange={(e) => setDuration(e.target.value)}
                            />
                        </div>

                        <div className="sched-field">
                            <label htmlFor="examFile">Attach exam file here</label>
                            <label htmlFor="examFile" className="sched-input sched-filebox">
                                <span className={examFile ? '' : 'is-placeholder'}>
                                    {examFile ? examFile.name : 'Click to choose file...'}
                                </span>
                            </label>
                            <input
                                key={formKey}
                                id="examFile"
                                type="file"
                                accept={EXAM_FILE_ACCEPT}
                                hidden
                                onChange={(e) => setExamFile(e.target.files[0] || null)}
                            />
                            <a
                                className="sched-template"
                                href={`${import.meta.env.BASE_URL}templates/gloryland-exam-template.xlsx`}
                                download
                            >
                                Download excel template
                            </a>
                            <a
                                className="sched-template"
                                href={`${import.meta.env.BASE_URL}templates/sample_questions.docx`}
                                download
                            >
                                Download word template
                            </a>
                        </div>
                    </div>

                    <div className="sched-imagenote">
                        <p>
                            If this exam contains images kindly upload the images by clicking "Add images" and
                            their respective question numbers. If not kindly Click on the Schedule Test Button
                            to upload
                        </p>
                        <label className="sched-addbtn">
                            Add images
                            <input type="file" accept="image/*" multiple hidden onChange={handleBulkPick} />
                        </label>
                    </div>

                    {images.map((row) => (
                        <div className="sched-imgrow" key={row.id}>
                            <label className="sched-drop" title={row.file?.name}>
                                <span>{row.file ? row.file.name : 'Add image'}</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={(e) => setRowFile(row.id, e.target.files[0] || null)}
                                />
                            </label>

                            <div className="sched-qnwrap">
                                <div className="sched-qn">
                                    <label htmlFor={`qn-${row.id}`}>Question number</label>
                                    <input
                                        id={`qn-${row.id}`}
                                        type="number"
                                        inputMode="numeric"
                                        min="1"
                                        className="sched-input sched-input--lg"
                                        placeholder="Type here..."
                                        value={row.questionNumber}
                                        onChange={(e) => setRowNumber(row.id, e.target.value)}
                                    />
                                </div>

                                <div className="sched-rowbtns">
                                    <button type="button" aria-label="Add another image" onClick={() => addRowAfter(row.id)}>
                                        <PlusIcon />
                                    </button>
                                    <button type="button" aria-label="Remove this image" onClick={() => removeRow(row.id)}>
                                        <MinusIcon />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}

                    {error && <p className="sched-error" role="alert">{error}</p>}
                    {success && <p className="sched-success" role="status">{success}</p>}

                    <button type="submit" className="sched-submit" disabled={loading}>
                        {loading ? 'Scheduling...' : 'Schedule Test'}
                    </button>
                </form>
            </main>

            <section className="sched-list" aria-label="Scheduled tests">
                {renderList()}
                {listMessage && <p className="sched-error" role="alert">{listMessage}</p>}
            </section>
        </div>
    )
}

export default Schedule