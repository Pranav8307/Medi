import React, { useState } from 'react';
import { Star, User, Calendar, MessageSquare } from 'lucide-react';

const DoctorReviewsPage = () => {
  const [reviews] = useState([
    {
      id: 1,
      patientName: 'John Doe',
      rating: 5,
      comment: 'Excellent doctor! Very professional and attentive to my concerns.',
      date: '2026-02-28',
      verified: true,
    },
    {
      id: 2,
      patientName: 'Jane Smith',
      rating: 4,
      comment: 'Good consultation, professional approach. A bit rushed due to schedule.',
      date: '2026-02-25',
      verified: true,
    },
    {
      id: 3,
      patientName: 'Mike Johnson',
      rating: 5,
      comment: 'Best doctor I have ever consulted with. Highly recommend!',
      date: '2026-02-20',
      verified: true,
    },
    {
      id: 4,
      patientName: 'Sarah Davis',
      rating: 4,
      comment: 'Very knowledgeable and helpful. Would visit again.',
      date: '2026-02-18',
      verified: true,
    },
  ]);

  const averageRating = (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
  const ratingDistribution = {
    5: reviews.filter((r) => r.rating === 5).length,
    4: reviews.filter((r) => r.rating === 4).length,
    3: reviews.filter((r) => r.rating === 3).length,
    2: reviews.filter((r) => r.rating === 2).length,
    1: reviews.filter((r) => r.rating === 1).length,
  };

  const StarRating = ({ rating, interactive = false, onRate = null }) => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => interactive && onRate && onRate(star)}
          className={`text-2xl transition ${
            star <= rating ? 'text-yellow-400' : 'text-gray-300'
          } ${interactive ? 'hover:text-yellow-400 cursor-pointer' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Patient Reviews</h1>
          <p className="text-gray-600">See what your patients are saying about your service</p>
        </div>

        {/* Rating Summary */}
        <div className="bg-white rounded-lg shadow p-8 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Overall Rating */}
            <div className="text-center">
              <p className="text-6xl font-bold text-gray-900 mb-2">{averageRating}</p>
              <StarRating rating={Math.round(parseFloat(averageRating))} />
              <p className="text-gray-600 text-sm mt-2">{reviews.length} reviews</p>
            </div>

            {/* Rating Distribution */}
            <div className="md:col-span-2">
              <h3 className="font-semibold text-gray-900 mb-4">Rating Distribution</h3>
              <div className="space-y-3">
                {[5, 4, 3, 2, 1].map((rating) => (
                  <div key={rating} className="flex items-center gap-4">
                    <span className="w-12 text-sm font-medium text-gray-700">{rating}★</span>
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 transition-all duration-300"
                        style={{ width: `${(ratingDistribution[rating] / reviews.length) * 100}%` }}
                      ></div>
                    </div>
                    <span className="w-8 text-right text-sm font-medium text-gray-700">
                      {ratingDistribution[rating]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-gray-900">All Reviews</h2>
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-600">
                      {review.patientName.split(' ')[0][0]}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{review.patientName}</p>
                      {review.verified && (
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          ✓ Verified Patient
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-500">{review.date}</p>
              </div>

              <div className="mb-3">
                <StarRating rating={review.rating} />
              </div>

              <p className="text-gray-700 leading-relaxed">{review.comment}</p>

              <div className="mt-4 flex gap-2">
                <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                  👍 Helpful
                </button>
                <button className="text-gray-600 hover:text-gray-700 text-sm font-medium">
                  💬 Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DoctorReviewsPage;
