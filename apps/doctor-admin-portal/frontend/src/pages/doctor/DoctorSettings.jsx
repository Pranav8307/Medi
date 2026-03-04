import { Lock, Bell, ToggleLeft, User } from 'lucide-react'

export default function DoctorSettings() {
  return (
    <div className="space-y-8">
      <h2 className="font-display font-bold text-2xl text-slate-800">Settings</h2>

      <div className="max-w-2xl space-y-6">
        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Change Password
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
              <input
                type="password"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                placeholder="••••••••"
              />
            </div>
            <button className="px-6 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors">
              Update Password
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifications
          </h3>
          <div className="space-y-4">
            {['Appointment reminders', 'New patient bookings', 'Review notifications'].map((label) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-slate-700">{label}</span>
                <button className="w-12 h-6 rounded-full bg-primary-500 relative">
                  <span className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
            <ToggleLeft className="w-5 h-5" />
            Availability Toggle
          </h3>
          <div className="flex items-center justify-between">
            <span className="text-slate-700">Accept new appointments</span>
            <button className="w-12 h-6 rounded-full bg-primary-500 relative">
              <span className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
            <User className="w-5 h-5" />
            Account Status
          </h3>
          <div className="flex items-center gap-3">
            <span className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-700 font-medium">Active</span>
            <p className="text-slate-500 text-sm">Your account is verified and active</p>
          </div>
        </div>
      </div>
    </div>
  )
}
