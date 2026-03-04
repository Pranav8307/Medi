import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Users,
  UserCheck,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Activity,
  BarChart3,
} from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { adminAPI } from '../../services/api'
import { toast } from '../../utils/toast'

const RISK_COLORS = {
  Low: '#22c55e',
  Medium: '#eab308',
  High: '#f97316',
  Critical: '#ef4444',
}

function StatCard({ icon: Icon, label, value, helper, color }) {
  return (
    <div className="glass rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
          {helper && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {helper}
            </p>
          )}
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
    </div>
  )
}

export default function AdminOverview() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [alertStats, setAlertStats] = useState(null)
  const [highRiskCount, setHighRiskCount] = useState(null)

  useEffect(() => {
    const role = localStorage.getItem('userRole')
    if (role !== 'admin') {
      toast.error('Admin access required')
      navigate('/')
    }
  }, [navigate])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        setLoading(true)
        const [statsRes, analyticsRes, alertStatsRes, highRiskRes] = await Promise.all([
          adminAPI.getDashboardStats(),
          adminAPI.getAnalytics(),
          adminAPI.getAlertStats(),
          adminAPI.getHighRiskCount(),
        ])
        if (!active) return
        setStats(statsRes.data)
        setAnalytics(analyticsRes.data)
        setAlertStats(alertStatsRes.data)
        setHighRiskCount(highRiskRes.data)
      } catch (err) {
        toast.error(err?.response?.data?.message || err.message || 'Failed to load admin overview')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const riskPieData = useMemo(() => {
    const dist = analytics?.patients?.riskDistribution
    if (!dist) return []
    return [
      { name: 'Low', value: dist.low || 0, color: RISK_COLORS.Low },
      { name: 'Medium', value: dist.medium || 0, color: RISK_COLORS.Medium },
      { name: 'High', value: dist.high || 0, color: RISK_COLORS.High },
      { name: 'Critical', value: dist.critical || 0, color: RISK_COLORS.Critical },
    ].filter((x) => x.value > 0)
  }, [analytics])

  const patientGrowth = useMemo(() => {
    return (analytics?.patientGrowth || []).map((row) => ({ month: row._id, count: row.count }))
  }, [analytics])

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="h-7 w-48 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="grid md:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/70 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-white/70 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 animate-pulse" />
      </div>
    )
  }

  const totalDoctors = analytics?.doctors?.total ?? stats?.totalDoctors ?? 0
  const verifiedDoctors = analytics?.doctors?.verified ?? stats?.verifiedDoctors ?? 0
  const pendingDoctors = analytics?.doctors?.pending ?? stats?.pendingDoctors ?? 0
  const totalPatients = analytics?.patients?.total ?? 0
  const activeAlerts = analytics?.alerts?.active ?? alertStats?.active ?? 0
  const criticalAlerts = analytics?.alerts?.critical ?? alertStats?.critical ?? 0
  const highRiskPatients = highRiskCount?.highRiskPatients ?? 0

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          System Health Overview
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Operational visibility across doctors, patients, risk, and alerts.
        </p>
      </div>

      <div className="grid md:grid-cols-4 gap-5">
        <StatCard
          icon={Users}
          label="Total Doctors"
          value={totalDoctors}
          helper={`${verifiedDoctors} verified • ${pendingDoctors} pending`}
          color="#8b5cf6"
        />
        <StatCard
          icon={Users}
          label="Total Patients"
          value={totalPatients}
          helper="Across all assigned/unassigned"
          color="#0ea5e9"
        />
        <StatCard
          icon={Activity}
          label="Active Alerts"
          value={activeAlerts}
          helper={`Critical: ${criticalAlerts}`}
          color="#f97316"
        />
        <StatCard
          icon={AlertTriangle}
          label="High-risk Patients"
          value={highRiskPatients}
          helper="High or Critical"
          color="#ef4444"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Risk Distribution
            </h3>
            <BarChart3 className="w-5 h-5 text-slate-500 dark:text-slate-300" />
          </div>
          {riskPieData.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-14">
              No risk data yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={riskPieData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={88} paddingAngle={3}>
                  {riskPieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="lg:col-span-2 bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Patient Growth (last 12 months)
            </h3>
            <TrendingUp className="w-5 h-5 text-slate-500 dark:text-slate-300" />
          </div>
          {patientGrowth.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-14">
              Not enough data yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={patientGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis allowDecimals={false} stroke="#6b7280" />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-4">
            Quick Actions
          </h3>
          <div className="space-y-3">
            <Link to="/admin/verification" className="block p-4 rounded-2xl bg-amber-50 hover:bg-amber-100 transition-colors border border-amber-100">
              <p className="font-semibold text-slate-900">Verify Pending Doctors</p>
              <p className="text-sm text-slate-600">{pendingDoctors} awaiting verification</p>
            </Link>
            <Link to="/admin/doctors" className="block p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-200">
              <p className="font-semibold text-slate-900">Manage Doctors</p>
              <p className="text-sm text-slate-600">Edit, verify, and monitor doctor performance</p>
            </Link>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
            Hackathon Demo Tip
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Next we’ll add “Demo Mode” to simulate incoming alerts and make live demos dramatic (without touching the backend).
          </p>
          <div className="mt-5 text-xs text-slate-500 dark:text-slate-400">
            Upcoming: emergency banner, predictive risk labels, and AI insight feed for the admin panel.
          </div>
        </div>
      </div>
    </div>
  )
}
