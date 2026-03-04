import Doctor from '../models/Doctor.js';
import { asyncHandler } from '../utils/errors.js';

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
  }));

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
