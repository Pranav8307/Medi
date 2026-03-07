import { useEffect, useMemo, useState } from 'react'
import { Inbox, CheckCircle2, Reply, Send } from 'lucide-react'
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
  const [activeTab, setActiveTab] = useState('inbox')
  const [title, setTitle] = useState('Message from Doctor')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [replyingId, setReplyingId] = useState('')
  const [replyText, setReplyText] = useState('')

  const unreadCount = useMemo(() => items.filter((n) => !n.readAt).length, [items])

  const load = async (options = {}) => {
    const { showLoader = true } = options
    try {
      if (showLoader) setLoading(true)
      const res = await doctorAPI.getNotifications({ page: 1, limit: 50 })
      setItems(res.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load messages')
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const interval = setInterval(() => {
      load({ showLoader: false })
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const markRead = async (id) => {
    try {
      await doctorAPI.markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)))
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to mark as read')
    }
  }

  const sendAdminMessage = async (e) => {
    e.preventDefault()
    if (!message.trim()) return toast.error('Message cannot be empty')
    try {
      setSending(true)
      await doctorAPI.sendAdminMessage({
        title: title.trim() || 'Message from Doctor',
        message: message.trim(),
        severity: 'info',
      })
      toast.success('Message sent to admin')
      setMessage('')
      load()
      setActiveTab('inbox')
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const sendReply = async (notificationId) => {
    if (!replyText.trim()) return toast.error('Reply cannot be empty')
    try {
      await doctorAPI.replyNotification(notificationId, { message: replyText.trim(), severity: 'info' })
      toast.success('Reply sent to admin')
      setReplyText('')
      setReplyingId('')
      load()
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to send reply')
    }
  }

  const markAllRead = async () => {
    try {
      await doctorAPI.markAllNotificationsRead()
      setItems((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() })))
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
      await doctorAPI.clearNotifications()
      setItems([])
      toast.success('Inbox cleared')
      window.dispatchEvent(new Event('notifications:refresh'))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to clear inbox')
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
          onClick={() => load()}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          Refresh
        </button>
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

      {activeTab === 'compose' && (
        <form onSubmit={sendAdminMessage} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/40 p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white outline-none resize-none"
              placeholder="Write your message to admin..."
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-60"
          >
            <Send className="w-4 h-4" /> {sending ? 'Sending...' : 'Send to Admin'}
          </button>
        </form>
      )}

      {activeTab === 'inbox' && (
        <div className="flex items-center justify-end gap-2">
          <button onClick={markAllRead} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">Read All</button>
          <button onClick={clearAll} className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700">Clear All</button>
        </div>
      )}

      {activeTab === 'inbox' && (
        loading ? (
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
                      From: {n.senderUserId?.name || 'Admin/System'} • {new Date(n.createdAt).toLocaleString()}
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
        )
      )}
    </div>
  )
}

