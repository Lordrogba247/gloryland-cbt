import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Exam.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const STATE_KEY = 'examState'
const WARN_SECONDS = 300
const DANGER_SECONDS = 60
const LETTERS = 'ABCDEFGH'

const readJson = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key))
    } catch {
        return null
    }
}

const formatTime = (totalSeconds) => {
    const s = Math.max(0, totalSeconds)
    const h = Math.floor(s / 3600)
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
    const ss = String(s % 60).padStart(2, '0')
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

const imageSrc = (src) => {
    if (!src) return null
    if (/^(https?:|data:)/.test(src)) return src
    return `${API_BASE_URL}${src.startsWith('/') ? '' : '/'}${src}`
}

// the value sent to the backend for an option: its original id (e.g. "C"), not the letter shown on screen
const optionValue = (o) => o.id ?? o.key

/* ---------- seeded shuffle: same student + same test = same order, every time ---------- */
function xmur3(str) {
    let h = 1779033703 ^ str.length
    for (let i = 0; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
        h = (h << 13) | (h >>> 19)
    }
    return () => {
        h = Math.imul(h ^ (h >>> 16), 2246822507)
        h = Math.imul(h ^ (h >>> 13), 3266489909)
        return (h ^= h >>> 16) >>> 0
    }
}

function mulberry32(a) {
    return () => {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const seededShuffle = (list, random) => {
    const copy = [...list]
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
            ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
}

// Questions are always shuffled. Options are shuffled too, unless the question has shuffleOptions: false
function arrangeQuestions(questions, seedText) {
    const random = mulberry32(xmur3(seedText)())
    return seededShuffle(questions, random).map((q) => ({
        ...q,
        options: q.shuffleOptions === false ? q.options : seededShuffle(q.options, random),
    }))
}

// Builds the exam from the stored session, resuming saved progress if this student already started
function initExam() {
    const session = readJson('studentSession')
    const test = session?.test
    if (!test || !Array.isArray(test.questions) || test.questions.length === 0) return null

    const attemptKey = `${test.id}:${session.student?.admissionNo ?? ''}`
    const questions = arrangeQuestions(test.questions, attemptKey)

    const saved = readJson(STATE_KEY)
    if (saved && saved.attemptKey === attemptKey) return { session, test, questions, state: saved }

    // prefer the server's remaining time, otherwise the full duration (minutes)
    const seconds =
        typeof test.remainingSeconds === 'number' ? test.remainingSeconds : Number(test.duration) * 60
    if (!Number.isFinite(seconds)) return null

    const state = {
        attemptKey,
        endsAt: Date.now() + Math.max(0, seconds) * 1000,
        answers: {},
        flagged: {},
        current: 0,
    }
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
    return { session, test, questions, state }
}

function FlagIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3.5 14V2.5M3.5 3h8l-1.8 2.7L11.5 8.5h-8" />
        </svg>
    )
}

function Exam() {
    const navigate = useNavigate()

    const [exam] = useState(initExam)
    const [answers, setAnswers] = useState(() => exam?.state.answers ?? {})
    const [flagged, setFlagged] = useState(() => exam?.state.flagged ?? {})
    const [current, setCurrent] = useState(() =>
        exam ? Math.min(Math.max(exam.state.current ?? 0, 0), exam.questions.length - 1) : 0
    )
    const endsAt = exam?.state.endsAt
    const [secondsLeft, setSecondsLeft] = useState(() =>
        endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : 0
    )

    const [confirming, setConfirming] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState('')
    const [submitted, setSubmitted] = useState(false)

    const answersRef = useRef(answers)
    const submittingRef = useRef(false)
    const autoSubmitRef = useRef(false)
    const [fullscreenViolations, setFullscreenViolations] = useState(0)
    const [warningAcknowledged, setWarningAcknowledged] = useState(false)

    useEffect(() => {
        answersRef.current = answers
    }, [answers])

    /* ---------- autosave ---------- */
    useEffect(() => {
        if (!exam || submitted) return
        localStorage.setItem(
            STATE_KEY,
            JSON.stringify({ attemptKey: exam.state.attemptKey, endsAt, answers, flagged, current })
        )
    }, [exam, endsAt, answers, flagged, current, submitted])

    /* ---------- timer ---------- */
    useEffect(() => {
        if (!exam || submitted) return
        const tick = () => setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)))
        tick()
        const id = setInterval(tick, 1000)
        return () => clearInterval(id)
    }, [exam, endsAt, submitted])

    /* ---------- submit ---------- */
    const submit = useCallback(async () => {
        if (!exam || submittingRef.current) return
        submittingRef.current = true
        setSubmitting(true)
        setSubmitError('')

        try {
            // SENDS TO BACKEND: POST /student/submit-exam  (JSON, no token)
            const res = await fetch(`${API_BASE_URL}/student/submit-exam`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    attemptId: exam.test.attemptId ?? null,
                    testId: exam.test.id,
                    admissionNo: exam.session.student?.admissionNo ?? null,
                    fullName: exam.session.student?.fullName ?? null,
                    answers: answersRef.current, // { [questionId]: optionId }, unanswered omitted
                }),
            })

            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                setSubmitError(data.message || 'Could not submit your test. Try again.')
                return
            }

            // EXPECTS FROM BACKEND: { message }
            localStorage.removeItem(STATE_KEY)
            localStorage.removeItem('studentSession')
            localStorage.removeItem('selectedTest')
            localStorage.removeItem('studentClass')
            setConfirming(false)
            setSubmitted(true)
        } catch {
            setSubmitError('Cannot reach the server. Your answers are saved on this computer. Call the supervisor.')
        } finally {
            submittingRef.current = false
            setSubmitting(false)
        }
    }, [exam])

    // time is up: submit automatically, once (the dialog offers a retry if it fails)
    useEffect(() => {
        if (!exam || submitted || secondsLeft > 0 || autoSubmitRef.current) return
        autoSubmitRef.current = true
        submit()
    }, [exam, submitted, secondsLeft, submit])

    /* ---------- warn before leaving mid-exam ---------- */
    useEffect(() => {
        if (!exam || submitted) return
        const handler = (e) => {
            e.preventDefault()
            e.returnValue = ''
        }
        window.addEventListener('beforeunload', handler)
        return () => window.removeEventListener('beforeunload', handler)
    }, [exam, submitted])

    /* ---------- request fullscreen on exam entry ---------- */
    useEffect(() => {
        if (!exam || submitted) return
        const elem = document.documentElement
        if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(() => {})
        }
    }, [exam, submitted])

    /* ---------- anti-cheat: track fullscreen/tab/blur violations ---------- */
    const recordViolation = useCallback(() => {
        if (!exam || submitted) return
        setFullscreenViolations((prev) => {
            const next = prev + 1
            if (next >= 2) {
                // Second violation: auto submit
                submit()
            }
            return next
        })
    }, [exam, submitted, submit])

    useEffect(() => {
        if (!exam || submitted) return

        const onFullscreenChange = () => {
            if (!document.fullscreenElement) recordViolation()
        }
        const onVisibilityChange = () => {
            if (document.hidden) recordViolation()
        }
        const onBlur = () => {
            recordViolation()
        }

        document.addEventListener('fullscreenchange', onFullscreenChange)
        document.addEventListener('visibilitychange', onVisibilityChange)
        window.addEventListener('blur', onBlur)

        return () => {
            document.removeEventListener('fullscreenchange', onFullscreenChange)
            document.removeEventListener('visibilitychange', onVisibilityChange)
            window.removeEventListener('blur', onBlur)
        }
    }, [exam, submitted, recordViolation])

    /* ---------- keyboard: arrows to move, A/B/C/D = the 1st/2nd/3rd/4th option shown ---------- */
    useEffect(() => {
        if (!exam || submitted || confirming) return
        const list = exam.questions

        const onKey = (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return
            if (e.key === 'ArrowRight') {
                setCurrent((c) => Math.min(c + 1, list.length - 1))
                return
            }
            if (e.key === 'ArrowLeft') {
                setCurrent((c) => Math.max(c - 1, 0))
                return
            }
            if (e.key.length !== 1) return

            const index = LETTERS.indexOf(e.key.toUpperCase())
            const opt = index >= 0 ? list[current].options[index] : null
            if (opt) setAnswers((prev) => ({ ...prev, [list[current].id]: optionValue(opt) }))
        }

        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [exam, submitted, confirming, current])

    /* ---------- screens without the exam ---------- */
    if (submitted) {
        return (
            <div className="exam-done">
                <div className="exam-done__card">
                    <h1>Test submitted</h1>
                    <p>Your answers have been sent. You can now leave this computer.</p>
                    <button type="button" className="exam-submit" onClick={() => navigate('/', { replace: true })}>
                        Finish
                    </button>
                </div>
            </div>
        )
    }

    if (!exam) {
        return (
            <div className="exam-done">
                <div className="exam-done__card">
                    <h1>Could not load your test</h1>
                    <p>Call the supervisor, then try again.</p>
                    <button type="button" className="exam-submit" onClick={() => navigate('/classes', { replace: true })}>
                        Back to classes
                    </button>
                </div>
            </div>
        )
    }

    /* ---------- exam ---------- */
    const { test, session, questions } = exam
    const total = questions.length
    const q = questions[current]
    const selected = answers[q.id]
    const src = imageSrc(q.image)
    const student = session.student

    const answeredCount = questions.filter((x) => answers[x.id]).length
    const flaggedCount = questions.filter((x) => flagged[x.id]).length
    const unanswered = total - answeredCount
    const timeUp = secondsLeft === 0

    const choose = (value) => setAnswers((prev) => ({ ...prev, [q.id]: value }))

    const clearAnswer = () =>
        setAnswers((prev) => {
            const next = { ...prev }
            delete next[q.id]
            return next
        })

    const toggleFlag = () =>
        setFlagged((prev) => {
            const next = { ...prev }
            if (next[q.id]) delete next[q.id]
            else next[q.id] = true
            return next
        })

    const timerClass =
        secondsLeft <= DANGER_SECONDS ? ' is-danger' : secondsLeft <= WARN_SECONDS ? ' is-warning' : ''

    const acknowledgeWarning = () => {
        setWarningAcknowledged(true)
        // Re-request fullscreen after acknowledging the warning
        const elem = document.documentElement
        if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(() => {})
        }
    }

    const showWarning = fullscreenViolations === 1 && !warningAcknowledged

    return (
        <div className="exam-page">
            <div className="exam-wrap">
                <header className="exam-header">
                    <div>
                        <p className="exam-brand__school">GLORYLAND SCHOOLS</p>
                        <p className="exam-brand__console">EXAM CONSOLE</p>
                    </div>

                    <div className={`exam-timer${timerClass}`} role="timer">
                        <span className="exam-timer__label">Time left</span>
                        <span className="exam-timer__value">{formatTime(secondsLeft)}</span>
                    </div>
                </header>

                <div className="exam-info">
                    <h1 className="exam-title">{test.subject}</h1>
                    <p className="exam-student">
                        {student?.fullName ?? student?.name}
                        {student?.admissionNo ? ` · ${student.admissionNo}` : ''}
                    </p>
                </div>

                <div className="exam-body">
                    <section className="exam-card exam-question">
                        <p className="exam-question__count">
                            Question {current + 1} of {total}
                        </p>
                        <p className="exam-question__text">{q.text}</p>

                        {src && <img className="exam-question__img" src={src} alt={`Diagram for question ${current + 1}`} />}

                        <div className="exam-options" role="radiogroup" aria-label="Answer options">
                            {q.options.map((o, i) => {
                                const value = optionValue(o)
                                const isSelected = selected === value

                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={isSelected}
                                        className={`exam-opt${isSelected ? ' is-selected' : ''}`}
                                        onClick={() => choose(value)}
                                    >
                                        <span className="exam-opt__key">{LETTERS[i]}</span>
                                        <span className="exam-opt__text">{o.text}</span>
                                    </button>
                                )
                            })}
                        </div>

                        <div className="exam-tools">
                            <button
                                type="button"
                                className={`exam-tool${flagged[q.id] ? ' is-on' : ''}`}
                                onClick={toggleFlag}
                            >
                                <FlagIcon />
                                {flagged[q.id] ? 'Flagged for review' : 'Flag for review'}
                            </button>
                            <button type="button" className="exam-tool" onClick={clearAnswer} disabled={!selected}>
                                Clear answer
                            </button>
                        </div>

                        <div className="exam-pager">
                            <button
                                type="button"
                                className="exam-pager__btn"
                                disabled={current === 0}
                                onClick={() => setCurrent((c) => c - 1)}
                            >
                                Previous
                            </button>
                            <button
                                type="button"
                                className="exam-pager__btn exam-pager__btn--next"
                                disabled={current === total - 1}
                                onClick={() => setCurrent((c) => c + 1)}
                            >
                                Next
                            </button>
                        </div>
                    </section>

                    <aside className="exam-card exam-panel">
                        <h2 className="exam-panel__title">Questions</h2>

                        <div className="exam-nav">
                            {questions.map((x, i) => {
                                const cls = [
                                    'exam-nav__btn',
                                    answers[x.id] ? 'is-answered' : '',
                                    flagged[x.id] ? 'is-flagged' : '',
                                    i === current ? 'is-current' : '',
                                ]
                                    .filter(Boolean)
                                    .join(' ')

                                return (
                                    <button
                                        key={x.id}
                                        type="button"
                                        className={cls}
                                        aria-label={`Question ${i + 1}${answers[x.id] ? ', answered' : ''}${flagged[x.id] ? ', flagged' : ''}`}
                                        onClick={() => setCurrent(i)}
                                    >
                                        {i + 1}
                                    </button>
                                )
                            })}
                        </div>

                        <ul className="exam-legend">
                            <li><span className="exam-legend__box is-answered" />Answered</li>
                            <li><span className="exam-legend__box" />Not answered</li>
                            <li><span className="exam-legend__box is-flagged" />Flagged</li>
                        </ul>

                        <p className="exam-count">
                            {answeredCount} of {total} answered
                        </p>

                        <button type="button" className="exam-submit" onClick={() => setConfirming(true)}>
                            Submit Test
                        </button>
                    </aside>
                </div>
            </div>

            {(confirming || timeUp) && (
                <div className="exam-overlay" role="dialog" aria-modal="true">
                    <div className="exam-dialog">
                        {timeUp ? (
                            <>
                                <h2>Time is up</h2>
                                <p>{submitting ? 'Submitting your answers...' : 'Your answers must be submitted now.'}</p>
                            </>
                        ) : (
                            <>
                                <h2>Submit test?</h2>
                                <p>
                                    You have answered {answeredCount} of {total} questions.
                                </p>
                                {unanswered > 0 && (
                                    <p className="exam-dialog__warn">
                                        {unanswered} {unanswered === 1 ? 'question is' : 'questions are'} unanswered.
                                    </p>
                                )}
                                {flaggedCount > 0 && (
                                    <p className="exam-dialog__warn">
                                        {flaggedCount} {flaggedCount === 1 ? 'question is' : 'questions are'} flagged for review.
                                    </p>
                                )}
                                <p>You cannot change your answers after submitting.</p>
                            </>
                        )}

                        {submitError && <p className="exam-error" role="alert">{submitError}</p>}

                        <div className="exam-dialog__btns">
                            {!timeUp && (
                                <button
                                    type="button"
                                    className="exam-dialog__cancel"
                                    disabled={submitting}
                                    onClick={() => {
                                        setConfirming(false)
                                        setSubmitError('')
                                    }}
                                >
                                    Go back
                                </button>
                            )}
                            <button type="button" className="exam-submit" disabled={submitting} onClick={submit}>
                                {submitting ? 'Submitting...' : timeUp ? 'Submit now' : 'Yes, submit'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showWarning && (
                <div className="exam-overlay" role="dialog" aria-modal="true">
                    <div className="exam-dialog exam-dialog--warn">
                        <h2>Fullscreen Warning</h2>
                        <p>
                            You have left the fullscreen exam screen. This is your <strong>first warning</strong>.
                        </p>
                        <p className="exam-dialog__warn">
                            Leaving the screen again will automatically submit your exam.
                        </p>
                        <div className="exam-dialog__btns">
                            <button
                                type="button"
                                className="exam-submit"
                                onClick={acknowledgeWarning}
                            >
                                I understand, continue exam
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Exam