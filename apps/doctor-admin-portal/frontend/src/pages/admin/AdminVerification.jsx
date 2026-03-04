import { useEffect, useState } from 'react'
import { FileText, CheckCircle, XCircle, RefreshCcw } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { toast } from '../../utils/toast'

export default function AdminVerification() {
  const [pendingDoctors, setPendingDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [rejectModal, setRejectModal] = useState({ open: false, doctor: null, reason: '' })

  const load = async () => {
    try {
      setLoading(true)
      const res = await adminAPI.getAllDoctors({ status: 'pending', page: 1, limit: 100 })
      setPendingDoctors(res.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load pending doctors')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleApprove = async (doctor) => {
    try {
      setActionLoading(doctor._id)
      await adminAPI.verifyDoctor(doctor._id)
      setPendingDoctors((prev) => prev.filter((d) => d._id !== doctor._id))
      toast.success(`${doctor.userId?.name || 'Doctor'} approved`)
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Approval failed')
    } finally {
      setActionLoading(null)
    }
  }

  const submitReject = async () => {
    const doctor = rejectModal.doctor
    if (!doctor?._id) return
    try {
      setActionLoading(doctor._id)
      await adminAPI.rejectDoctor(doctor._id, { reason: rejectModal.reason.trim() })
      setPendingDoctors((prev) => prev.filter((d) => d._id !== doctor._id))
      toast.success(`${doctor.userId?.name || 'Doctor'} rejected`)
      setRejectModal({ open: false, doctor: null, reason: '' })
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Rejection failed')
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Doctor Verification</h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">Review and approve newly registered doctors (live)</p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          <RefreshCcw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="space-y-6">
        {loading ? (
          <div className="grid gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-white/70 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 animate-pulse" />
            ))}
          </div>
        ) : pendingDoctors.length > 0 ? (
          pendingDoctors.map((d) => (
            <div
              key={d._id}
              className="bg-white/80 dark:bg-slate-900/40 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-800 hover:shadow-card-hover transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-primary-100 dark:bg-primary-950/30 flex items-center justify-center overflow-hidden">
                    {d.userId?.avatar ? (
                      <img
                        src={d.userId.avatar}
                        alt={d.userId.name || 'Doctor'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileText className="w-10 h-10 text-primary-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-lg text-slate-900 dark:text-white">{d.userId?.name || 'Doctor'}</p>
                    <p className="text-primary-700 dark:text-primary-300 font-medium">{d.specialization}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d.userId?.email || ''}</p>
                  </div>
                </div>
                <div className="flex-1 grid sm:grid-cols-2 gap-4 text-sm text-slate-700 dark:text-slate-200">
                  <p><span className="text-slate-500 dark:text-slate-400">Experience:</span> {d.experience} years</p>
                  <p><span className="text-slate-500 dark:text-slate-400">Fee:</span> ₹{d.consultationFee}</p>
                  <p><span className="text-slate-500 dark:text-slate-400">License:</span> {d.licenseNumber}</p>
                  <p><span className="text-slate-500 dark:text-slate-400">Status:</span> {d.verificationStatus}</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleApprove(d)}
                    disabled={actionLoading === d._id}
                    className="flex items-center gap-2 px-6 py-3 bg-emerald-100 text-emerald-700 font-semibold rounded-xl hover:bg-emerald-200 disabled:opacity-60 transition-colors"
                  >
                    <CheckCircle className="w-5 h-5" />
                    {actionLoading === d._id ? 'Approving...' : 'Approve'}
                  </button>
                  <button
                    onClick={() => setRejectModal({ open: true, doctor: d, reason: '' })}
                    disabled={actionLoading === d._id}
                    className="flex items-center gap-2 px-6 py-3 bg-red-100 text-red-700 font-semibold rounded-xl hover:bg-red-200 disabled:opacity-60 transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                    {actionLoading === d._id ? 'Working...' : 'Reject'}
                  </button>
                </div>
              </div>
              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                <h4 className="font-medium text-slate-700 dark:text-slate-200 mb-3">Documents</h4>
                <div className="flex flex-wrap gap-3">
                  {[
                    { label: 'Degree Certificate', value: d.documents?.degreeCertName },
                    { label: 'Medical License', value: d.documents?.medicalLicenseName },
                    { label: 'ID Proof', value: d.documents?.idProofName },
                    { label: 'Profile Photo', value: d.documents?.profilePhotoName },
                  ].map(({ label, value }) => (
                    <div
                      key={label}
                      className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/40 text-slate-600 dark:text-slate-200 text-sm flex items-center gap-2"
                    >
                      <FileText className="w-4 h-4" />
                      <span className="font-medium">{label}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {value || 'not uploaded'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl p-12 shadow-card border border-slate-100 dark:border-slate-800 text-center">
            <p className="text-slate-500 dark:text-slate-400">No doctors pending verification</p>
          </div>
        )}
      </div>

      {rejectModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setRejectModal({ open: false, doctor: null, reason: '' })}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
          >
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Reject doctor
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              This will notify the doctor in their Messages inbox.
            </p>

            <div className="mt-4">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Reason (optional)
              </label>
              <textarea
                value={rejectModal.reason}
                onChange={(e) => setRejectModal((p) => ({ ...p, reason: e.target.value }))}
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white outline-none resize-none"
                placeholder="e.g. License number mismatch"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                onClick={() => setRejectModal({ open: false, doctor: null, reason: '' })}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitReject}
                disabled={actionLoading === rejectModal.doctor?._id}
                className="px-5 py-2 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors"
              >
                {actionLoading === rejectModal.doctor?._id ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
