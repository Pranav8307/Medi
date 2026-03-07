import { useEffect, useMemo, useState } from 'react'
import { Inbox, Reply, Send, Users } from 'lucide-react'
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
  const [inboxLoading, setInboxLoading] = useState(true)
  const [inboxItems, setInboxItems] = useState([])
  const [activeTab, setActiveTab] = useState('inbox')
  const [replyingId, setReplyingId] = useState('')
  const [replyText, setReplyText] = useState('')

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

  const loadInbox = async (options = {}) => {
    const { showLoader = true } = options
    try {
      if (showLoader) setInboxLoading(true)
      const res = await adminAPI.getNotifications({ page: 1, limit: 100 })
      const messages = (res.data || []).filter((n) => n.category === 'MESSAGE' || n.category === 'SYSTEM' || n.category === 'VERIFICATION')
      setInboxItems(messages)
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load inbox')
    } finally {
      if (showLoader) setInboxLoading(false)
    }
  }

  useEffect(() => {
    loadInbox()
    const interval = setInterval(() => {
      loadInbox({ showLoader: false })
    }, 1000)

    return () => clearInterval(interval)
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
      loadInbox()
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const markRead = async (id) => {
    try {
      await adminAPI.markNotificationRead(id)
      setInboxItems((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)))
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to mark read')
    }
  }

  const sendReply = async (notificationId) => {
    if (!replyText.trim()) return toast.error('Reply cannot be empty')
    try {
      setReplyingId(notificationId)
      await adminAPI.replyNotification(notificationId, { message: replyText.trim(), severity: 'info' })
      toast.success('Reply sent')
      setReplyText('')
      setReplyingId('')
      loadInbox()
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to send reply')
    }
  }

  const markAllRead = async () => {
    try {
      await adminAPI.markAllNotificationsRead()
      setInboxItems((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() })))
      toast.success('All messages marked as read')
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to mark all as read')
    }
  }

  const clearAll = async () => {
    const confirmed = window.confirm('Clear all messages from inbox?')
    if (!confirmed) return

    try {
      await adminAPI.clearNotifications()
      setInboxItems([])
      toast.success('Inbox cleared')
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to clear inbox')
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Messages
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Two-way communication with doctors. Send messages and respond to doctor replies.
        </p>
      </div>

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'inbox', label: 'Inbox' },
          { id: 'compose', label: 'Compose' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-semibold rounded-t-xl border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'inbox' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/40 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-slate-900 dark:text-white">Incoming Messages</p>
            <div className="flex items-center gap-2">
              <button onClick={markAllRead} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">Read All</button>
              <button onClick={clearAll} className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700">Clear All</button>
              <button onClick={() => loadInbox()} className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">Refresh</button>
            </div>
          </div>

          {inboxLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/40 animate-pulse" />
              ))}
            </div>
          ) : inboxItems.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Inbox className="w-8 h-8 mx-auto mb-2" />
              No messages in inbox
            </div>
          ) : (
            <div className="space-y-3">
              {inboxItems.map((n) => (
                <div key={n._id} className={`rounded-xl border p-4 ${n.readAt ? 'border-slate-200 bg-white' : 'border-primary-200 bg-primary-50/50'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{n.title}</p>
                      <p className="mt-1 text-sm text-slate-700">{n.message}</p>
                      <p className="mt-2 text-xs text-slate-500">
                        From: {n.senderUserId?.name || 'System'} • {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!n.readAt && (
                      <button onClick={() => markRead(n._id)} className="px-3 py-1.5 text-xs rounded-lg bg-emerald-100 text-emerald-700">Mark read</button>
                    )}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      value={replyingId === n._id ? replyText : ''}
                      onChange={(e) => {
                        setReplyingId(n._id)
                        setReplyText(e.target.value)
                      }}
                      placeholder="Reply to this message..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm outline-none"
                    />
                    <button
                      onClick={() => sendReply(n._id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                    >
                      <Reply className="w-4 h-4" /> Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'compose' && (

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
      )}
    </div>
  )
}

