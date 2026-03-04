import { Settings, Bell, Shield } from 'lucide-react'

export default function AdminSettings() {
  return (
    <div className="space-y-8">
      <h2 className="font-display font-bold text-2xl text-slate-800">Admin Settings</h2>

      <div className="max-w-2xl space-y-6">
        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifications
          </h3>
          <div className="space-y-4">
            {['New doctor registration', 'Verification reminders', 'System alerts'].map((label) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-slate-700">{label}</span>
                <button className="w-12 h-6 rounded-full bg-slate-700 relative">
                  <span className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Security
          </h3>
          <p className="text-slate-600 mb-4">Manage admin account security settings</p>
          <button className="px-6 py-3 bg-slate-800 text-white font-semibold rounded-xl hover:bg-slate-900 transition-colors">
            Change Password
          </button>
        </div>
      </div>
    </div>
  )
}
