import Doctor from '../models/Doctor.js';
import Review from '../models/Review.js';
import { asyncHandler, ApiError } from '../utils/errors.js';

async function recalculateDoctorRating(doctorId) {
  const [stats] = await Review.aggregate([
    { $match: { doctorId } },
    {
      $group: {
        _id: '$doctorId',
        averageRating: { $avg: '$rating' },
      },
    },
  ]);

  const averageRating = Number(stats?.averageRating || 0);
  await Doctor.findByIdAndUpdate(doctorId, {
    $set: { averageRating: Number(averageRating.toFixed(1)) },
  });

  return Number(averageRating.toFixed(1));
}

export const getPublicVerifiedDoctors = asyncHandler(async (req, res) => {
  const { specialization, search, page = 1, limit = 50 } = req.query;

  const query = {
    verificationStatus: 'verified',
    isAvailable: true,
  };

  if (specialization) {
    query.specialization = specialization;
  }

  const normalizedPage = Math.max(Number(page) || 1, 1);
  const normalizedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const skip = (normalizedPage - 1) * normalizedLimit;

  const doctors = await Doctor.find(query)
    .populate('userId', 'name avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(normalizedLimit);

  const filtered = typeof search === 'string' && search.trim()
    ? doctors.filter((doctor) => {
        const term = search.trim().toLowerCase();
        const name = (doctor.userId?.name || '').toLowerCase();
        const spec = (doctor.specialization || '').toLowerCase();
        return name.includes(term) || spec.includes(term);
      })
    : doctors;

  const responseData = filtered.map((doctor) => ({
    id: doctor._id,
    _id: doctor._id,
    name: doctor.userId?.name || 'Doctor',
    specialization: doctor.specialization,
    qualifications: doctor.qualifications,
    experience: doctor.experience,
    consultationFee: doctor.consultationFee,
    averageRating: doctor.averageRating,
    totalPatients: doctor.totalPatients,
    availableSlots: doctor.availableSlots,
    workingDays: doctor.workingDays,
    avatar: doctor.userId?.avatar || null,
    totalReviews: 0,
  }));

  if (responseData.length > 0) {
    const doctorIds = responseData.map((item) => item._id);
    const reviewCounts = await Review.aggregate([
      { $match: { doctorId: { $in: doctorIds } } },
      { $group: { _id: '$doctorId', count: { $sum: 1 } } },
    ]);

    const countsByDoctorId = new Map(
      reviewCounts.map((entry) => [String(entry._id), Number(entry.count || 0)])
    );

    responseData.forEach((item) => {
      item.totalReviews = countsByDoctorId.get(String(item._id)) || 0;
    });
  }

  const total = await Doctor.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Verified doctors retrieved successfully',
    data: responseData,
    pagination: {
      total,
      pages: Math.ceil(total / normalizedLimit),
      currentPage: normalizedPage,
    },
  });
});

export const getPublicDoctorReviews = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const doctor = await Doctor.findById(doctorId).select('_id verificationStatus');
  if (!doctor || doctor.verificationStatus !== 'verified') {
    throw new ApiError(404, 'Doctor not found');
  }

  const normalizedPage = Math.max(Number(page) || 1, 1);
  const normalizedLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);

  const reviews = await Review.find({ doctorId })
    .select('patientName rating comment createdAt')
    .sort({ createdAt: -1 })
    .skip((normalizedPage - 1) * normalizedLimit)
    .limit(normalizedLimit)
    .lean();

  const total = await Review.countDocuments({ doctorId });
  const avgRating = await recalculateDoctorRating(doctor._id);

  res.status(200).json({
    success: true,
    message: 'Doctor reviews retrieved successfully',
    data: reviews,
    averageRating: avgRating,
    pagination: {
      total,
      pages: Math.ceil(total / normalizedLimit),
      currentPage: normalizedPage,
    },
  });
});

export const submitPublicDoctorReview = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { patientName, patientEmail, rating, comment, appointmentId } = req.body || {};

  const doctor = await Doctor.findById(doctorId).select('_id verificationStatus');
  if (!doctor || doctor.verificationStatus !== 'verified') {
    throw new ApiError(404, 'Doctor not found');
  }

  const normalizedName = String(patientName || '').trim();
  const normalizedEmail = String(patientEmail || '').trim().toLowerCase();
  const normalizedComment = String(comment || '').trim();
  const normalizedRating = Number(rating);

  if (!normalizedName) {
    throw new ApiError(400, 'Patient name is required');
  }
  if (!normalizedEmail) {
    throw new ApiError(400, 'Patient email is required');
  }
  if (!Number.isFinite(normalizedRating) || normalizedRating < 1 || normalizedRating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5');
  }
  if (!normalizedComment) {
    throw new ApiError(400, 'Review comment is required');
  }

  const normalizedAppointmentId =
    appointmentId && /^[a-f\d]{24}$/i.test(String(appointmentId))
      ? String(appointmentId)
      : null;

  if (normalizedAppointmentId) {
    const existing = await Review.findOne({
      doctorId,
      appointmentId: normalizedAppointmentId,
      patientEmail: normalizedEmail,
    }).select('_id');

    if (existing) {
      throw new ApiError(409, 'Review already submitted for this appointment');
    }
  }

  const review = await Review.create({
    doctorId,
    patientName: normalizedName,
    patientEmail: normalizedEmail,
    rating: normalizedRating,
    comment: normalizedComment,
    appointmentId: normalizedAppointmentId || undefined,
  });

  const averageRating = await recalculateDoctorRating(doctor._id);

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully',
    data: review,
    averageRating,
  });
});
