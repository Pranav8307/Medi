import { useEffect, useMemo, useState } from 'react'
import { Calendar, Clock, Settings } from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function toMinutes(value) {
  const [h, m] = String(value || '').split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1
  return h * 60 + m
}

function format12Hour(totalMinutes) {
  const hours24 = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const h12 = hours24 % 12 === 0 ? 12 : hours24 % 12
  return `${String(h12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`
}

function generateSlotsWithBreak(startTime, endTime, breakStart, breakEnd, intervalMinutes = 30) {
  const start = toMinutes(startTime)
  const end = toMinutes(endTime)
  const pauseStart = toMinutes(breakStart)
  const pauseEnd = toMinutes(breakEnd)
  if (start < 0 || end < 0 || end <= start) return []
  if (!Number.isFinite(intervalMinutes) || intervalMinutes <= 0) return []

  const hasBreak = pauseStart >= 0 && pauseEnd >= 0 && pauseEnd > pauseStart
  const slots = []

  for (let value = start; value <= end; value += intervalMinutes) {
    if (hasBreak && value >= pauseStart && value < pauseEnd) continue
    slots.push(format12Hour(value))
  }

  return slots
}

export default function DoctorSchedule() {
  const [workingDays, setWorkingDays] = useState([])
  const [availableSlots, setAvailableSlots] = useState([])
  const [maxAppointments, setMaxAppointments] = useState(20)
  const [status, setStatus] = useState('auto')
  const [rangeStart, setRangeStart] = useState('09:00')
  const [rangeEnd, setRangeEnd] = useState('18:00')
  const [breakStart, setBreakStart] = useState('')
  const [breakEnd, setBreakEnd] = useState('')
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
        : generateSlotsWithBreak(rangeStart, rangeEnd, breakStart, breakEnd, 30),
    [availableSlots, rangeStart, rangeEnd, breakStart, breakEnd]
  )

  const toggleSlot = (slot) => {
    setAvailableSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    )
  }

  const applySlotRange = (intervalMinutes) => {
    const generated = generateSlotsWithBreak(
      rangeStart,
      rangeEnd,
      breakStart,
      breakEnd,
      intervalMinutes
    )
    if (!generated.length) {
      toast.error(`Please choose a valid start/end range for ${intervalMinutes}-minute slots`)
      return
    }
    setAvailableSlots(generated)
    toast.success(`Generated ${generated.length} slots with ${intervalMinutes}-minute gap`)
  }

  const save = async () => {
    try {
      setSaving(true)
      const payload = {
        workingDays,
        availableSlots,
        isAvailable: true,
        maxAppointmentsPerDay: maxAppointments,
      }
      const res = await doctorAPI.updateSchedule(payload)
      const data = res.data || {}
      setStatus(data.scheduleStatus || status)
      toast.success('Schedule saved')
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to update schedule')
    } finally {
      setSaving(false)
    }
  }

  const statusPill = useMemo(() => {
    if (status === 'approved') {
      return { label: 'Saved', className: 'bg-emerald-100 text-emerald-700' }
    }
    return { label: 'Editable', className: 'bg-slate-100 text-slate-700' }
  }, [status])

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-800 dark:text-white">Schedule</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Configure your working days, slots, and capacity. Changes save directly.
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
                onClick={() => toggleDay(day)}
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
              Patients can book only on selected days and enabled time slots.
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
              <Clock className="w-5 h-5" />
              Save schedule
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No admin approval required. Your schedule updates apply after saving.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={saving || loading}
                onClick={save}
                className="flex-1 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Saving...' : 'Save'}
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
          Configure shift hours and optional break, then generate slots.
        </p>
        <div className="grid sm:grid-cols-4 gap-3 mb-3">
          <input
            type="time"
            step="60"
            value={rangeStart}
            onChange={(e) => setRangeStart(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-sm text-slate-900 dark:text-white outline-none"
          />
          <input
            type="time"
            step="60"
            value={rangeEnd}
            onChange={(e) => setRangeEnd(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-sm text-slate-900 dark:text-white outline-none"
          />
          <button
            type="button"
            onClick={() => applySlotRange(30)}
            className="px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-colors"
          >
            Generate 30-min slots
          </button>
          <button
            type="button"
            onClick={() => applySlotRange(2)}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
          >
            Generate 2-min slots (Test)
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <input
            type="time"
            step="60"
            value={breakStart}
            onChange={(e) => setBreakStart(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-sm text-slate-900 dark:text-white outline-none"
            title="Break start (optional)"
          />
          <input
            type="time"
            step="60"
            value={breakEnd}
            onChange={(e) => setBreakEnd(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 text-sm text-slate-900 dark:text-white outline-none"
            title="Break end (optional)"
          />
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => {
              setRangeStart('09:00')
              setRangeEnd('18:00')
              setBreakStart('13:00')
              setBreakEnd('14:00')
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
          >
            Day + lunch break
          </button>
          <button
            type="button"
            onClick={() => {
              setRangeStart('18:00')
              setRangeEnd('23:30')
              setBreakStart('')
              setBreakEnd('')
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
          >
            Evening/Night
          </button>
          <button
            type="button"
            onClick={() => {
              setBreakStart('')
              setBreakEnd('')
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
          >
            Clear break
          </button>
        </div>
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
