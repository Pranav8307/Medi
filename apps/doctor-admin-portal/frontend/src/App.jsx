import { Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import DoctorLogin from './pages/auth/DoctorLogin'
import DoctorRegister from './pages/auth/DoctorRegister'
import AdminLogin from './pages/auth/AdminLogin'
import DoctorLayout from './layouts/DoctorLayout'
import AdminLayout from './layouts/AdminLayout'
import DoctorOverview from './pages/doctor/DoctorOverview'
import DoctorAppointments from './pages/doctor/DoctorAppointments'
import DoctorSchedule from './pages/doctor/DoctorSchedule'
import DoctorPatients from './pages/doctor/DoctorPatients'
import DoctorEarnings from './pages/doctor/DoctorEarnings'
import DoctorReviews from './pages/doctor/DoctorReviews'
import DoctorProfile from './pages/doctor/DoctorProfile'
import DoctorSettings from './pages/doctor/DoctorSettings'
import DoctorMessages from './pages/doctor/DoctorMessages'
import AdminOverview from './pages/admin/AdminOverview'
import AdminDoctors from './pages/admin/AdminDoctors'
import AdminVerification from './pages/admin/AdminVerification'
import AdminAppointments from './pages/admin/AdminAppointments'
import AdminFeedback from './pages/admin/AdminFeedback'
import AdminDoctorMonitoring from './pages/admin/AdminDoctorMonitoring'
import AdminReports from './pages/admin/AdminReports'
import AdminSettings from './pages/admin/AdminSettings'
import AdminMessages from './pages/admin/AdminMessages'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/doctor/login" element={<DoctorLogin />} />
      <Route path="/doctor/register" element={<DoctorRegister />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      
      <Route path="/doctor" element={<DoctorLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DoctorOverview />} />
        <Route path="appointments" element={<DoctorAppointments />} />
        <Route path="schedule" element={<DoctorSchedule />} />
        <Route path="patients" element={<DoctorPatients />} />
        <Route path="earnings" element={<DoctorEarnings />} />
        <Route path="reviews" element={<DoctorReviews />} />
        <Route path="profile" element={<DoctorProfile />} />
        <Route path="messages" element={<DoctorMessages />} />
        <Route path="settings" element={<DoctorSettings />} />
      </Route>

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminOverview />} />
        <Route path="doctors" element={<AdminDoctors />} />
        <Route path="verification" element={<AdminVerification />} />
        <Route path="appointments" element={<AdminAppointments />} />
        <Route path="monitoring" element={<AdminDoctorMonitoring />} />
        <Route path="feedback" element={<AdminFeedback />} />
        <Route path="messages" element={<AdminMessages />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
