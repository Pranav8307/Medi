import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Search,
  Moon,
  Sun,
  ChevronDown,
  AlertTriangle,
  Activity,
} from 'lucide-react'
import { adminAPI, doctorAPI } from '../services/api'
import { toast } from '../utils/toast'
import { useTheme } from '../hooks/useTheme'
import { useNotifications } from '../hooks/useNotifications'

function useDebounced(value, delayMs = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(t)
  }, [value, delayMs])
  return debounced
}

function riskPill(riskLevel) {
  const map = {
    Low: 'bg-emerald-100 text-emerald-700',
    Medium: 'bg-amber-100 text-amber-700',
    High: 'bg-orange-100 text-orange-700',
    Critical: 'bg-red-100 text-red-700',
  }
  return map[riskLevel] || 'bg-slate-100 text-slate-700'
}

export default function TopBar({ role }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()

  const [query, setQuery] = useState('')
  const debounced = useDebounced(query, 250)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)

  const [notifOpen, setNotifOpen] = useState(false)
  const [notifs, setNotifs] = useState([])
  const [criticalCount, setCriticalCount] = useState(0)
  const [notifLoading, setNotifLoading] = useState(false)

  const [profileOpen, setProfileOpen] = useState(false)
  const [userVersion, setUserVersion] = useState(0)
  const { unreadCount } = useNotifications()

  const containerRef = useRef(null)

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')
    } catch {
      return null
    }
  }, [location.pathname, userVersion])

  useEffect(() => {
    const refreshUser = () => setUserVersion((v) => v + 1)
    window.addEventListener('storage', refreshUser)
    window.addEventListener('user-updated', refreshUser)
    return () => {
      window.removeEventListener('storage', refreshUser)
      window.removeEventListener('user-updated', refreshUser)
    }
  }, [])

  useEffect(() => {
    const onDocClick = (e) => {
      if (!containerRef.current) return
      if (!containerRef.current.contains(e.target)) {
        setSearchOpen(false)
        setNotifOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  // Search (patients) — role-specific endpoint
  useEffect(() => {
    let active = true
    const run = async () => {
      const q = debounced.trim()
      if (!q) {
        setSearchResults([])
        return
      }
      try {
        setSearchLoading(true)
        const res =
          role === 'doctor'
            ? await doctorAPI.getDoctorPatients({ search: q, page: 1, limit: 6 })
            : await adminAPI.getAllPatients({ search: q, page: 1, limit: 6 })
        if (!active) return
        setSearchResults(res.data || [])
      } catch (err) {
        // silent; we don’t want to spam toasts while typing
        if (!active) return
        setSearchResults([])
      } finally {
        if (active) setSearchLoading(false)
      }
    }
    run()
    return () => {
      active = false
    }
  }, [debounced, role])

  // Notifications dropdown — show latest messages/notifications
  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        setNotifLoading(true)
        const api = role === 'doctor' ? doctorAPI : adminAPI
        const res = await api.getNotifications({ page: 1, limit: 8 })
        const list = res.data || []
        if (!active) return
        setNotifs(list)
        setCriticalCount(
          list.filter((item) => !item.readAt && (item.severity === 'warning' || item.severity === 'error')).length
        )
      } catch {
        if (!active) return
        setNotifs([])
        setCriticalCount(0)
      } finally {
        if (active) setNotifLoading(false)
      }
    }

    load()
    const onManualRefresh = () => load()
    window.addEventListener('notifications:refresh', onManualRefresh)
    const t = setInterval(load, 1000)

    return () => {
      active = false
      clearInterval(t)
      window.removeEventListener('notifications:refresh', onManualRefresh)
    }
  }, [role])

  const openMessagesPage = () => {
    setNotifOpen(false)
    navigate(role === 'doctor' ? '/doctor/messages' : '/admin/messages')
  }

  const openNotification = async (notification) => {
    try {
      if (!notification?.readAt) {
        const api = role === 'doctor' ? doctorAPI : adminAPI
        await api.markNotificationRead(notification._id)
        window.dispatchEvent(new Event('notifications:refresh'))
      }
    } catch {
      // Keep navigation responsive even if mark-read fails.
    } finally {
      openMessagesPage()
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('userRole')
    toast.success('Logged out')
    navigate('/')
  }

  return (
    <div ref={containerRef} className="sticky top-0 z-30">
      {/* Emergency banner */}
      {criticalCount > 0 && (
        <div className="bg-red-600 text-white text-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-semibold">
                Emergency mode:
              </span>
              <span>
                {criticalCount} critical alert{criticalCount > 1 ? 's' : ''} need attention.
              </span>
            </div>
            <button
              onClick={() =>
                navigate(role === 'doctor' ? '/doctor/patients' : '/admin/dashboard')
              }
              className="text-xs font-semibold bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-lg transition-colors"
            >
              View now
            </button>
          </div>
        </div>
      )}

      <header className="bg-white/80 dark:bg-slate-950/70 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-xl">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSearchOpen(true)
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search patients by name/email…"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/60 text-sm outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-800"
              />
            </div>

            {searchOpen && (query.trim() || searchLoading) && (
              <div className="absolute mt-2 w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Results</span>
                  {searchLoading && <span>Searching…</span>}
                </div>
                <div className="max-h-72 overflow-auto">
                  {searchResults.length === 0 && !searchLoading ? (
                    <div className="px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
                      No patients found.
                    </div>
                  ) : (
                    searchResults.map((p) => (
                      <button
                        key={p._id}
                        onClick={() => {
                          setSearchOpen(false)
                          setQuery('')
                          // patient profile page isn’t routed yet; send to patients list for now
                          navigate(role === 'doctor' ? '/doctor/patients' : '/admin/doctors')
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {p.userId?.name || 'Patient'}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {p.userId?.email || ''}
                          </p>
                        </div>
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${riskPill(p.riskLevel)}`}>
                          {p.riskLevel || '—'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2">
              <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              title="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors relative"
                title="Notifications"
              >
                <Bell className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                {(unreadCount > 0 || criticalCount > 0) && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-bold">
                    {Math.min(99, unreadCount || criticalCount)}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft overflow-hidden">
                  <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Messages & Alerts
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Live
                    </span>
                  </div>
                  <div className="max-h-80 overflow-auto">
                    {notifLoading ? (
                      <div className="px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
                        Loading...
                      </div>
                    ) : notifs.length === 0 ? (
                      <div className="px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
                        No messages right now.
                      </div>
                    ) : (
                      notifs.map((item) => (
                        <button
                          key={item._id}
                          onClick={() => openNotification(item)}
                          className={`w-full text-left px-4 py-3 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                            item.readAt ? '' : 'bg-primary-50/40 dark:bg-primary-900/10'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">
                              {item.title || item.category}
                            </p>
                            <span
                              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                item.severity === 'error'
                                  ? 'bg-red-100 text-red-700'
                                  : item.severity === 'warning'
                                    ? 'bg-amber-100 text-amber-700'
                                    : item.severity === 'success'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-sky-100 text-sky-700'
                              }`}
                            >
                              {item.severity || 'info'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {item.message}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/40 flex items-center justify-between">
                    <button
                      onClick={openMessagesPage}
                      className="text-xs font-semibold text-primary-700 dark:text-primary-300 hover:underline"
                    >
                      View all
                    </button>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Activity className="w-4 h-4" />
                      Auto-refresh
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center gap-2"
              >
                <div className="w-7 h-7 rounded-lg overflow-hidden bg-gradient-to-br from-primary-500 to-teal-600 text-white flex items-center justify-center text-xs font-bold">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name || 'User'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (user?.name || role || 'U').slice(0, 1).toUpperCase()
                  )}
                </div>
                <span className="hidden sm:inline text-sm font-semibold text-slate-700 dark:text-slate-100 max-w-[120px] truncate">
                  {user?.name || (role === 'doctor' ? 'Doctor' : 'Admin')}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-500" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {user?.name || (role === 'doctor' ? 'Doctor' : 'Admin')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {user?.email || (role === 'doctor' ? 'Doctor portal' : 'Admin panel')}
                    </p>
                  </div>
                  <div className="p-2">
                    <Link
                      to={role === 'doctor' ? '/doctor/profile' : '/admin/settings'}
                      className="block px-3 py-2 rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      onClick={() => setProfileOpen(false)}
                    >
                      Profile & settings
                    </Link>
                    <button
                      onClick={logout}
                      className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </div>
  )
}

