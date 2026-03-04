import { useEffect, useMemo, useState } from 'react'
import { Search, RefreshCcw } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { toast } from '../../utils/toast'

export default function AdminAppointments() {
  const [search, setSearch] = useState('')
  const [doctorFilter, setDoctorFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      setLoading(true)
      const [appointmentsRes, doctorsRes] = await Promise.all([
        adminAPI.getAppointments({ page: 1, limit: 300 }),
        adminAPI.getAllDoctors({ page: 1, limit: 300 }),
      ])
      setAppointments(appointmentsRes.data || [])
      setDoctors(doctorsRes.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const doctorNames = useMemo(() => {
    const map = {}
    doctors.forEach((doctor) => {
      map[doctor._id] = doctor.userId?.name || 'Doctor'
    })
    return map
  }, [doctors])

  const filteredAppointments = useMemo(() => {
    const term = search.trim().toLowerCase()
    return appointments.filter((a) => {
      const patientName = (a.patientName || '').toLowerCase()
      const doctorName = (doctorNames[a.doctorId?._id || a.doctorId] || '').toLowerCase()
      const matchesSearch = !term || patientName.includes(term) || doctorName.includes(term)
      const appointmentDoctorId = a.doctorId?._id || a.doctorId
      const matchesDoctor = doctorFilter === 'all' || appointmentDoctorId === doctorFilter
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter
      return matchesSearch && matchesDoctor && matchesStatus
    })
  }, [appointments, doctorFilter, doctorNames, search, statusFilter])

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

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-display font-bold text-2xl text-slate-800">Appointments Monitoring</h2>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          <RefreshCcw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="search"
            placeholder="Search appointments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 outline-none"
          />
        </div>
        <select
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-400 outline-none"
        >
          <option value="all">All Doctors</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>{d.userId?.name || 'Doctor'}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-400 outline-none"
        >
          <option value="all">All Status</option>
          <option value="scheduled">Scheduled</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="no-show">No-show</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Patient</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Doctor</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Date & Time</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Fees</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">Loading appointments...</td>
                </tr>
              )}

              {filteredAppointments.map((a) => (
                <tr key={a._id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-800">{a.patientName}</td>
                  <td className="px-6 py-4 text-slate-600">{doctorNames[a.doctorId?._id || a.doctorId] || 'N/A'}</td>
                  <td className="px-6 py-4 text-slate-600">
                    {a.appointmentDate ? new Date(a.appointmentDate).toLocaleDateString() : '—'} • {a.timeSlot || '—'}
                  </td>
                  <td className="px-6 py-4 text-slate-600">₹{a.consultationFee}</td>
                  <td className="px-6 py-4">{getStatusBadge(a.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && filteredAppointments.length === 0 && (
          <p className="p-8 text-center text-slate-500">No appointments found</p>
        )}
      </div>
    </div>
  )
}
