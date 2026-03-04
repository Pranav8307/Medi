import { useState } from 'react'
import { MessageSquare, Star, User, Video, Flag, Send, CheckCircle, X } from 'lucide-react'
import { enhancedReviews } from '../../data/monitoringData'

function VideoModal({ open, onClose, url }) {
  if (!open || !url) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={onClose}>
      <div className="w-full max-w-3xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-end mb-2">
          <button onClick={onClose} className="p-2 rounded-lg bg-white/20 text-white hover:bg-white/30">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="rounded-xl overflow-hidden bg-slate-900 aspect-video">
          <video controls autoPlay className="w-full h-full">
            <source src={url} type="video/mp4" />
            Your browser does not support video playback.
          </video>
        </div>
      </div>
    </div>
  )
}

export default function AdminFeedback() {
  const [reviews, setReviews] = useState(enhancedReviews)
  const [videoModal, setVideoModal] = useState(null)
  const [sentToMonitoring, setSentToMonitoring] = useState([])
  const [ignored, setIgnored] = useState([])

  const visibleReviews = reviews.filter(r => !ignored.includes(r.id))

  const handleSendToMonitoring = (review) => {
    setSentToMonitoring(prev => [...prev, review.id])
  }

  const handleIgnore = (review) => {
    setIgnored(prev => [...prev, review.id])
  }

  const handleFlag = (review) => {
    setSentToMonitoring(prev => [...prev, review.id])
  }

  return (
    <div className="space-y-8">
      <h2 className="font-display font-bold text-2xl text-slate-800">Feedback & Reviews</h2>
      <p className="text-slate-600">Patient feedback, doctor ratings, and video reviews</p>

      <div className="space-y-4">
        {visibleReviews.map((r) => (
          <div
            key={r.id}
            className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 hover:shadow-card-hover transition-all"
          >
            <div className="flex flex-col lg:flex-row lg:items-start gap-6">
              <div className="flex items-start gap-4 flex-1">
                <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <User className="w-6 h-6 text-primary-600" />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <p className="font-semibold text-slate-800">{r.patientName}</p>
                    <span className="text-slate-400">•</span>
                    <p className="text-sm text-slate-600">about {r.doctorName}</p>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-slate-500">{r.rating}/5</span>
                  </div>
                  <p className="text-slate-600 mb-2">{r.textReview}</p>
                  <p className="text-xs text-slate-500">{r.date}</p>
                </div>
              </div>

              {/* Video Review Section */}
              {r.hasVideo && r.videoReview && (
                <div className="lg:w-64 flex-shrink-0">
                  <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                    <Video className="w-4 h-4" />
                    Video Review
                  </p>
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-900 relative group cursor-pointer" onClick={() => setVideoModal(r.videoReview)}>
                    <video src={r.videoReview} className="w-full h-full object-cover" muted />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/50 transition-colors">
                      <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
                        <Video className="w-7 h-7 text-primary-600 ml-1" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Admin Actions */}
              <div className="flex flex-wrap gap-2 lg:flex-col">
                {r.hasVideo && (
                  <button
                    onClick={() => setVideoModal(r.videoReview)}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 rounded-xl hover:bg-primary-200 transition-colors text-sm font-medium"
                  >
                    <Video className="w-4 h-4" /> Watch Video
                  </button>
                )}
                <button
                  onClick={() => handleFlag(r)}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-700 rounded-xl hover:bg-amber-200 transition-colors text-sm font-medium"
                >
                  <Flag className="w-4 h-4" /> Flag Issue
                </button>
                <button
                  onClick={() => handleSendToMonitoring(r)}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-100 text-orange-700 rounded-xl hover:bg-orange-200 transition-colors text-sm font-medium"
                >
                  <Send className="w-4 h-4" /> Send to Monitoring
                </button>
                <button
                  onClick={() => handleIgnore(r)}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors text-sm font-medium"
                >
                  <CheckCircle className="w-4 h-4" /> Ignore
                </button>
              </div>
            </div>

            {sentToMonitoring.includes(r.id) && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-medium flex items-center gap-2">
                <Send className="w-4 h-4" />
                Sent to Doctor Monitoring Center
              </div>
            )}
          </div>
        ))}
      </div>

      {visibleReviews.length === 0 && (
        <div className="bg-white rounded-2xl p-12 shadow-card border border-slate-100 text-center">
          <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">No reviews to display</p>
        </div>
      )}

      <VideoModal open={!!videoModal} onClose={() => setVideoModal(null)} url={videoModal} />
    </div>
  )
}
