import { useState } from 'react'
import { BarChart3, Download, FileText } from 'lucide-react'

export default function AdminReports() {
  const [selectedReport, setSelectedReport] = useState(null)

  const reports = [
    { id: 'monthly', title: 'Monthly Appointments', desc: 'Appointment trends', icon: BarChart3 },
    { id: 'performance', title: 'Doctor Performance', desc: 'By specialty & revenue', icon: FileText },
    { id: 'revenue', title: 'Revenue Report', desc: 'Platform earnings', icon: BarChart3 },
  ]

  const handleDownload = (report) => {
    setSelectedReport(report.id)
    setTimeout(() => {
      alert(`Downloading ${report.title}... (Demo - no file)`)
      setSelectedReport(null)
    }, 500)
  }

  return (
    <div className="space-y-8">
      <h2 className="font-display font-bold text-2xl text-slate-800">Reports</h2>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map(({ id, title, desc, icon: Icon }) => (
          <div
            key={id}
            className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 hover:shadow-card-hover transition-all"
          >
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-4">
              <Icon className="w-6 h-6 text-slate-600" />
            </div>
            <h3 className="font-display font-bold text-lg text-slate-800">{title}</h3>
            <p className="text-sm text-slate-500 mt-1">{desc}</p>
            <button
              onClick={() => handleDownload({ id, title })}
              disabled={selectedReport === id}
              className="mt-4 flex items-center gap-2 text-slate-600 hover:text-slate-800 font-medium disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {selectedReport === id ? 'Downloading...' : 'Download'}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
        <h3 className="font-display font-bold text-lg text-slate-800 mb-4">Report Preview</h3>
        <div className="h-64 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center border border-slate-200">
          <p className="text-slate-500">Chart placeholder - Select a report above to download</p>
        </div>
      </div>
    </div>
  )
}
