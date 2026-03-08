import { useEffect, useMemo, useState } from 'react'
import { User, MoreVertical, CheckCircle, XCircle, Video, ExternalLink } from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

const TABS = [
  { label: 'Upcoming', statuses: ['scheduled', 'confirmed'] },
  { label: 'Completed', statuses: ['completed'] },
  { label: 'Cancelled', statuses: ['cancelled', 'no-show'] },
]
const VIDEO_JOIN_LEAD_MINUTES = 10
const VIDEO_JOIN_GRACE_MINUTES = 60

export default function DoctorAppointments() {
  const [activeTab, setActiveTab] = useState(0)
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoadingId, setActionLoadingId] = useState(null)

  const loadAppointments = async () => {
    try {
      setLoading(true)
      const res = await doctorAPI.getDoctorAppointments({ page: 1, limit: 200 })
      setAppointments(res.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAppointments()
  }, [])

  const filtered = useMemo(() => {
    const allowed = TABS[activeTab]?.statuses || []
    return appointments.filter((a) => allowed.includes(a.status))
  }, [activeTab, appointments])

  const getStatusBadge = (status) => {
    const styles = {
      scheduled: 'bg-amber-100 text-amber-700',
      confirmed: 'bg-blue-100 text-blue-700',
      completed: 'bg-emerald-100 text-emerald-700',
      cancelled: 'bg-red-100 text-red-700',
      'no-show': 'bg-slate-200 text-slate-700',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
        {status}
      </span>
    )
  }

  const handleComplete = async (appointmentId) => {
    try {
      setActionLoadingId(appointmentId)
      await doctorAPI.completeAppointment(appointmentId, { notes: 'Completed by doctor' })
      toast.success('Appointment marked as completed')
      await loadAppointments()
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to complete appointment')
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleCancel = async (appointmentId) => {
    try {
      setActionLoadingId(appointmentId)
      await doctorAPI.cancelAppointment(appointmentId)
      toast.success('Appointment cancelled')
      await loadAppointments()
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to cancel appointment')
    } finally {
      setActionLoadingId(null)
    }
  }

  const canStartVideo = (apt) => {
    if (apt.consultationType !== 'Video Call') return false
    if (!['scheduled', 'confirmed'].includes(apt.status)) return false
    const when = new Date(apt.appointmentDate).getTime()
    if (Number.isNaN(when)) return false
    const now = Date.now()
    return now >= when - VIDEO_JOIN_LEAD_MINUTES * 60 * 1000 && now <= when + VIDEO_JOIN_GRACE_MINUTES * 60 * 1000
  }

  const handleStartVideo = async (appointmentId) => {
    try {
      setActionLoadingId(appointmentId)
      const result = await doctorAPI.startVideoConsultation(appointmentId)
      const url = result?.data?.videoJoinUrl
      toast.success('Video consultation is now active')
      await loadAppointments()
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to start video consultation')
    } finally {
      setActionLoadingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <h2 className="font-display font-bold text-2xl text-slate-800">Appointments</h2>

      <div className="flex gap-2 border-b border-slate-200">
        {TABS.map((tab, i) => (
          <button
            key={tab.label}
            onClick={() => setActiveTab(i)}
            className={`px-6 py-3 font-medium rounded-t-xl transition-colors ${
              activeTab === i
                ? 'bg-primary-50 text-primary-700 border-b-2 border-primary-500'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {loading && (
          <div className="grid gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 rounded-2xl bg-white/70 border border-slate-100 animate-pulse"
              />
            ))}
          </div>
        )}

        {filtered.map((apt) => (
          <div
            key={apt._id}
            className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 hover:shadow-card-hover transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                <User className="w-7 h-7 text-primary-600" />
              </div>
              <div>
                <p className="font-semibold text-slate-800 text-lg">{apt.patientName}</p>
                <p className="text-slate-500">
                  {apt.appointmentDate ? new Date(apt.appointmentDate).toLocaleDateString() : '--'} | {apt.timeSlot || '--'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {apt.consultationType || 'Video Call'}
                  {apt.consultationType === 'Video Call' && apt.videoSessionStatus
                    ? ` | Session: ${apt.videoSessionStatus}`
                    : ''}
                </p>
                <p className="text-primary-600 font-medium mt-1">INR {apt.consultationFee}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {getStatusBadge(apt.status)}
              {apt.consultationType === 'Video Call' && (
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      apt.videoSessionStatus === 'active' && apt.videoJoinUrl
                        ? window.open(apt.videoJoinUrl, '_blank', 'noopener,noreferrer')
                        : handleStartVideo(apt._id)
                    }
                    disabled={actionLoadingId === apt._id || (!canStartVideo(apt) && apt.videoSessionStatus !== 'active')}
                    className="inline-flex items-center gap-1 p-2 rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-colors disabled:opacity-60"
                    title={apt.videoSessionStatus === 'active' ? 'Join Video' : 'Start Video'}
                  >
                    <Video className="w-4 h-4" />
                    <span className="text-xs font-medium">{apt.videoSessionStatus === 'active' ? 'Join' : 'Start'}</span>
                  </button>
                  {!!apt.videoCalendarUrl && (
                    <button
                      onClick={() => window.open(apt.videoCalendarUrl, '_blank', 'noopener,noreferrer')}
                      className="inline-flex items-center gap-1 p-2 rounded-lg bg-sky-100 text-sky-700 hover:bg-sky-200 transition-colors"
                      title="Open calendar details"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span className="text-xs font-medium">Calendar</span>
                    </button>
                  )}
                </div>
              )}
              {['scheduled', 'confirmed'].includes(apt.status) && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleComplete(apt._id)}
                    disabled={actionLoadingId === apt._id}
                    className="p-2 rounded-lg bg-emerald-100 text-emerald-600 hover:bg-emerald-200 transition-colors disabled:opacity-60"
                    title="Complete"
                  >
                    <CheckCircle className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleCancel(apt._id)}
                    disabled={actionLoadingId === apt._id}
                    className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors disabled:opacity-60"
                    title="Cancel"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              )}
              <button className="p-2 rounded-lg hover:bg-slate-100 text-slate-500">
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
        {!loading && filtered.length === 0 && (
          <div className="bg-white rounded-2xl p-12 shadow-card border border-slate-100 text-center">
            <p className="text-slate-500">No {TABS[activeTab].label.toLowerCase()} appointments</p>
          </div>
        )}
      </div>
    </div>
  )
}
