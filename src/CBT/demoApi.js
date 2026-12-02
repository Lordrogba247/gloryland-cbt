// DEMO MODE: fakes the backend. Delete this file (and its import in main.jsx) when the real API is ready.
const DEMO = true

const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
    })

let adminClasses = [
    { id: 'c1', name: 'JSS 1A' },
    { id: 'c2', name: 'SS 1A' },
    { id: 'c3', name: 'JSS 3A' },
    { id: 'c4', name: 'JSS 1G' },
    { id: 'c5', name: 'SS 1D' },
    { id: 'c6', name: 'SS 2F' },
    { id: 'c7', name: 'JSS 2B' },
]

// status: 'active' | 'closed'
let adminTests = [
    { id: 'tst_01', classId: 'c2', subject: 'Chemistry Exam', duration: 45, status: 'active' },
    { id: 'tst_02', classId: 'c1', subject: 'Mathematics', duration: 30, status: 'active' },
]

const demoResults = [
    { studentId: 'GLS/001', name: 'Ada Okafor', score: 34, total: 40 },
    { studentId: 'GLS/002', name: 'Tunde Bello', score: 28, total: 40 },
    { studentId: 'GLS/003', name: 'Zainab Yusuf', score: 37, total: 40 },
]

const classNameOf = (classId) => adminClasses.find((c) => c.id === classId)?.name || 'Unknown class'
const withClassName = (t) => ({ ...t, className: classNameOf(t.classId) })
const opts = (texts) => texts.map((text, i) => ({ id: 'ABCD'[i], text }))

const demoImage =
    'data:image/svg+xml,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="white" stroke="black"/><circle cx="60" cy="60" r="30" fill="none" stroke="black"/><rect x="130" y="30" width="80" height="60" fill="none" stroke="black"/><text x="40" y="110" font-size="12">Circle</text><text x="150" y="110" font-size="12">Rectangle</text></svg>'
    )

const demoQuestions = [
    { id: 'q1', text: 'What is the chemical symbol for sodium?', options: opts(['Na', 'So', 'S', 'Sn']) },
    { id: 'q2', text: 'Which gas do plants take in during photosynthesis?', options: opts(['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen']) },
    { id: 'q3', text: 'Which shape in the diagram has no corners?', image: demoImage, options: opts(['Circle', 'Rectangle', 'Both', 'Neither']) },
    { id: 'q4', text: 'Solve: 12 × 8 =', options: opts(['86', '96', '106', '88']) },
    { id: 'q5', text: 'The pH of a neutral solution at 25°C is:', options: opts(['0', '7', '14', '1']) },
    { id: 'q6', text: 'Which of these is a noble gas?', options: opts(['Helium', 'Oxygen', 'Chlorine', 'Sodium']) },
]
if (DEMO) {
    const realFetch = window.fetch.bind(window)

    window.fetch = async (input, init = {}) => {
        const url = typeof input === 'string' ? input : input.url
        const method = (init.method || 'GET').toUpperCase()
        const path = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0]

        const isApi = /\/(student|admin)\//.test(path)
        if (!isApi) return realFetch(input, init)

        await new Promise((r) => setTimeout(r, 400))

        // ---- Auth ----
        if (method === 'POST' && path.endsWith('/student/login')) {
            return json({ token: 'demo-student-token', student: { id: 'stu_01', name: 'Demo Student' } })
        }
        if (method === 'POST' && path.endsWith('/admin/login')) {
            const { adminId, password } = JSON.parse(init.body || '{}')
            if (adminId === 'ADM-001a' && password === 'secret123') {
                return json({ token: 'demo-admin-token', admin: { id: 'ADM-001a', name: 'Admin' } })
            }
            return json({ message: 'Invalid Admin ID or password' }, 401)
        }

        // ---- Admin: dashboard ----
        if (method === 'GET' && path.endsWith('/admin/dashboard/stats')) {
            return json({
                activeTests: adminTests.filter((t) => t.status === 'active').length,
                closedTests: adminTests.filter((t) => t.status === 'closed').length,
                classes: adminClasses.length,
            })
        }

        // ---- Admin: class management ----
        if (path.endsWith('/admin/classes') && method === 'GET') {
            return json(adminClasses)
        }
        if (path.endsWith('/admin/classes') && method === 'POST') {
            const c = { id: 'c' + Date.now(), name: JSON.parse(init.body).name }
            adminClasses.push(c)
            return json(c, 201)
        }
        const cm = path.match(/\/admin\/classes\/([^/]+)$/)
        if (cm && method === 'PUT') {
            const name = JSON.parse(init.body).name
            adminClasses = adminClasses.map((c) => (c.id === cm[1] ? { ...c, name } : c))
            return json(adminClasses.find((c) => c.id === cm[1]))
        }
        if (cm && method === 'DELETE') {
            adminClasses = adminClasses.filter((c) => c.id !== cm[1])
            return json({ ok: true })
        }

        // ---- Admin: tests ----
        if (path.endsWith('/admin/tests') && method === 'GET') {
            return json(adminTests.map(withClassName))
        }
        if (path.endsWith('/admin/tests') && method === 'POST') {
            const form = init.body // FormData
            adminTests.push({
                id: 'tst_' + Date.now(),
                classId: String(form.get('classId')),
                subject: String(form.get('subject')),
                duration: Number(form.get('duration')),
                status: 'active',
            })
            return json({ message: 'Test scheduled successfully' }, 201)
        }
        const tm = path.match(/\/admin\/tests\/([^/]+)\/(close|reactivate|results)$/)
        if (tm) {
            const test = adminTests.find((t) => t.id === decodeURIComponent(tm[1]))
            if (!test) return json({ message: 'Test not found' }, 404)

            if (tm[2] === 'results' && method === 'GET') {
                return json({
                    test: { subject: test.subject, className: classNameOf(test.classId) },
                    results: demoResults,
                })
            }
            if (tm[2] === 'close' && method === 'PATCH') {
                test.status = 'closed'
                return json({ message: 'Test closed' })
            }
            if (tm[2] === 'reactivate' && method === 'PATCH') {
                test.status = 'active'
                return json({ message: 'Test reactivated' })
            }
        }

        // ---- Student ----
        if (method === 'GET' && path.endsWith('/student/classes')) {
            return json(
                adminClasses.map((c) => ({
                    ...c,
                    hasActiveTest: adminTests.some((t) => t.classId === c.id && t.status === 'active'),
                }))
            )
        }
        const ct = path.match(/\/student\/classes\/([^/]+)\/tests$/)
        if (method === 'GET' && ct) {
            return json(
                adminTests
                    .filter((t) => t.classId === decodeURIComponent(ct[1]) && t.status === 'active')
                    .map(withClassName)
            )
        }
        if (method === 'POST' && path.endsWith('/student/verify-exam')) {
            const { fullName, admissionNo, testId } = JSON.parse(init.body)
            const t = adminTests.find((x) => x.id === testId)
            if (!t || t.status !== 'active') return json({ message: 'This test is not available' }, 404)
            return json({
                student: { fullName, admissionNo },
                test: {
                    id: t.id,
                    attemptId: 'att_' + Date.now(),
                    subject: t.subject,
                    className: classNameOf(t.classId),
                    duration: t.duration,
                    remainingSeconds: t.duration * 60,
                    questions: demoQuestions,
                },
            })
        }
        if (method === 'POST' && path.endsWith('/student/submit-exam')) {
            return json({ message: 'Test submitted successfully' })
        }
        const start = path.match(/\/student\/tests\/([^/]+)\/start$/)
        if (method === 'POST' && start) {
            const t = adminTests.find((x) => x.id === decodeURIComponent(start[1]))
            if (!t) return json({ message: 'Test not found' }, 404)
            return json({ test: { id: t.id, subject: t.subject, duration: t.duration } })
        }

        return realFetch(input, init) // anything else goes through as normal
    }
}