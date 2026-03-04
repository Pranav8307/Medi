import { useEffect, useMemo, useState } from 'react'
import { Calendar, Clock, Settings, Send } from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function DoctorSchedule() {
  const [selectedDay, setSelectedDay] = useState('Monday')
  const [workingDays, setWorkingDays] = useState([])
  const [availableSlots, setAvailableSlots] = useState([])
  const [maxAppointments, setMaxAppointments] = useState(20)
  const [status, setStatus] = useState('auto')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        setLoading(true)
        const res = await doctorAPI.getDoctorSchedule()
        if (!active) return
        const data = res.data || {}
        setWorkingDays(data.workingDays || [])
        setAvailableSlots(data.availableSlots || [])
        setMaxAppointments(data.maxAppointmentsPerDay || 20)
        setStatus(data.scheduleStatus || 'auto')
        setNote(data.scheduleNotes || '')
      } catch (err) {
        toast.error(err?.response?.data?.message || err.message || 'Failed to load schedule')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const toggleDay = (day) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  const allSlots = useMemo(
    () =>
      availableSlots.length
        ? availableSlots
        : ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '02:00 PM', '04:00 PM'],
    [availableSlots]
  )

  const toggleSlot = (slot) => {
    setAvailableSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    )
  }

  const save = async (requestAdminApproval) => {
    try {
      setSaving(true)
      const payload = {
        workingDays,
        availableSlots,
        isAvailable: true,
        maxAppointmentsPerDay: maxAppointments,
        requestAdminApproval: !!requestAdminApproval,
        note: requestAdminApproval ? note : '',
      }
      const res = await doctorAPI.updateSchedule(payload)
      const data = res.data || {}
      setStatus(data.scheduleStatus || status)
      toast.success(requestAdminApproval ? 'Schedule sent to admin' : 'Schedule saved')
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to update schedule')
    } finally {
      setSaving(false)
    }
  }

  const statusPill = useMemo(() => {
    switch (status) {
      case 'approved':
        return { label: 'Approved', className: 'bg-emerald-100 text-emerald-700' }
      case 'pending_approval':
        return { label: 'Pending admin approval', className: 'bg-amber-100 text-amber-700' }
      case 'rejected':
        return { label: 'Rejected', className: 'bg-red-100 text-red-700' }
      default:
        return { label: 'Auto', className: 'bg-slate-100 text-slate-700' }
    }
  }, [status])

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-800 dark:text-white">Schedule</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Configure your working days, slots, and capacity. You can also submit changes for admin approval.
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusPill.className}`}>
          {statusPill.label}
        </span>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white/80 dark:bg-slate-900/40 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-800">
          <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Weekly overview
          </h3>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => {
                  setSelectedDay(day)
                  toggleDay(day)
                }}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  workingDays.includes(day)
                    ? 'bg-primary-50 text-primary-700 border border-primary-100'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-100'
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          <div className="mt-6 bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 text-xs text-slate-500 dark:text-slate-400">
            <p>
              Patients will only be able to book on selected days and within the active time slots below.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-800">
            <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Capacity
            </h3>
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Max appointments per day
              </label>
              <input
                type="number"
                value={maxAppointments}
                onChange={(e) => setMaxAppointments(Number(e.target.value) || 1)}
                min="1"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-slate-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
              />
            </div>
          </div>

          <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white mb-1 flex items-center gap-2">
              <Send className="w-5 h-5" />
              Submit to admin
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add an optional note when asking the admin team to review and approve your new schedule.
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-xs text-slate-900 dark:text-white outline-none resize-none"
              placeholder="e.g. Increasing evening slots for follow-up patients."
            />
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => save(false)}
                className="flex-1 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => save(true)}
                className="flex-1 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Sending…' : 'Save & send to admin'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white/80 dark:bg-slate-900/40 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-800">
        <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white mb-4">
          Edit time slots
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Slots apply to all selected working days. Toggle the slots you want to accept bookings for.
        </p>
        <div className="flex flex-wrap gap-2">
          {allSlots.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => toggleSlot(slot)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                availableSlots.includes(slot)
                  ? 'bg-primary-500 text-white hover:bg-primary-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
