import { useEffect, useMemo, useState } from 'react'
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
import {
  Users,
  AlertTriangle,
  Calendar,
  TrendingUp,
  Activity,
  ArrowRight,
} from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

const RISK_COLORS = {
  Low: '#22c55e',
  Medium: '#eab308',
  High: '#f97316',
  Critical: '#ef4444',
}

function riskBadge(riskLevel) {
  const map = {
    Low: 'bg-emerald-100 text-emerald-700',
    Medium: 'bg-amber-100 text-amber-700',
    High: 'bg-orange-100 text-orange-700',
    Critical: 'bg-red-100 text-red-700',
  }
  return map[riskLevel] || 'bg-slate-100 text-slate-700'
}

export default function DoctorOverview() {
  const [loading, setLoading] = useState(true)
  const [dashboard, setDashboard] = useState(null)
  const [patients, setPatients] = useState([])
  const [alerts, setAlerts] = useState([])
  const [weeklyAlertTrend, setWeeklyAlertTrend] = useState([])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        setLoading(true)
        const [dashRes, patRes, alertRes] = await Promise.all([
          doctorAPI.getDashboard(),
          doctorAPI.getDoctorPatients({ page: 1, limit: 50 }),
          doctorAPI.getAlerts({ status: 'active', limit: 50 }),
        ])
        if (!active) return
        setDashboard(dashRes.data)
        setPatients(patRes.data || [])
        setAlerts(alertRes.data || [])

        // Weekly alert trend (last 7 days)
        const days = Array.from({ length: 7 }).map((_, i) => {
          const d = new Date()
          d.setDate(d.getDate() - (6 - i))
          const key = d.toISOString().slice(0, 10)
          return { key, label: d.toLocaleDateString(undefined, { weekday: 'short' }), count: 0 }
        })
        const byKey = new Map(days.map((d) => [d.key, d]))
        ;(alertRes.data || []).forEach((a) => {
          const k = new Date(a.createdAt).toISOString().slice(0, 10)
          const row = byKey.get(k)
          if (row) row.count += 1
        })
        setWeeklyAlertTrend(days.map(({ label, count }) => ({ day: label, alerts: count })))
      } catch (err) {
        toast.error(err?.response?.data?.message || err.message || 'Failed to load dashboard')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const riskData = useMemo(() => {
    const stats = dashboard?.stats
    if (!stats) return []
    const low = stats.lowRisk || 0
    const medium = stats.mediumRisk || 0
    const high = stats.highRisk || 0
    // critical isn’t currently in the doctor dashboard response; infer from patients
    const critical = patients.filter((p) => p.riskLevel === 'Critical').length
    return [
      { name: 'Low', value: low, color: RISK_COLORS.Low },
      { name: 'Medium', value: medium, color: RISK_COLORS.Medium },
      { name: 'High', value: high, color: RISK_COLORS.High },
      { name: 'Critical', value: critical, color: RISK_COLORS.Critical },
    ].filter((x) => x.value > 0)
  }, [dashboard, patients])

  const topCritical = useMemo(() => {
    const weight = { Critical: 3, High: 2, Medium: 1, Low: 0 }
    return [...patients]
      .sort((a, b) => {
        const wa = weight[a.riskLevel] ?? 0
        const wb = weight[b.riskLevel] ?? 0
        if (wa !== wb) return wb - wa
        return (b.lastHealthScore || 0) - (a.lastHealthScore || 0)
      })
      .slice(0, 3)
  }, [patients])

  const insightFeed = useMemo(() => {
    const critical = alerts.filter((a) => a.severity === 'Critical').length
    const high = alerts.filter((a) => a.severity === 'High').length
    const totalPatients = dashboard?.stats?.totalPatients ?? patients.length
    const highRiskPatients = patients.filter((p) => ['High', 'Critical'].includes(p.riskLevel)).length
    const pct = totalPatients ? Math.round((highRiskPatients / totalPatients) * 100) : 0
    return [
      `High-risk patients: ${highRiskPatients}/${totalPatients} (${pct}%).`,
      `Open alerts: ${alerts.length} • Critical: ${critical} • High: ${high}.`,
      `Tip: Review “Critical Monitoring” first, then filter patients by risk.`,
    ]
  }, [alerts, dashboard, patients])

  if (loading && !dashboard) {
    return (
      <div className="space-y-6">
        <div className="h-7 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="grid md:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/70 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-white/70 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 animate-pulse" />
      </div>
    )
  }

  const stats = dashboard?.stats || {}
  const criticalAlerts = alerts.filter((a) => a.severity === 'Critical').length

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50">
          Risk Intelligence Center
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Your patients, risk signals, and alerts — in one place.
        </p>
      </div>

      {/* Premium stat cards */}
      <div className="grid md:grid-cols-4 gap-5">
        {[
          { label: 'Assigned Patients', value: stats.totalPatients ?? patients.length, icon: Users, color: '#0ea5e9' },
          { label: 'Pending Appointments', value: stats.pendingAppointments ?? 0, icon: Calendar, color: '#14b8a6' },
          { label: 'Open Alerts', value: alerts.length, icon: Activity, color: '#f97316' },
          { label: 'Critical Alerts', value: criticalAlerts, icon: AlertTriangle, color: '#ef4444' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  {label}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                  {value}
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
                <Icon className="w-5 h-5" style={{ color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Donut risk distribution */}
        <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Risk Distribution
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Live</span>
          </div>
          {riskData.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-14">
              No risk data yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={riskData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {riskData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {riskData.map((r) => (
              <div key={r.name} className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/40 rounded-xl px-3 py-2 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                  <span className="text-slate-700 dark:text-slate-100 font-medium">{r.name}</span>
                </div>
                <span className="font-semibold text-slate-900 dark:text-white">{r.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly alerts trend */}
        <div className="lg:col-span-2 bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Weekly Alert Trend
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              last 7 days
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={weeklyAlertTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="day" stroke="#6b7280" />
              <YAxis allowDecimals={false} stroke="#6b7280" />
              <Tooltip />
              <Line type="monotone" dataKey="alerts" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Critical Monitoring Panel */}
        <div className="lg:col-span-2 bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Critical Monitoring
            </h3>
            <button
              className="text-xs font-semibold text-primary-700 dark:text-primary-300 hover:underline"
              onClick={() => toast.info('Open Patients page for full list')}
            >
              View all patients
            </button>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {topCritical.map((p) => (
              <div key={p._id} className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                      {p.userId?.name || 'Patient'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {p.userId?.email || ''}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${riskBadge(p.riskLevel)}`}>
                    {p.riskLevel || '—'}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Health score</p>
                    <p className="text-xl font-bold text-slate-900 dark:text-white">
                      {p.lastHealthScore ?? '—'}
                    </p>
                  </div>
                  <button
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
                    onClick={() => toast.info('Immediate Action: open patient profile next')}
                  >
                    Immediate Action <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {topCritical.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-8">
                No patients assigned yet.
              </p>
            )}
          </div>
        </div>

        {/* Insight feed */}
        <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl shadow-card border border-slate-100 dark:border-slate-800 p-6">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            AI Insight Feed
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Auto-generated from risk + alerts (demo-friendly).
          </p>
          <div className="mt-5 space-y-3">
            {insightFeed.map((t, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                <p className="text-sm text-slate-700 dark:text-slate-100">{t}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">Tip:</span> Enable “Demo mode” next (we’ll add it in settings) to simulate incoming alerts during presentations.
          </div>
        </div>
      </div>
    </div>
  )
}
