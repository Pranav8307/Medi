import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import { hashPassword, comparePassword, validateEmail } from '../utils/helpers.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { generateDoctorRegistrationInsight } from '../integrations/pythonClient.js';
import { publishN8nEvent } from '../integrations/n8nClient.js';

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  if (!validateEmail(email)) {
    throw new ApiError(400, 'Invalid email format');
  }

  const user = await User.findOne({ email, role: 'admin' });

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

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email, role: 'doctor' });

  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const doctor = await Doctor.findOne({ userId: user._id });
  if (!doctor) {
    throw new ApiError(403, 'Doctor profile not found');
  }

  if (doctor.verificationStatus !== 'verified') {
    if (doctor.verificationStatus === 'rejected') {
      throw new ApiError(403, doctor.rejectionReason || 'Doctor profile was rejected by admin');
    }
    throw new ApiError(403, 'Doctor profile is pending admin verification');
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

  if (!email || !password || !name || !specialization || !licenseNumber || consultationFee === undefined) {
    throw new ApiError(400, 'Required fields are missing');
  }

  if (!validateEmail(email)) {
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

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'Email already registered');
  }

  const existingLicense = await Doctor.findOne({ licenseNumber });
  if (existingLicense) {
    throw new ApiError(400, 'License number already exists');
  }

  const hashedPassword = await hashPassword(password);

  const user = new User({
    name,
    email,
    password: hashedPassword,
    role: 'doctor',
    phone: req.body.phone,
    ...(normalizedAvatar && { avatar: normalizedAvatar }),
  });

  await user.save();

  const doctor = new Doctor({
    userId: user._id,
    specialization,
    qualifications: Array.isArray(qualifications) ? qualifications : qualifications ? [qualifications] : [],
    experience: experience || 0,
    licenseNumber,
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

  const aiInsight = await generateDoctorRegistrationInsight({
    name,
    specialization,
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
