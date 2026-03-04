import jwt from 'jsonwebtoken';
import Doctor from '../models/Doctor.js';

export const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

export const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    next();
  });
};

export const verifyDoctor = (req, res, next) => {
  verifyToken(req, res, async () => {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ message: 'Doctor access required' });
    }

    const doctorId = req.user.doctorId;
    if (!doctorId) {
      return res.status(403).json({ message: 'Doctor profile context missing in token' });
    }

    try {
      const doctor = await Doctor.findById(doctorId).select('verificationStatus');
      if (!doctor) {
        return res.status(403).json({ message: 'Doctor profile not found' });
      }

      if (doctor.verificationStatus !== 'verified') {
        const message =
          doctor.verificationStatus === 'rejected'
            ? 'Doctor profile is rejected by admin'
            : 'Doctor profile is pending admin verification';
        return res.status(403).json({ message, verificationStatus: doctor.verificationStatus });
      }

      req.user.verificationStatus = doctor.verificationStatus;
    } catch (error) {
      return res.status(500).json({ message: 'Failed to validate doctor verification status' });
    }

    next();
  });
};
