import { useEffect, useState } from 'react'
import { User, Search, RefreshCcw } from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

export default function DoctorPatients() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [riskLevel, setRiskLevel] = useState('')

  const loadPatients = async () => {
    try {
      setLoading(true)
      const res = await doctorAPI.getDoctorPatients({
        page: 1,
        limit: 200,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(riskLevel ? { riskLevel } : {}),
      })
      setItems(res.data || [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load patients')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadPatients()
    }, 250)

    return () => clearTimeout(timeout)
  }, [search, riskLevel])

  const getRiskBadgeClass = (level) => {
    if (level === 'Critical') return 'bg-red-100 text-red-700'
    if (level === 'High') return 'bg-orange-100 text-orange-700'
    if (level === 'Medium') return 'bg-amber-100 text-amber-700'
    return 'bg-emerald-100 text-emerald-700'
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-display font-bold text-2xl text-slate-800">Patients</h2>
        <button
          onClick={loadPatients}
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
            placeholder="Search patients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
          />
        </div>
        <select
          value={riskLevel}
          onChange={(e) => setRiskLevel(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
        >
          <option value="">All risk levels</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Patient</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Last Record</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Health Score</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Risk</th>
                <th className="text-left px-6 py-4 font-semibold text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">Loading patients...</td>
                </tr>
              )}

              {!loading && items.map((p) => (
                <tr key={p._id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <span className="font-medium text-slate-800">{p.userId?.name || 'Patient'}</span>
                        <p className="text-xs text-slate-500">{p.userId?.email || ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {p.lastRecordDate ? new Date(p.lastRecordDate).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{p.lastHealthScore ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRiskBadgeClass(p.riskLevel)}`}>
                      {p.riskLevel || 'Low'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button className="text-primary-600 font-medium hover:underline" onClick={() => toast.info('Patient timeline is available via API')}>
                      View History
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">No patients found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
