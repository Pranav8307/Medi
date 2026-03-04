// Production: Data is fetched from API
// For development/demo purposes only

// NOTE: All data should be fetched from backend API
// These are placeholder structures - REMOVE IN PRODUCTION

export const doctors = []
export const appointments = []
export const patients = []
export const reviews = []
export const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '02:00', '02:30', '03:00', '03:30', '04:00', '05:00']
export const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const feedbackList = []

// Default empty data - will be replaced by API calls
export const adminStats = {
  totalDoctors: 0,
  pendingVerification: 0,
  activeDoctors: 0,
  totalAppointments: 0,
}

export default {
  doctors,
  appointments,
  patients,
  reviews,
  timeSlots,
  daysOfWeek,
  feedbackList,
  adminStats,
}
