import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, Search, MoreVertical, X, RefreshCcw, Trash2, Mail, BadgeCheck, Briefcase, IndianRupee } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { toast } from '../../utils/toast'

export default function AdminDoctors() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [deletingDoctorId, setDeletingDoctorId] = useState(null)

  const load = async () => {
    try {
      setLoading(true)
      const status = statusFilter === 'all' ? undefined : statusFilter
      const res = await adminAPI.getAllDoctors({ page: 1, limit: 100, status })
      setItems(res.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load doctors')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter])

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((d) => {
      const name = (d.userId?.name || '').toLowerCase()
      const spec = (d.specialization || '').toLowerCase()
      const email = (d.userId?.email || '').toLowerCase()
      return name.includes(q) || spec.includes(q) || email.includes(q)
    })
  }, [items, search])

  const handleDeleteDoctor = async (doctor) => {
    const name = doctor?.userId?.name || 'this doctor'
    const confirmed = window.confirm(
      `Remove ${name}? This permanently deletes the doctor profile, account, reviews, and appointments.`
    )

    if (!confirmed) return

    try {
      setDeletingDoctorId(doctor._id)
      console.log('Attempting to delete doctor with ID:', doctor._id)
      console.log('Making API call to:', `/admin/doctors/${doctor._id}`)
      
      await adminAPI.deleteDoctor(doctor._id)
      setItems((prev) => prev.filter((item) => item._id !== doctor._id))
      if (selectedDoctor?._id === doctor._id) {
        setSelectedDoctor(null)
      }
      toast.success(`${name} removed`)
    } catch (err) {
      console.error('Delete doctor error:', err)
      console.error('Error response:', err?.response)
      console.error('Error status:', err?.response?.status)
      console.error('Error data:', err?.response?.data)
      
      const errorMessage = err?.response?.data?.message || 
                          err?.message || 
                          `Failed to remove doctor. Status: ${err?.response?.status || 'Unknown'}`
      toast.error(errorMessage)
    } finally {
      setDeletingDoctorId(null)
    }
  }

  const handleMonitorDoctor = (doctor) => {
    const verificationStatus = String(doctor?.verificationStatus || '').toLowerCase()
    const isSuspended = doctor?.accountStatus === 'suspended'
    const monitoringStatus =
      isSuspended
        ? 'suspended'
        : verificationStatus === 'verified'
        ? 'active'
        : verificationStatus === 'pending'
          ? 'under_review'
          : verificationStatus === 'rejected'
            ? 'suspended'
            : 'active'

    navigate('/admin/monitoring', {
      state: {
        selectedDoctor: {
          id: doctor._id,
          name: doctor.userId?.name || 'Doctor',
          specialization: doctor.specialization || 'General Physician',
          status: monitoringStatus,
          rating: Number(doctor.rating || 0),
          totalAppointments: Number(doctor.totalAppointments || 0),
          complaintsCount: Number(doctor.complaintsCount || 0),
          warningStatus: doctor.lastWarningDate ? 'Issued' : 'None',
          lastWarningDate: doctor.lastWarningDate || null,
          email: doctor.userId?.email || '',
          consultationFee: Number(doctor.consultationFee || 0),
          experience: Number(doctor.experience || 0),
          verificationStatus: doctor.verificationStatus || 'pending',
          accountStatus: doctor.accountStatus || 'active',
        },
      },
    })
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Doctors Management</h2>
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
            placeholder="Search doctors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white focus:border-slate-400 focus:ring-2 focus:ring-slate-200 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white focus:border-slate-400 outline-none"
        >
          <option value="all">All Status</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-white/70 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map((d) => (
            <div
              key={d._id}
              className="bg-white/80 dark:bg-slate-900/40 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-800 hover:shadow-card-hover transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-primary-100 overflow-hidden flex items-center justify-center">
                    {d.userId?.avatar ? (
                      <img
                        src={d.userId.avatar}
                        alt={d.userId.name || 'Doctor'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Users className="w-7 h-7 text-primary-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{d.userId?.name || 'Doctor'}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{d.specialization}</p>
                    <span className={`mt-2 inline-block px-3 py-0.5 rounded-full text-xs font-medium ${
                      d.verificationStatus === 'verified' ? 'bg-emerald-100 text-emerald-700' :
                      d.verificationStatus === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {d.verificationStatus}
                    </span>
                  </div>
                </div>
                <button className="p-2 rounded-lg hover:bg-slate-100 text-slate-500">
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-1 text-sm">
                <p className="text-slate-700 dark:text-slate-200"><span className="text-slate-500 dark:text-slate-400">Email:</span> {d.userId?.email || '-'}</p>
                <p className="text-slate-700 dark:text-slate-200"><span className="text-slate-500 dark:text-slate-400">Fee:</span> Rs {d.consultationFee}</p>
                <p className="text-slate-700 dark:text-slate-200"><span className="text-slate-500 dark:text-slate-400">Experience:</span> {d.experience} yrs</p>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setSelectedDoctor(d)}
                  className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition-colors"
                >
                  View Profile
                </button>
                <button
                  onClick={() => handleMonitorDoctor(d)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-200 font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  Monitor
                </button>
                <button
                  onClick={() => handleDeleteDoctor(d)}
                  disabled={deletingDoctorId === d._id}
                  className="px-3 py-2 border border-red-200 text-red-600 font-medium rounded-lg hover:bg-red-50 disabled:opacity-60 transition-colors"
                  title="Remove doctor"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filteredDoctors.length === 0 && (
        <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl p-12 shadow-card border border-slate-100 dark:border-slate-800 text-center">
          <p className="text-slate-500 dark:text-slate-400">No doctors found</p>
        </div>
      )}

      {selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelectedDoctor(null)}>
          <div
            className="bg-white dark:bg-slate-950 rounded-2xl p-6 max-w-2xl w-full shadow-xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-5">
              <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">Doctor Profile</h3>
              <button onClick={() => setSelectedDoctor(null)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/40">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary-100 overflow-hidden flex items-center justify-center">
                  {selectedDoctor.userId?.avatar ? (
                    <img
                      src={selectedDoctor.userId.avatar}
                      alt={selectedDoctor.userId?.name || 'Doctor'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Users className="w-8 h-8 text-primary-600" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-lg text-slate-900 dark:text-slate-100 truncate">{selectedDoctor.userId?.name || 'Doctor'}</p>
                  <p className="text-sm text-primary-700 dark:text-primary-300 truncate">{selectedDoctor.specialization || 'General Physician'}</p>
                  <span className={`mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                    selectedDoctor.verificationStatus === 'verified'
                      ? 'bg-emerald-100 text-emerald-700'
                      : selectedDoctor.verificationStatus === 'pending'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-red-100 text-red-700'
                  }`}>
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {(selectedDoctor.verificationStatus || 'pending').charAt(0).toUpperCase() + (selectedDoctor.verificationStatus || 'pending').slice(1)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
                <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100 break-all inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400" />
                  {selectedDoctor.userId?.email || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">License Number</p>
                <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">{selectedDoctor.licenseNumber || '-'}</p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Experience</p>
                <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-slate-400" />
                  {Number(selectedDoctor.experience || 0)} years
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Consultation Fee</p>
                <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-slate-400" />
                  {Number(selectedDoctor.consultationFee || 0)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                onClick={() => {
                  handleMonitorDoctor(selectedDoctor)
                  setSelectedDoctor(null)
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                Monitor
              </button>
              <button
                onClick={() => handleDeleteDoctor(selectedDoctor)}
                disabled={deletingDoctorId === selectedDoctor._id}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-60 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                {deletingDoctorId === selectedDoctor._id ? 'Removing...' : 'Remove Doctor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
