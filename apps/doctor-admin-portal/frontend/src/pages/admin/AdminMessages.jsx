import { useEffect, useMemo, useState } from 'react'
import { Send, Users } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { toast } from '../../utils/toast'

export default function AdminMessages() {
  const [loading, setLoading] = useState(true)
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState('')
  const [title, setTitle] = useState('Message from Admin')
  const [message, setMessage] = useState('')
  const [severity, setSeverity] = useState('info')
  const [sending, setSending] = useState(false)

  const selectedDoctor = useMemo(() => doctors.find((d) => d._id === doctorId), [doctors, doctorId])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        setLoading(true)
        const res = await adminAPI.getAllDoctors({ page: 1, limit: 200 })
        if (!active) return
        setDoctors(res.data || [])
      } catch (err) {
        toast.error(err?.response?.data?.message || err.message || 'Failed to load doctors')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const onSend = async (e) => {
    e.preventDefault()
    if (!doctorId) return toast.error('Select a doctor')
    if (!message.trim()) return toast.error('Message cannot be empty')
    try {
      setSending(true)
      await adminAPI.sendDoctorMessage({
        doctorId,
        title: title.trim() || 'Message from Admin',
        message: message.trim(),
        severity,
      })
      toast.success('Message sent')
      setMessage('')
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Messages
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Send a direct in-app message to any registered doctor.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/40 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            <p className="font-semibold text-slate-900 dark:text-white">Select Doctor</p>
          </div>

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800/40 animate-pulse" />
              ))}
            </div>
          ) : (
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white outline-none"
            >
              <option value="">-- Select doctor --</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.userId?.name || 'Doctor'} ({d.specialization}) • {d.verificationStatus}
                </option>
              ))}
            </select>
          )}

          {selectedDoctor && (
            <div className="mt-4 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
              <p className="font-semibold text-slate-900 dark:text-white">
                {selectedDoctor.userId?.name || 'Doctor'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">{selectedDoctor.userId?.email || ''}</p>
              <p className="mt-2 text-slate-700 dark:text-slate-200">
                <span className="text-slate-500 dark:text-slate-400">Status:</span>{' '}
                <span className="font-semibold">{selectedDoctor.verificationStatus}</span>
              </p>
            </div>
          )}
        </div>

        <form onSubmit={onSend} className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/40 p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white outline-none"
              placeholder="e.g. Action required"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Severity
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white outline-none"
            >
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white outline-none resize-none"
              placeholder="Write your message to the doctor..."
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send message'}
          </button>
        </form>
      </div>
    </div>
  )
}

