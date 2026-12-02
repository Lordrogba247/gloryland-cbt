import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Welcome from './CBT/Welcome/Welcome'
import StudentSignIn from './CBT/Student/1SignIn/SignIn'
import StudentClassSelect from './CBT/Student/2ClassSelect/Class'
import StudentTests from './CBT/Student/3TestSchedule/Test'
import Exam from './CBT/Student/4Exam/Exam'
import AdminSignIn from './CBT/Admin/1SignIn/SignIn'
import Dashboard from './CBT/Admin/2Dashboard/Dashboard'
import Schedule from './CBT/Admin/3Schedule/Schedule'
import ClassManagement from './CBT/Admin/4Management/Management'

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem('adminToken')
  return token ? children : <Navigate to="/admin" replace />
}

// Students have no token: the exam is only reachable after a successful verify-exam
function ExamRoute({ children }) {
  const session = localStorage.getItem('studentSession')
  return session ? children : <Navigate to="/classes" replace />
}

function App() {
  return (
    <HashRouter>
      <Routes>
        {/* Landing: choose student or admin */}
        <Route path="/" element={<Welcome />} />

        {/* Student: Class -> Tests -> Verify -> Exam */}
        <Route path="/classes" element={<StudentClassSelect />} />
        <Route path="/tests" element={<StudentTests />} />
        <Route path="/student" element={<StudentSignIn />} />
        <Route
          path="/exam"
          element={
            <ExamRoute>
              <Exam />
            </ExamRoute>
          }
        />

        {/* Admin */}
        <Route path="/admin" element={<AdminSignIn />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/management"
          element={
            <ProtectedRoute>
              <ClassManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/schedule"
          element={
            <ProtectedRoute>
              <Schedule />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}

export default App