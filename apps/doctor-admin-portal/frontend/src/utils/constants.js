// Color and styling constants
export const COLORS = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  dark: '#1f2937',
  light: '#f3f4f6',
};

// Risk levels
export const RISK_LEVELS = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

// Alert types
export const ALERT_TYPES = {
  HIGH_BP: 'HighBloodPressure',
  LOW_SUGAR: 'LowBloodSugar',
  HIGH_SUGAR: 'HighBloodSugar',
  ABNORMAL_HR: 'AbnormalHeartRate',
  HIGH_RISK: 'HighRiskScore',
  CRITICAL_ESCALATION: 'CriticalEscalation',
};

// Alert severity
export const ALERT_SEVERITY = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

// Alert status
export const ALERT_STATUS = {
  ACTIVE: 'active',
  ACKNOWLEDGED: 'acknowledged',
  RESOLVED: 'resolved',
};

// Appointment status
export const APPOINTMENT_STATUS = {
  SCHEDULED: 'scheduled',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no-show',
};

// Doctor verification status
export const VERIFICATION_STATUS = {
  PENDING: 'pending',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
};

// User roles
export const USER_ROLES = {
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  PATIENT: 'patient',
};

// Vital ranges (Normal)
export const VITAL_RANGES = {
  BLOOD_PRESSURE: {
    systolic: { min: 90, max: 120, optimal: 120 },
    diastolic: { min: 60, max: 80, optimal: 80 },
  },
  HEART_RATE: {
    min: 60,
    max: 100,
    optimal: 70,
  },
  TEMPERATURE: {
    min: 36.1,
    max: 37.2,
    optimal: 37,
  },
  BLOOD_SUGAR: {
    fasting: { min: 70, max: 100 },
    normal: { max: 140 },
  },
  BMI: {
    underweight: { max: 18.4 },
    normal: { min: 18.5, max: 24.9 },
    overweight: { min: 25, max: 29.9 },
    obese: { min: 30 },
  },
};

// Specializations
export const SPECIALIZATIONS = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Dermatology',
  'Orthopedics',
  'General Medicine',
  'ENT',
  'Psychiatry',
  'Oncology',
  'Gastroenterology',
];

// Dashboard cards config
export const DASHBOARD_METRICS = [
  {
    id: 'total_patients',
    label: 'Total Patients',
    icon: 'Users',
    color: 'bg-blue-500',
  },
  {
    id: 'high_risk',
    label: 'High Risk',
    icon: 'AlertTriangle',
    color: 'bg-red-500',
  },
  {
    id: 'active_alerts',
    label: 'Active Alerts',
    icon: 'AlertCircle',
    color: 'bg-orange-500',
  },
  {
    id: 'total_doctors',
    label: 'Total Doctors',
    icon: 'Stethoscope',
    color: 'bg-green-500',
  },
];
