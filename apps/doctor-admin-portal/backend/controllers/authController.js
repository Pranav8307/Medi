import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Notification from '../models/Notification.js';
import { hashPassword, comparePassword, validateEmail } from '../utils/helpers.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { generateDoctorRegistrationInsight } from '../integrations/pythonClient.js';
import { publishN8nEvent } from '../integrations/n8nClient.js';

const SPECIALIZATION_ALIASES = {
  'General Physician': 'General Medicine',
};

function normalizeSpecialization(value) {
  const raw = String(value || '').trim();
  return SPECIALIZATION_ALIASES[raw] || raw;
}

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  if (!validateEmail(normalizedEmail)) {
    throw new ApiError(400, 'Invalid email format');
  }

  const user = await User.findOne({ email: normalizedEmail, role: 'admin' });

  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const token = jwt.sign(
    { id: user._id, email: user.email, role: 'admin' },
    process.env.JWT_SECRET || 'secret_key',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  res.status(200).json({
    success: true,
    message: 'Admin login successful',
    token,
    user: { id: user._id, email: user.email, name: user.name, role: 'admin', avatar: user.avatar },
  });
});

export const doctorLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: normalizedEmail, role: 'doctor' });

  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const doctor = await Doctor.findOne({ userId: user._id });
  if (!doctor) {
    throw new ApiError(
      403,
      'Doctor profile not found. Previous registration may have failed. Please register again.'
    );
  }

  if (doctor.verificationStatus !== 'verified') {
    if (doctor.verificationStatus === 'rejected') {
      throw new ApiError(403, doctor.rejectionReason || 'Doctor profile was rejected by admin');
    }
    throw new ApiError(403, 'Doctor profile is pending admin verification');
  }

  if (doctor.accountStatus === 'suspended') {
    throw new ApiError(
      403,
      doctor.suspendedReason || 'Your account is suspended by admin. Please contact support.'
    );
  }

  const token = jwt.sign(
    { id: user._id, email: user.email, role: 'doctor', doctorId: doctor._id },
    process.env.JWT_SECRET || 'secret_key',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  res.status(200).json({
    success: true,
    message: 'Doctor login successful',
    token,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      role: 'doctor',
      doctorId: doctor?._id,
      verificationStatus: doctor.verificationStatus,
      rejectionReason: doctor.rejectionReason,
      avatar: user.avatar,
    },
  });
});

export const doctorRegister = asyncHandler(async (req, res) => {
  const {
    email,
    password,
    name,
    specialization,
    qualifications,
    experience,
    licenseNumber,
    consultationFee,
    documents,
    profileAvatar,
    maxAppointmentsPerDay,
    workingDays,
    availableSlots,
  } = req.body;

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedLicenseNumber = String(licenseNumber || '').trim();
  const normalizedSpecialization = normalizeSpecialization(specialization);

  if (
    !normalizedEmail ||
    !password ||
    !name ||
    !normalizedSpecialization ||
    !normalizedLicenseNumber ||
    consultationFee === undefined
  ) {
    throw new ApiError(400, 'Required fields are missing');
  }

  if (!validateEmail(normalizedEmail)) {
    throw new ApiError(400, 'Invalid email format');
  }

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters');
  }

  const normalizedAvatar = typeof profileAvatar === 'string' ? profileAvatar.trim() : '';
  if (profileAvatar !== undefined && profileAvatar !== null && typeof profileAvatar !== 'string') {
    throw new ApiError(400, 'Profile avatar must be a string URL');
  }
  if (normalizedAvatar.length > 4_500_000) {
    throw new ApiError(400, 'Profile avatar image is too large (max 2 MB)');
  }
  if (normalizedAvatar && !/^https?:\/\//i.test(normalizedAvatar) && !/^data:image\//i.test(normalizedAvatar)) {
    throw new ApiError(400, 'Profile avatar must be a valid image URL');
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const existingDoctorProfile =
      existingUser.role === 'doctor'
        ? await Doctor.findOne({ userId: existingUser._id }).select('_id')
        : null;

    if (existingDoctorProfile) {
      throw new ApiError(400, 'Email already registered');
    }

    if (existingUser.role !== 'doctor') {
      throw new ApiError(400, 'Email already registered');
    }

    await User.findByIdAndDelete(existingUser._id);
  }

  const existingLicense = await Doctor.findOne({ licenseNumber: normalizedLicenseNumber });
  if (existingLicense) {
    throw new ApiError(400, 'License number already exists');
  }

  const hashedPassword = await hashPassword(password);

  const user = new User({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    role: 'doctor',
    phone: req.body.phone,
    ...(normalizedAvatar && { avatar: normalizedAvatar }),
  });

  await user.save();

  let doctor;
  try {
    doctor = new Doctor({
      userId: user._id,
      specialization: normalizedSpecialization,
      qualifications: Array.isArray(qualifications) ? qualifications : qualifications ? [qualifications] : [],
      experience: experience || 0,
      licenseNumber: normalizedLicenseNumber,
      consultationFee,
      bio: req.body.bio || '',
      documents: {
        degreeCertName: documents?.degreeCertName || null,
        medicalLicenseName: documents?.medicalLicenseName || null,
        idProofName: documents?.idProofName || null,
        profilePhotoName: documents?.profilePhotoName || null,
      },
      ...(Array.isArray(workingDays) && workingDays.length && { workingDays }),
      ...(Array.isArray(availableSlots) && availableSlots.length && { availableSlots }),
      ...(typeof maxAppointmentsPerDay === 'number' && maxAppointmentsPerDay > 0 && {
        maxAppointmentsPerDay,
      }),
    });

    await doctor.save();
  } catch (error) {
    await User.findByIdAndDelete(user._id).catch(() => null);
    throw error;
  }

  const aiInsight = await generateDoctorRegistrationInsight({
    name,
    specialization: doctor.specialization,
    qualifications: doctor.qualifications,
    experience: doctor.experience,
    consultationFee: doctor.consultationFee,
  });

  await publishN8nEvent('doctor_registered', {
    doctorId: doctor._id,
    userId: user._id,
    name: user.name,
    email: user.email,
    specialization: doctor.specialization,
    verificationStatus: doctor.verificationStatus,
    aiInsight,
  });

  // Notify all admins that a new doctor registration is pending verification.
  const adminUsers = await User.find({ role: 'admin' }).select('_id');
  if (adminUsers.length > 0) {
    await Notification.insertMany(
      adminUsers.map((admin) => ({
        senderUserId: user._id,
        recipientUserId: admin._id,
        recipientRole: 'admin',
        category: 'VERIFICATION',
        title: 'New doctor registration pending',
        message: `Dr. ${user.name} (${doctor.specialization}) has registered and is waiting for verification.`,
        severity: 'info',
        metadata: { doctorId: doctor._id, userId: user._id, verificationStatus: doctor.verificationStatus },
      }))
    );
  }

  const token = jwt.sign(
    { id: user._id, email: user.email, role: 'doctor', doctorId: doctor._id },
    process.env.JWT_SECRET || 'secret_key',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  res.status(201).json({
    success: true,
    message: 'Doctor registered successfully',
    token,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      role: 'doctor',
      doctorId: doctor._id,
      avatar: user.avatar,
      verificationStatus: doctor.verificationStatus,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

// Seed admin account (Development only)
export const seedAdmin = asyncHandler(async (req, res) => {
  const existingAdmin = await User.findOne({ email: 'admin@medbook.com', role: 'admin' });

  if (existingAdmin) {
    return res.status(400).json({
      success: false,
      message: 'Admin already exists',
    });
  }

  const hashedPassword = await hashPassword('admin123');
  const adminUser = new User({
    name: 'Admin',
    email: 'admin@medbook.com',
    password: hashedPassword,
    role: 'admin',
    phone: '+1234567890',
  });

  await adminUser.save();

  res.status(201).json({
    success: true,
    message: 'Admin account created',
    credentials: {
      email: 'admin@medbook.com',
      password: 'admin123',
    },
  });
});
