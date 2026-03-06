import { useEffect, useState } from 'react'
import { User, Search, RefreshCcw, X, PlusCircle } from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

const riskOptions = ['Low', 'Medium', 'High', 'Critical']

const defaultPrescriptionForm = {
  condition: '',
  medicineName: '',
  dose: '',
  frequency: '',
  duration: '',
  instructions: '',
  notes: '',
  validDays: '30',
}

const defaultDiagnosticForm = {
  test: '',
  type: 'lab',
  result: '',
  status: 'pending',
  description: '',
  referenceRange: '',
  additionalNotes: '',
}

export default function DoctorPatients() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [riskLevel, setRiskLevel] = useState('')

  const [selectedPatient, setSelectedPatient] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [patientPrescriptions, setPatientPrescriptions] = useState([])
  const [patientDiagnostics, setPatientDiagnostics] = useState([])
  const [editingRisk, setEditingRisk] = useState('')
  const [savingRisk, setSavingRisk] = useState(false)
  const [savingPrescription, setSavingPrescription] = useState(false)
  const [savingDiagnostic, setSavingDiagnostic] = useState(false)
  const [prescriptionForm, setPrescriptionForm] = useState(defaultPrescriptionForm)
  const [diagnosticForm, setDiagnosticForm] = useState(defaultDiagnosticForm)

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

  const openPatientDetails = async (patient) => {
    try {
      setSelectedPatient(patient)
      setEditingRisk(patient?.riskLevel || 'Low')
      setDetailsLoading(true)

      const [prescriptionsRes, diagnosticsRes] = await Promise.all([
        doctorAPI.getPatientPrescriptions(patient._id),
        doctorAPI.getPatientDiagnostics(patient._id),
      ])

      setPatientPrescriptions(Array.isArray(prescriptionsRes.data) ? prescriptionsRes.data : [])
      setPatientDiagnostics(Array.isArray(diagnosticsRes.data) ? diagnosticsRes.data : [])
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load patient details')
      setPatientPrescriptions([])
      setPatientDiagnostics([])
    } finally {
      setDetailsLoading(false)
    }
  }

  const saveRisk = async () => {
    if (!selectedPatient?._id || !editingRisk) return
    try {
      setSavingRisk(true)
      await doctorAPI.updatePatientRisk(selectedPatient._id, editingRisk)
      toast.success('Risk level updated')
      await loadPatients()
      setSelectedPatient((prev) => (prev ? { ...prev, riskLevel: editingRisk } : prev))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to update risk')
    } finally {
      setSavingRisk(false)
    }
  }

  const submitPrescription = async () => {
    if (!selectedPatient?._id) return
    if (!prescriptionForm.medicineName || !prescriptionForm.dose || !prescriptionForm.frequency) {
      toast.error('Medicine name, dose and frequency are required')
      return
    }

    try {
      setSavingPrescription(true)
      const validDays = Number(prescriptionForm.validDays || 30)
      const validUntil = new Date()
      validUntil.setDate(validUntil.getDate() + (Number.isFinite(validDays) ? validDays : 30))

      await doctorAPI.createPatientPrescription(selectedPatient._id, {
        condition: prescriptionForm.condition,
        notes: prescriptionForm.notes,
        status: 'active',
        validUntil: validUntil.toISOString(),
        medicines: [
          {
            name: prescriptionForm.medicineName,
            dose: prescriptionForm.dose,
            frequency: prescriptionForm.frequency,
            duration: prescriptionForm.duration,
            instructions: prescriptionForm.instructions,
          },
        ],
      })

      const refreshed = await doctorAPI.getPatientPrescriptions(selectedPatient._id)
      setPatientPrescriptions(Array.isArray(refreshed.data) ? refreshed.data : [])
      setPrescriptionForm(defaultPrescriptionForm)
      toast.success('Prescription added')
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to create prescription')
    } finally {
      setSavingPrescription(false)
    }
  }

  const submitDiagnostic = async () => {
    if (!selectedPatient?._id) return
    if (!diagnosticForm.test || !diagnosticForm.result) {
      toast.error('Test and result are required')
      return
    }

    try {
      setSavingDiagnostic(true)
      await doctorAPI.createPatientDiagnostic(selectedPatient._id, diagnosticForm)
      const refreshed = await doctorAPI.getPatientDiagnostics(selectedPatient._id)
      setPatientDiagnostics(Array.isArray(refreshed.data) ? refreshed.data : [])
      setDiagnosticForm(defaultDiagnosticForm)
      toast.success('Diagnostic record added')
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to create diagnostic')
    } finally {
      setSavingDiagnostic(false)
    }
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
          {riskOptions.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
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
                    {p.lastRecordDate ? new Date(p.lastRecordDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{p.lastHealthScore ?? '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRiskBadgeClass(p.riskLevel)}`}>
                      {p.riskLevel || 'Low'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button className="text-primary-600 font-medium hover:underline" onClick={() => openPatientDetails(p)}>
                      Open Patient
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

      {selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelectedPatient(null)}>
          <div
            className="bg-white rounded-2xl p-6 max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="font-display font-bold text-xl text-slate-900">Patient Details</h3>
                <p className="text-slate-600 mt-1">{selectedPatient.userId?.name} • {selectedPatient.userId?.email}</p>
              </div>
              <button onClick={() => setSelectedPatient(null)} className="p-2 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="font-semibold text-slate-800 mb-3">Risk Level</h4>
                  <select
                    value={editingRisk}
                    onChange={(e) => setEditingRisk(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500"
                  >
                    {riskOptions.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <button
                    onClick={saveRisk}
                    disabled={savingRisk}
                    className="mt-3 w-full px-4 py-2 rounded-lg bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-60"
                  >
                    {savingRisk ? 'Saving...' : 'Save Risk'}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="font-semibold text-slate-800 mb-3">Add Prescription</h4>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={prescriptionForm.condition}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, condition: e.target.value }))}
                      placeholder="Condition / reason"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <input
                      type="text"
                      value={prescriptionForm.medicineName}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, medicineName: e.target.value }))}
                      placeholder="Medicine name"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <input
                      type="text"
                      value={prescriptionForm.dose}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, dose: e.target.value }))}
                      placeholder="Dose (e.g. 500mg)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <input
                      type="text"
                      value={prescriptionForm.frequency}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, frequency: e.target.value }))}
                      placeholder="Frequency (e.g. 2 times/day)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <input
                      type="text"
                      value={prescriptionForm.duration}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, duration: e.target.value }))}
                      placeholder="Duration (e.g. 5 days)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <input
                      type="text"
                      value={prescriptionForm.instructions}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, instructions: e.target.value }))}
                      placeholder="How to take"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      value={prescriptionForm.validDays}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, validDays: e.target.value }))}
                      placeholder="Valid for days"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <textarea
                      value={prescriptionForm.notes}
                      onChange={(e) => setPrescriptionForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Doctor notes"
                      rows={3}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none resize-none"
                    />
                    <button
                      onClick={submitPrescription}
                      disabled={savingPrescription}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <PlusCircle className="w-4 h-4" />
                      {savingPrescription ? 'Saving...' : 'Save Prescription'}
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="font-semibold text-slate-800 mb-3">Add Diagnostic</h4>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={diagnosticForm.test}
                      onChange={(e) => setDiagnosticForm((p) => ({ ...p, test: e.target.value }))}
                      placeholder="Test name"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <select
                      value={diagnosticForm.type}
                      onChange={(e) => setDiagnosticForm((p) => ({ ...p, type: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    >
                      <option value="vital">Vital</option>
                      <option value="lab">Lab</option>
                      <option value="imaging">Imaging</option>
                      <option value="genetic">Genetic</option>
                    </select>
                    <input
                      type="text"
                      value={diagnosticForm.result}
                      onChange={(e) => setDiagnosticForm((p) => ({ ...p, result: e.target.value }))}
                      placeholder="Result"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <select
                      value={diagnosticForm.status}
                      onChange={(e) => setDiagnosticForm((p) => ({ ...p, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="normal">Normal</option>
                      <option value="abnormal">Abnormal</option>
                      <option value="critical">Critical</option>
                    </select>
                    <input
                      type="text"
                      value={diagnosticForm.referenceRange}
                      onChange={(e) => setDiagnosticForm((p) => ({ ...p, referenceRange: e.target.value }))}
                      placeholder="Reference range"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none"
                    />
                    <textarea
                      value={diagnosticForm.description}
                      onChange={(e) => setDiagnosticForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Description"
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none resize-none"
                    />
                    <textarea
                      value={diagnosticForm.additionalNotes}
                      onChange={(e) => setDiagnosticForm((p) => ({ ...p, additionalNotes: e.target.value }))}
                      placeholder="Additional notes"
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none resize-none"
                    />
                    <button
                      onClick={submitDiagnostic}
                      disabled={savingDiagnostic}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60"
                    >
                      <PlusCircle className="w-4 h-4" />
                      {savingDiagnostic ? 'Saving...' : 'Save Diagnostic'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-6">
                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="font-semibold text-slate-800 mb-3">Prescriptions (shown in patient mobile app)</h4>
                  {detailsLoading ? (
                    <p className="text-slate-500">Loading...</p>
                  ) : patientPrescriptions.length === 0 ? (
                    <p className="text-slate-500">No prescriptions yet</p>
                  ) : (
                    <div className="space-y-3">
                      {patientPrescriptions.map((item) => (
                        <div key={item._id || item.id} className="rounded-lg border border-slate-200 p-3 bg-slate-50">
                          <p className="font-semibold text-slate-800">{item.condition || 'Prescription'}</p>
                          <p className="text-sm text-slate-600">Doctor: {item.doctor} ({item.doctorSpecialty || 'General'})</p>
                          {Array.isArray(item.medicines) && item.medicines.map((med, idx) => (
                            <p key={`${med.name}-${idx}`} className="text-sm text-slate-600">
                              - {med.name}: {med.dose}, {med.frequency}, {med.duration || 'duration N/A'}, {med.instructions || 'no instructions'}
                            </p>
                          ))}
                          {!!item.notes && <p className="text-sm text-slate-600 mt-1">Notes: {item.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="font-semibold text-slate-800 mb-3">Diagnostics (shown in patient mobile app)</h4>
                  {detailsLoading ? (
                    <p className="text-slate-500">Loading...</p>
                  ) : patientDiagnostics.length === 0 ? (
                    <p className="text-slate-500">No diagnostics yet</p>
                  ) : (
                    <div className="space-y-3">
                      {patientDiagnostics.map((item) => (
                        <div key={item._id || item.id} className="rounded-lg border border-slate-200 p-3 bg-slate-50">
                          <p className="font-semibold text-slate-800">{item.test}</p>
                          <p className="text-sm text-slate-600">Result: {item.result} • Status: {item.status}</p>
                          <p className="text-sm text-slate-600">Type: {item.type} • Doctor: {item.doctor}</p>
                          {!!item.description && <p className="text-sm text-slate-600 mt-1">{item.description}</p>}
                          {!!item.additionalNotes && <p className="text-sm text-slate-600 mt-1">Notes: {item.additionalNotes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
