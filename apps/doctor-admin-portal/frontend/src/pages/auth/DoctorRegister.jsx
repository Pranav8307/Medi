import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Stethoscope, Upload, ChevronRight, AlertCircle, Loader } from 'lucide-react'
import { authAPI } from '../../services/api'
import { toast } from '../../utils/toast'

const STEPS = ['Basic Info', 'Professional', 'Availability', 'Documents']

const specializations = ['Cardiology', 'Dermatology', 'General Physician', 'Orthopedics', 'Pediatrics', 'Psychiatry', 'Neurology', 'Other']
const consultationTypes = ['Online', 'Offline', 'Both']
const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read selected image'))
    reader.readAsDataURL(file)
  })

const initialForm = {
  fullName: '', email: '', phone: '', password: '',
  specialization: '', qualification: '', experience: '',
  licenseNumber: '', clinicName: '', consultationType: 'Both', fees: '',
  appointmentsPerDay: '', availableDays: [], timeSlots: '',
  degreeCert: null, medicalLicense: null, idProof: null, profilePhoto: null,
}

export default function DoctorRegister() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(initialForm)

  const toggleDay = (day) => {
    const days = form.availableDays.includes(day)
      ? form.availableDays.filter((d) => d !== day)
      : [...form.availableDays, day]
    setForm({ ...form, availableDays: days })
  }

  const handleFileChange = (e, field) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (field === 'profilePhoto') {
      if (!file.type.startsWith('image/')) {
        setError('Profile photo must be an image file')
        return
      }

      if (file.size > MAX_PROFILE_PHOTO_BYTES) {
        setError('Profile photo must be 2 MB or smaller')
        return
      }
    }

    setError('')
    setForm({ ...form, [field]: file })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (step < 4) {
      setStep(step + 1)
      return
    }

    // Final step - submit registration
    setError('')
    setLoading(true)

    try {
      const normalizedLicenseNumber = String(form.licenseNumber || '').trim()
      if (!normalizedLicenseNumber) {
        setError('Medical license number is required')
        setLoading(false)
        return
      }

      const profileAvatar = form.profilePhoto
        ? await fileToDataUrl(form.profilePhoto)
        : undefined

      const registrationData = {
        name: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
        profileAvatar,
        specialization: form.specialization,
        qualifications: form.qualification,
        experience: parseInt(form.experience) || 0,
        licenseNumber: normalizedLicenseNumber,
        consultationFee: parseFloat(form.fees) || 0,
        bio: form.clinicName,
        documents: {
          degreeCertName: form.degreeCert?.name || '',
          medicalLicenseName: form.medicalLicense?.name || '',
          idProofName: form.idProof?.name || '',
          profilePhotoName: form.profilePhoto?.name || '',
        },
        maxAppointmentsPerDay: parseInt(form.appointmentsPerDay) || 20,
        workingDays: form.availableDays,
        availableSlots: form.timeSlots
          ? form.timeSlots.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      }

      const response = await authAPI.doctorRegister(registrationData)
      if (response.success) {
        toast.success('Registration successful. Please sign in.')
        navigate('/doctor/login')
      } else {
        setError(response.message || 'Registration failed')
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-xl">MedBook</span>
        </div>

        <div className="mb-8">
          <div className="flex gap-2">
            {STEPS.map((s, i) => (
              <div
                key={s}
                className={`flex-1 h-2 rounded-full transition-colors ${
                  i + 1 <= step ? 'bg-primary-500' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-sm text-slate-600 font-medium">Step {step} of 4: {STEPS[step - 1]}</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-card p-8 border border-slate-100">
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-display font-bold text-xl">Basic Information</h2>
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="Dr. John Smith"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="doctor@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="font-display font-bold text-xl">Professional Details</h2>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Specialization</label>
                  <select
                    required
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                  >
                    <option value="">Select</option>
                    {specializations.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
                  <input
                    type="text"
                    required
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="MBBS, MD"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Experience (years)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Medical License Number</label>
                  <input
                    type="text"
                    required
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="e.g. MCI-DEL-2026-001234"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Clinic/Hospital Name</label>
                  <input
                    type="text"
                    required
                    value={form.clinicName}
                    onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="City Hospital"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Consultation Type</label>
                  <select
                    value={form.consultationType}
                    onChange={(e) => setForm({ ...form, consultationType: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                  >
                    {consultationTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Consultation Fees (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.fees}
                    onChange={(e) => setForm({ ...form, fees: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="1000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Appointments per Day</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.appointmentsPerDay}
                    onChange={(e) => setForm({ ...form, appointmentsPerDay: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Time Slots per Day</label>
                  <input
                    type="text"
                    value={form.timeSlots}
                    onChange={(e) => setForm({ ...form, timeSlots: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="e.g. 09:00, 09:30, 10:00"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Available Days</label>
                <div className="flex flex-wrap gap-2">
                  {daysOfWeek.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        form.availableDays.includes(day)
                          ? 'bg-primary-500 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-display font-bold text-xl">Availability Summary</h2>
              <p className="text-slate-600">Review your availability settings. You can edit these later in Schedule.</p>
              <div className="p-4 bg-slate-50 rounded-xl">
                <p><strong>Days:</strong> {form.availableDays.join(', ') || 'None selected'}</p>
                <p className="mt-2"><strong>Slots:</strong> {form.timeSlots || 'Not set'}</p>
                <p className="mt-2"><strong>Max/day:</strong> {form.appointmentsPerDay || '-'}</p>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <h2 className="font-display font-bold text-xl">Upload Documents</h2>
              <p className="text-slate-600">Upload required documents for verification</p>
              <div className="space-y-4">
                {[
                  { key: 'degreeCert', label: 'Degree Certificate', desc: 'Upload degree/certificate PDF', accept: 'image/*,.pdf' },
                  { key: 'medicalLicense', label: 'Medical License', desc: 'Upload license document', accept: 'image/*,.pdf' },
                  { key: 'idProof', label: 'ID Proof', desc: 'Aadhaar/Passport', accept: 'image/*,.pdf' },
                  {
                    key: 'profilePhoto',
                    label: 'Profile Photo',
                    desc: 'Select professional photo from your device (max 2 MB)',
                    accept: 'image/*',
                  },
                ].map(({ key, label, desc, accept }) => (
                  <div key={key} className="border-2 border-dashed border-slate-200 rounded-xl p-6 hover:border-primary-300 transition-colors">
                    <label className="flex flex-col items-center gap-2 cursor-pointer">
                      <Upload className="w-8 h-8 text-slate-400" />
                      <span className="font-medium text-slate-700">{label}</span>
                      <span className="text-sm text-slate-500">{desc}</span>
                      <input
                        type="file"
                        className="hidden"
                        accept={accept}
                        onChange={(e) => handleFileChange(e, key)}
                      />
                      {form[key] && (
                        <span className="text-sm text-primary-600">✓ {form[key].name}</span>
                      )}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-6 py-3 text-slate-600 hover:text-slate-800 font-medium"
              >
                Back
              </button>
            ) : (
              <Link to="/" className="px-6 py-3 text-slate-600 hover:text-slate-800 font-medium">
                Cancel
              </Link>
            )}
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors"
            >
              {step === 4 ? 'Complete Registration' : 'Continue'}
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-slate-600">
          Already have an account?{' '}
          <Link to="/doctor/login" className="text-primary-600 font-medium hover:underline">Login</Link>
        </p>
      </div>
    </div>
  )
}
