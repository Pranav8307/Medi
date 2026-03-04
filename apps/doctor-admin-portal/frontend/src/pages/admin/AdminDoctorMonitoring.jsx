import { useState } from 'react'
import {
  Search, AlertTriangle, MessageSquare, Ban, Trash2, Eye, Star, User,
  X, Send, Mail, Smartphone
} from 'lucide-react'
import {
  monitoringDoctors,
  doctorComplaints,
  doctorWarnings,
  doctorResponses,
  complaintCategories,
} from '../../data/monitoringData'

const STATUS_OPTIONS = ['all', 'active', 'warning', 'under_review', 'suspended']
const SPECIALIZATIONS = ['All', 'Cardiology', 'General Physician', 'Dermatology', 'Orthopedics', 'Pediatrics']
const RATING_OPTIONS = ['All', '4+', '3+', '2+']

function Modal({ open, onClose, children, title }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-xl flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-slate-200 flex-shrink-0">
          <h3 className="font-display font-bold text-xl text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}

function VideoPlayer({ url, thumbnail }) {
  return (
    <div className="rounded-xl overflow-hidden bg-slate-900 aspect-video">
      <video controls className="w-full h-full" poster={thumbnail}>
        <source src={url} type="video/mp4" />
        Your browser does not support video playback.
      </video>
    </div>
  )
}

export default function AdminDoctorMonitoring() {
  const [search, setSearch] = useState('')
  const [specialization, setSpecialization] = useState('All')
  const [ratingFilter, setRatingFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('all')
  const [complaintsMin, setComplaintsMin] = useState('')
  const [issuesModal, setIssuesModal] = useState(null)
  const [warningModal, setWarningModal] = useState(null)
  const [terminateModal, setTerminateModal] = useState(null)
  const [warningForm, setWarningForm] = useState({
    category: '', message: '', complaintRef: '', severity: 'medium', actionRequired: '', deadline: '',
  })
  const [warningSent, setWarningSent] = useState(false)
  const [doctors, setDoctors] = useState(monitoringDoctors)
  const [acceptedResponses, setAcceptedResponses] = useState([])
  const [activeTab, setActiveTab] = useState('doctors')

  const filteredDoctors = doctors.filter(d => {
    const matchSearch = !search || d.name.toLowerCase().includes(search.toLowerCase())
    const matchSpec = specialization === 'All' || d.specialization === specialization
    const matchRating = ratingFilter === 'All' ||
      (ratingFilter === '4+' && d.rating >= 4) ||
      (ratingFilter === '3+' && d.rating >= 3) ||
      (ratingFilter === '2+' && d.rating >= 2)
    const matchStatus = statusFilter === 'all' || d.status === statusFilter
    const matchComplaints = !complaintsMin || d.complaintsCount >= Number(complaintsMin)
    return matchSearch && matchSpec && matchRating && matchStatus && matchComplaints
  })

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-emerald-100 text-emerald-700',
      warning: 'bg-amber-100 text-amber-700',
      under_review: 'bg-orange-100 text-orange-700',
      suspended: 'bg-red-100 text-red-700',
      terminated: 'bg-slate-200 text-slate-700',
    }
    const labels = { active: 'Active', warning: 'Warning', under_review: 'Under Review', suspended: 'Suspended', terminated: 'Terminated' }
    return <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status] || styles.active}`}>{labels[status] || status}</span>
  }

  const handleSendWarning = () => {
    setWarningSent(true)
    if (warningModal) {
      setDoctors(prev => prev.map(d => d.id === warningModal.id ? { ...d, status: 'warning', lastWarningDate: new Date().toISOString().split('T')[0] } : d))
    }
    setTimeout(() => { setWarningModal(null); setWarningSent(false); setWarningForm({ category: '', message: '', complaintRef: '', severity: 'medium', actionRequired: '', deadline: '' }) }, 2000)
  }

  const handleTerminate = (type) => {
    if (terminateModal) {
      if (type === 'terminate') {
        setDoctors(prev => prev.map(d => d.id === terminateModal.id ? { ...d, status: 'terminated' } : d).filter(d => d.status !== 'terminated'))
      } else if (type === 'suspend') {
        setDoctors(prev => prev.map(d => d.id === terminateModal.id ? { ...d, status: 'suspended' } : d))
      }
      setTerminateModal(null)
    }
  }

  const handleAcceptExplanation = (doctorId, responseId) => {
    setAcceptedResponses(prev => [...prev, responseId])
    setDoctors(prev => prev.map(d => d.id === doctorId ? { ...d, status: 'active', complaintsCount: Math.max(0, d.complaintsCount - 1) } : d))
  }

  return (
    <div className="space-y-8">
      <h2 className="font-display font-bold text-2xl text-slate-800">Doctor Monitoring & Compliance</h2>
      <p className="text-slate-600">Track doctor performance, issues, complaints, and compliance actions</p>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {['doctors', 'complaints', 'warnings', 'responses'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 font-medium rounded-t-xl capitalize transition-colors ${
              activeTab === tab ? 'bg-primary-50 text-primary-700 border-b-2 border-primary-500' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Filters - show only for doctors tab */}
      {activeTab === 'doctors' && (
      <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
        <h3 className="font-semibold text-slate-800 mb-4">Filters</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="relative lg:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Doctor Name"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none text-sm"
            />
          </div>
          <select value={specialization} onChange={e => setSpecialization(e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none text-sm">
            {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={ratingFilter} onChange={e => setRatingFilter(e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none text-sm">
            {RATING_OPTIONS.map(r => <option key={r} value={r}>Rating {r}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none text-sm">
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s === 'all' ? 'All Status' : s.replace('_', ' ')}</option>)}
          </select>
          <input
            type="number"
            placeholder="Min Complaints"
            value={complaintsMin}
            onChange={e => setComplaintsMin(e.target.value)}
            min="0"
            className="px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none text-sm"
          />
        </div>
      </div>
      )}

      {/* Doctor Cards */}
      {activeTab === 'doctors' && (
      <div className="space-y-4">
        {filteredDoctors.map(d => (
          <div key={d.id} className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 hover:shadow-card-hover transition-all">
            <div className="flex flex-col lg:flex-row lg:items-center gap-6">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center">
                  <User className="w-7 h-7 text-primary-600" />
                </div>
                <div>
                  <p className="font-semibold text-lg text-slate-800">{d.name}</p>
                  <p className="text-primary-600 font-medium">{d.specialization}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span className="text-sm">{d.rating}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="text-slate-500">Appointments:</span> {d.totalAppointments}</div>
                  <div><span className="text-slate-500">Complaints:</span> <span className={d.complaintsCount > 5 ? 'text-red-600 font-medium' : ''}>{d.complaintsCount}</span></div>
                  <div><span className="text-slate-500">Warning:</span> {d.warningStatus}</div>
                  <div><span className="text-slate-500">Last Warning:</span> {d.lastWarningDate || '-'}</div>
                </div>
                {getStatusBadge(d.status)}
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setIssuesModal(d)} className="flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 rounded-xl hover:bg-primary-200 transition-colors text-sm font-medium">
                  <Eye className="w-4 h-4" /> View Issues
                </button>
                <button onClick={() => setWarningModal(d)} className="flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-700 rounded-xl hover:bg-amber-200 transition-colors text-sm font-medium">
                  <AlertTriangle className="w-4 h-4" /> Send Warning
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors text-sm font-medium">
                  <MessageSquare className="w-4 h-4" /> Message Doctor
                </button>
                <button onClick={() => setTerminateModal(d)} className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition-colors text-sm font-medium">
                  <Ban className="w-4 h-4" /> Suspend
                </button>
                <button onClick={() => setTerminateModal(d)} className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors text-sm font-medium">
                  <Trash2 className="w-4 h-4" /> Terminate
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {activeTab === 'doctors' && filteredDoctors.length === 0 && (
        <div className="bg-white rounded-2xl p-12 text-center shadow-card border border-slate-100">
          <p className="text-slate-500">No doctors match the filters</p>
        </div>
      )}

      {/* Complaints Tab */}
      {activeTab === 'complaints' && (
        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4">All Complaints</h3>
          <div className="space-y-4">
            {Object.entries(doctorComplaints).flatMap(([doctorId, complaints]) =>
              complaints.map(c => {
                const doctor = doctors.find(d => d.id === doctorId)
                return (
                  <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex justify-between items-start">
                    <div>
                      <p className="font-medium text-slate-800">{doctor?.name}</p>
                      <p className="text-sm text-slate-600">{c.description}</p>
                      <p className="text-xs text-slate-500 mt-1">{c.date} • {c.appointmentId} • {c.category}</p>
                    </div>
                    <button onClick={() => setIssuesModal(doctor)} className="text-primary-600 font-medium text-sm">View Full</button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Warnings Tab */}
      {activeTab === 'warnings' && (
        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <h3 className="font-display font-bold text-lg text-slate-800 mb-4">Warnings History</h3>
          <div className="space-y-4">
            {doctors.filter(d => d.lastWarningDate).map(d => (
              <div key={d.id} className="p-4 rounded-xl border border-amber-200 bg-amber-50 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-800">{d.name}</p>
                  <p className="text-sm text-slate-600">Last warning: {d.lastWarningDate}</p>
                  <p className="text-xs text-slate-500">{d.warningStatus}</p>
                </div>
                <button onClick={() => setWarningModal(d)} className="px-4 py-2 bg-amber-100 text-amber-700 rounded-lg text-sm font-medium">Send New Warning</button>
              </div>
            ))}
            {doctors.filter(d => d.lastWarningDate).length === 0 && (
              <p className="text-slate-500 text-center py-8">No warnings issued</p>
            )}
          </div>
        </div>
      )}

      {/* View Issues Modal */}
      <Modal open={!!issuesModal} onClose={() => setIssuesModal(null)} title="Complaints & Issues" titleSize="lg">
        {issuesModal && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                <User className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">{issuesModal.name}</p>
                <p className="text-sm text-slate-500">{issuesModal.specialization}</p>
              </div>
            </div>
            <div className="space-y-4">
              {(doctorComplaints[issuesModal.id] || []).map(c => (
                <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex flex-wrap gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-700 text-xs font-medium">{c.category}</span>
                    <span className="text-slate-500 text-sm">{c.date} • {c.appointmentId}</span>
                  </div>
                  <p className="text-slate-700 mb-2">{c.description}</p>
                  <p className="text-sm text-slate-500">Patient: {c.patientName}</p>
                  {c.media && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-slate-600 mb-2">Attached Media</p>
                      {c.media.type === 'text' && <p className="text-sm text-slate-600 bg-white p-3 rounded-lg">{c.media.content}</p>}
                      {c.media.type === 'image' && <img src={c.media.url} alt="Complaint" className="rounded-lg max-h-48 object-cover" />}
                      {c.media.type === 'video' && <VideoPlayer url={c.media.url} thumbnail={c.media.thumbnail} />}
                    </div>
                  )}
                </div>
              ))}
            </div>
            {(!doctorComplaints[issuesModal.id] || doctorComplaints[issuesModal.id].length === 0) && (
              <p className="text-slate-500 text-center py-8">No complaints on file</p>
            )}
          </div>
        )}
      </Modal>

      {/* Send Warning Modal */}
      <Modal open={!!warningModal} onClose={() => { setWarningModal(null); setWarningSent(false) }} title="Send Warning">
        {warningModal && (
          <div className="space-y-4">
            {warningSent ? (
              <div className="py-8 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                  <Send className="w-8 h-8 text-emerald-600" />
                </div>
                <p className="font-semibold text-emerald-700 text-lg">Warning sent to doctor successfully</p>
                <p className="text-slate-500 mt-1">Status updated to: Warning</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
                  <User className="w-8 h-8 text-slate-500" />
                  <div>
                    <p className="font-medium text-slate-800">{warningModal.name}</p>
                    <p className="text-sm text-slate-500">{warningModal.specialization}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Issue Category</label>
                  <select value={warningForm.category} onChange={e => setWarningForm({ ...warningForm, category: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none">
                    <option value="">Select</option>
                    {complaintCategories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Message to Doctor</label>
                  <textarea value={warningForm.message} onChange={e => setWarningForm({ ...warningForm, message: e.target.value })} rows={3} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none" placeholder="Describe the issue..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Attach Complaint Reference</label>
                  <input value={warningForm.complaintRef} onChange={e => setWarningForm({ ...warningForm, complaintRef: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none" placeholder="Complaint ID or reference" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Severity</label>
                    <select value={warningForm.severity} onChange={e => setWarningForm({ ...warningForm, severity: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Deadline</label>
                    <input type="date" value={warningForm.deadline} onChange={e => setWarningForm({ ...warningForm, deadline: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Action Required</label>
                  <input value={warningForm.actionRequired} onChange={e => setWarningForm({ ...warningForm, actionRequired: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none" placeholder="e.g. Submit improvement plan" />
                </div>
                <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-200">
                  <button onClick={handleSendWarning} className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 text-white rounded-xl hover:bg-amber-600 font-medium">
                    <Send className="w-4 h-4" /> Send Warning
                  </button>
                  <button onClick={handleSendWarning} className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-medium">
                    <Mail className="w-4 h-4" /> Send Email
                  </button>
                  <button onClick={handleSendWarning} className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-medium">
                    <Smartphone className="w-4 h-4" /> Send SMS
                  </button>
                  <button onClick={handleSendWarning} className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 font-medium">
                    Send All
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      {/* Termination Modal */}
      <Modal open={!!terminateModal} onClose={() => setTerminateModal(null)} title="Terminate Doctor">
        {terminateModal && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-red-50 rounded-xl border border-red-100">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                <User className="w-7 h-7 text-red-600" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">{terminateModal.name}</p>
                <p className="text-slate-600">{terminateModal.specialization}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50"><p className="text-sm text-slate-500">Complaints</p><p className="font-semibold">{terminateModal.complaintsCount}</p></div>
              <div className="p-4 rounded-xl bg-slate-50"><p className="text-sm text-slate-500">Warnings</p><p className="font-semibold">{terminateModal.warningStatus}</p></div>
              <div className="p-4 rounded-xl bg-slate-50"><p className="text-sm text-slate-500">Rating</p><p className="font-semibold">{terminateModal.rating}</p></div>
              <div className="p-4 rounded-xl bg-slate-50"><p className="text-sm text-slate-500">Appointments</p><p className="font-semibold">{terminateModal.totalAppointments}</p></div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200">
              <p className="text-sm font-medium text-slate-700 mb-2">Warnings History</p>
              <p className="text-sm text-slate-600">Last warning: {terminateModal.lastWarningDate || 'None'}</p>
            </div>
            <div className="flex gap-3 pt-4 border-t border-slate-200">
              <button onClick={() => handleTerminate('suspend')} className="flex-1 py-3 bg-amber-100 text-amber-700 font-semibold rounded-xl hover:bg-amber-200">
                Suspend Temporarily
              </button>
              <button onClick={() => handleTerminate('terminate')} className="flex-1 py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700">
                Terminate Permanently
              </button>
              <button onClick={() => setTerminateModal(null)} className="px-6 py-3 bg-slate-100 text-slate-700 font-medium rounded-xl hover:bg-slate-200">
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Doctor Responses Section */}
      <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
        <h3 className="font-display font-bold text-lg text-slate-800 mb-4">Doctor Responses</h3>
        <div className="space-y-4">
          {Object.entries(doctorResponses).flatMap(([doctorId, responses]) => {
            const doctor = doctors.find(d => d.id === doctorId)
            return responses
              .filter(r => !acceptedResponses.includes(r.id))
              .map(r => (
                <div key={r.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-medium text-slate-800">{doctor?.name}</p>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-700 text-xs">{r.resolutionStatus}</span>
                  </div>
                  <p className="text-sm text-slate-600 mb-2"><strong>Reply:</strong> {r.replyMessage}</p>
                  <p className="text-sm text-slate-600 mb-2"><strong>Explanation:</strong> {r.explanation}</p>
                  <p className="text-xs text-slate-500">{r.date}</p>
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => handleAcceptExplanation(doctorId, r.id)} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-200">
                      Accept Explanation
                    </button>
                    <button className="px-3 py-1.5 bg-orange-100 text-orange-700 rounded-lg text-sm font-medium hover:bg-orange-200">
                      Escalate
                    </button>
                    <button onClick={() => doctor && setTerminateModal(doctor)} className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm font-medium hover:bg-red-200">
                      Suspend Doctor
                    </button>
                  </div>
                </div>
              ))
          })}
        </div>
        {Object.values(doctorResponses).flat().filter(r => !acceptedResponses.includes(r.id)).length === 0 && (
          <p className="text-slate-500 text-center py-8">No pending doctor responses</p>
        )}
      </div>
    </div>
  )
}
