import { useEffect, useMemo, useState } from 'react'
import { Star, User, RefreshCcw } from 'lucide-react'
import { doctorAPI } from '../../services/api'
import { toast } from '../../utils/toast'

export default function DoctorReviews() {
  const [reviews, setReviews] = useState([])
  const [averageRating, setAverageRating] = useState(0)
  const [loading, setLoading] = useState(true)

  const loadReviews = async () => {
    try {
      setLoading(true)
      const res = await doctorAPI.getDoctorReviews({ page: 1, limit: 100 })
      setReviews(res.data || [])
      setAverageRating(Number(res.averageRating || 0))
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReviews()
  }, [])

  const roundedRating = useMemo(() => {
    return Number.isFinite(averageRating) ? averageRating.toFixed(1) : '0.0'
  }, [averageRating])

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-display font-bold text-2xl text-slate-800">Reviews</h2>
        <button
          onClick={loadReviews}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          <RefreshCcw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 col-span-1">
          <div className="text-center">
            <p className="text-4xl font-bold text-slate-800">{roundedRating}</p>
            <div className="flex justify-center gap-0.5 mt-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={`w-5 h-5 ${i <= Math.round(averageRating) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                />
              ))}
            </div>
            <p className="text-sm text-slate-500 mt-1">Based on {reviews.length} reviews</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {loading && (
          <div className="grid gap-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-24 rounded-2xl bg-white/70 border border-slate-100 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && reviews.map((r) => (
          <div
            key={r._id}
            className="bg-white rounded-2xl p-6 shadow-card border border-slate-100"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-800">{r.patientName}</p>
                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < Number(r.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-slate-600">{r.comment}</p>
                <p className="mt-2 text-sm text-slate-500">
                  {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}
                </p>
              </div>
            </div>
          </div>
        ))}

        {!loading && reviews.length === 0 && (
          <div className="bg-white rounded-2xl p-12 shadow-card border border-slate-100 text-center">
            <p className="text-slate-500">No reviews yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
