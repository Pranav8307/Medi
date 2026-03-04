import { useEffect, useMemo, useState } from 'react'
import { Inbox, CheckCircle2 } from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

function severityBadge(severity) {
  const map = {
    success: 'bg-emerald-100 text-emerald-700',
    info: 'bg-sky-100 text-sky-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-red-100 text-red-700',
  }
  return map[severity] || 'bg-slate-100 text-slate-700'
}

export default function DoctorMessages() {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])

  const unreadCount = useMemo(() => items.filter((n) => !n.readAt).length, [items])

  const load = async () => {
    try {
      setLoading(true)
      const res = await doctorAPI.getNotifications({ page: 1, limit: 50 })
      setItems(res.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load messages')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const markRead = async (id) => {
    try {
      await doctorAPI.markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to mark as read')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Messages
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Admin updates and system notifications. Unread: <span className="font-semibold">{unreadCount}</span>
          </p>
        </div>
        <button
          onClick={load}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-white/70 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/40 p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/50 mx-auto flex items-center justify-center">
            <Inbox className="w-7 h-7 text-slate-500" />
          </div>
          <p className="mt-4 font-semibold text-slate-900 dark:text-white">No messages yet</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            When admin approves or rejects your verification, you’ll see it here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n._id}
              className={`rounded-2xl border p-5 transition-colors ${
                n.readAt
                  ? 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/35'
                  : 'border-primary-200 dark:border-primary-800 bg-primary-50/70 dark:bg-primary-950/20'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${severityBadge(n.severity)}`}>
                      {n.category}
                    </span>
                    {!n.readAt && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-600 text-white">
                        New
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {n.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                    {n.message}
                  </p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>

                {!n.readAt && (
                  <button
                    onClick={() => markRead(n._id)}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

