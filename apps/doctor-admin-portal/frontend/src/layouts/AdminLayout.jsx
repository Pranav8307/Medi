import { useEffect, useState } from 'react'
import { Outlet, NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Users, FileCheck, Calendar, MessageSquare, BarChart3, Settings, Menu, X, Activity, ChevronsLeft, ChevronsRight,
} from 'lucide-react'
import AppFooter from '../components/AppFooter'
import TopBar from '../components/TopBar'
import { motion } from 'framer-motion'
import { useNotifications } from '../hooks/useNotifications'
import { adminAPI } from '../services/api'

const navItems = [
  { to: 'dashboard', icon: LayoutDashboard, label: 'Overview' },
  { to: 'doctors', icon: Users, label: 'Doctors' },
  { to: 'verification', icon: FileCheck, label: 'Doctor Verification' },
  { to: 'monitoring', icon: Activity, label: 'Doctor Monitoring' },
  { to: 'appointments', icon: Calendar, label: 'Appointments' },
  { to: 'feedback', icon: MessageSquare, label: 'Feedback & Reviews' },
  { to: 'messages', icon: MessageSquare, label: 'Messages' },
  { to: 'reports', icon: BarChart3, label: 'Reports' },
  { to: 'settings', icon: Settings, label: 'Settings' },
]

export default function AdminLayout() {
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('adminSidebar') === 'collapsed')
  const [pendingVerificationCount, setPendingVerificationCount] = useState(0)
  
  // Get unread notifications count
  const { unreadCount } = useNotifications()

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      const next = !v
      localStorage.setItem('adminSidebar', next ? 'collapsed' : 'expanded')
      return next
    })
  }

  useEffect(() => {
    let active = true
    const loadPendingCount = async () => {
      try {
        const res = await adminAPI.getAllDoctors({ page: 1, limit: 1, status: 'pending' })
        if (!active) return
        setPendingVerificationCount(Number(res?.pagination?.total || 0))
      } catch {
        if (!active) return
        setPendingVerificationCount(0)
      }
    }

    loadPendingCount()
    const interval = setInterval(loadPendingCount, 10000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  const getNavBadgeCount = (to) => {
    if (to === 'messages') return unreadCount
    if (to === 'verification') return pendingVerificationCount
    return 0
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      <aside className={`${collapsed ? 'w-[76px]' : 'w-64'} bg-white/80 dark:bg-slate-950/60 backdrop-blur-md border-r border-slate-200 dark:border-slate-800 flex flex-col fixed h-full shadow-soft z-40 transition-all duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-slate-100">
          <NavLink to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
              <span className="text-white font-bold text-sm">A</span>
            </div>
            {!collapsed && <span className="font-display font-bold text-lg text-slate-800 dark:text-slate-100">MedBook Admin</span>}
          </NavLink>
          {!collapsed && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Admin Panel</p>}
          <button
            onClick={toggleCollapsed}
            className="mt-4 hidden lg:inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-xs font-semibold text-slate-700 dark:text-slate-200"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
        <nav className={`flex-1 ${collapsed ? 'p-3' : 'p-4'} space-y-1 overflow-y-auto overflow-x-hidden`}>
          {navItems.map(({ to, icon: Icon, label }) => {
            const badgeCount = getNavBadgeCount(to)
            return (
            <NavLink
              key={to}
              to={`/admin/${to}`}
              className={({ isActive }) => {
                const collapsedBase = 'flex items-center justify-center w-11 h-11 mx-auto rounded-xl transition-all duration-200 relative'
                const expandedBase = 'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 relative'
                const activeStyles = collapsed
                  ? 'bg-slate-100 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 font-semibold shadow-soft'
                  : 'bg-slate-100 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 font-semibold shadow-soft border-l-4 border-slate-700'
                const idleStyles = 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-800 dark:hover:text-slate-100'
                return `${collapsed ? collapsedBase : expandedBase} ${isActive ? activeStyles : idleStyles}`
              }}
              title={collapsed ? label : undefined}
            >
              <span className="relative inline-flex">
                <Icon className="w-5 h-5" />
                {badgeCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none border border-white dark:border-slate-900">
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </span>
              {!collapsed && label}
            </NavLink>
            )
          })}
        </nav>
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 relative">
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden absolute top-2 right-2 p-2 rounded-lg hover:bg-slate-200">
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/40">
            <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800/60 flex items-center justify-center overflow-hidden">
              <span className="text-slate-600 dark:text-slate-200 font-bold">A</span>
            </div>
            {!collapsed && (
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100 text-sm">Admin User</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Super Admin</p>
              </div>
            )}
          </div>
        </div>
      </aside>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <main className={`flex-1 ${collapsed ? 'lg:ml-[76px]' : 'lg:ml-64'} min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-[margin] duration-300`}>
        <div className="px-4 sm:px-8 pt-4">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/40">
            <Menu className="w-6 h-6" />
          </button>
        </div>
        <TopBar role="admin" />
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex-1 p-4 sm:p-8"
        >
          <Outlet />
        </motion.div>
        <AppFooter />
      </main>
    </div>
  )
}
