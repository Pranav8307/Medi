import axios from 'axios';

function normalizeBaseUrl(value) {
  return String(value || '').trim().replace(/\/$/, '');
}

function resolveFallbackApiBases() {
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'localhost';

  return [`http://${host}:5001/api`, `http://${host}:5000/api`];
}

const configuredApiBaseUrl = normalizeBaseUrl(import.meta.env.VITE_API_URL);
const fallbackApiBases = resolveFallbackApiBases();
let activeApiBaseUrl = configuredApiBaseUrl || fallbackApiBases[0];

// Create axios instance
const apiClient = axios.create({
  baseURL: activeApiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  console.log('API Request:', {
    method: config.method?.toUpperCase(),
    url: `${config.baseURL}${config.url}`,
    headers: config.headers,
  });
  return config;
});

// Handle responses
apiClient.interceptors.response.use(
  (response) => {
    console.log('API Response:', {
      status: response.status,
      url: response.config.url,
      data: response.data
    });
    return response.data;
  },
  async (error) => {
    console.error('API Error:', {
      status: error.response?.status,
      url: error.config?.url,
      data: error.response?.data,
      message: error.message
    });

    const requestConfig = error?.config || {};
    const shouldRetryWithFallback =
      !configuredApiBaseUrl &&
      !error.response &&
      !requestConfig.__retryWithFallback &&
      requestConfig.baseURL === fallbackApiBases[0];

    if (shouldRetryWithFallback) {
      console.log('Retrying with fallback API base:', fallbackApiBases[1]);
      requestConfig.__retryWithFallback = true;
      requestConfig.baseURL = fallbackApiBases[1];
      activeApiBaseUrl = fallbackApiBases[1];
      apiClient.defaults.baseURL = activeApiBaseUrl;
      return apiClient.request(requestConfig);
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('userRole');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ============================================
// AUTH SERVICES
// ============================================
export const authAPI = {
  adminLogin: (email, password) =>
    apiClient.post('/auth/admin/login', { email, password }),
  doctorLogin: (email, password) =>
    apiClient.post('/auth/doctor/login', { email, password }),
  doctorRegister: (data) =>
    apiClient.post('/auth/doctor/register', data),
  logout: () => apiClient.post('/auth/logout'),
};

// ============================================
// ADMIN SERVICES
// ============================================
export const adminAPI = {
  // Dashboard & Overview
  getDashboardStats: () => apiClient.get('/admin/stats'),
  getSystemOverview: () => apiClient.get('/admin/overview'),
  getAnalytics: () => apiClient.get('/admin/analytics'),
  
  // Doctor Management
  getAllDoctors: (params) => apiClient.get('/admin/doctors', { params }),
  getDoctorById: (id) => apiClient.get(`/admin/doctors/${id}`),
  verifyDoctor: (id) => apiClient.put(`/admin/doctors/${id}/verify`),
  rejectDoctor: (id, data) => apiClient.put(`/admin/doctors/${id}/reject`, data),
  suspendDoctor: (id, data) => apiClient.patch(`/admin/doctors/${id}/suspend`, data),
  unsuspendDoctor: (id) => apiClient.patch(`/admin/doctors/${id}/unsuspend`),
  deleteDoctor: (id) => apiClient.delete(`/admin/doctors/${id}`),
  
  // Patient Management
  getAllPatients: (params) => apiClient.get('/admin/patients', { params }),
  getPatientById: (patientId) => apiClient.get(`/admin/patients/${patientId}`),
  createPatient: (data) => apiClient.post('/admin/patients', data),
  updatePatient: (patientId, data) => apiClient.put(`/admin/patients/${patientId}`, data),
  assignDoctor: (data) => apiClient.post('/admin/patients/assign-doctor', data),
  unassignDoctor: (patientId) => apiClient.delete(`/admin/patients/${patientId}/doctor`),
  getPatientStats: () => apiClient.get('/admin/patients/stats'),
  getHighRiskPatients: () => apiClient.get('/admin/patients/high-risk'),
  getPatientTimeline: (patientId) => apiClient.get(`/admin/patients/${patientId}/timeline`),
  
  // Health Records
  createHealthRecord: (data) => apiClient.post('/admin/health-records', data),
  getHealthRecords: (patientId, params) =>
    apiClient.get(`/admin/health-records/${patientId}`, { params }),
  getLatestHealthRecord: (patientId) =>
    apiClient.get(`/admin/health-records/${patientId}/latest`),
  updateHealthRecord: (recordId, data) =>
    apiClient.put(`/admin/health-records/${recordId}`, data),
  addPrescription: (recordId, data) =>
    apiClient.post(`/admin/health-records/${recordId}/prescription`, data),
  getHealthTrends: (patientId) =>
    apiClient.get(`/admin/health-records/${patientId}/trends`),
  checkCriticalEscalation: (patientId) =>
    apiClient.post(`/admin/health-records/${patientId}/check-escalation`),
  
  // Alert Management
  getAllAlerts: (params) => apiClient.get('/admin/alerts', { params }),
  getCriticalAlerts: () => apiClient.get('/admin/alerts/critical'),
  getPatientAlerts: (patientId) => apiClient.get(`/admin/alerts/patient/${patientId}`),
  getDoctorPatientAlerts: (doctorId) => apiClient.get(`/admin/alerts/doctor/${doctorId}`),
  acknowledgeAlert: (alertId, data) =>
    apiClient.patch(`/admin/alerts/${alertId}/acknowledge`, data),
  resolveAlert: (alertId, data) =>
    apiClient.patch(`/admin/alerts/${alertId}/resolve`, data),
  getAlertStats: () => apiClient.get('/admin/alerts/admin/stats'),
  getHighRiskCount: () => apiClient.get('/admin/alerts/admin/high-risk-count'),
  reassignAlert: (alertId, data) =>
    apiClient.patch(`/admin/alerts/${alertId}/reassign`, data),
  
  // Appointments & Reports
  getAppointments: (params) => apiClient.get('/admin/appointments', { params }),
  getFeedback: (params) => apiClient.get('/admin/feedback', { params }),
  getReports: () => apiClient.get('/admin/reports'),
  
  // Activity Logs & Export
  getActivityLogs: (params) => apiClient.get('/admin/logs', { params }),
  logActivity: (data) => apiClient.post('/admin/logs', data),
  exportPatients: () => apiClient.get('/admin/export/patients', { responseType: 'blob' }),

  // Messages / Notifications
  sendDoctorMessage: (data) => apiClient.post('/notifications/admin/send-doctor', data),
  replyNotification: (id, data) => apiClient.post(`/notifications/${id}/reply`, data),
  getUnreadCount: () => apiClient.get('/notifications/me/unread-count'),
  getNotifications: (params) => apiClient.get('/notifications/me', { params }),
  markAllNotificationsRead: () => apiClient.patch('/notifications/me/read-all'),
  clearNotifications: () => apiClient.delete('/notifications/me/clear'),
  markNotificationRead: (id) => apiClient.patch(`/notifications/${id}/read`),
};

// ============================================
// DOCTOR SERVICES
// ============================================
export const doctorAPI = {
  // Dashboard & Profile
  getDashboard: () => apiClient.get('/doctor/dashboard'),
  getDoctorProfile: () => apiClient.get('/doctor/profile'),
  updateDoctorProfile: (data) => apiClient.put('/doctor/profile', data),
  
  // Patient Management
  getDoctorPatients: (params) => apiClient.get('/doctor/patients', { params }),
  getPatientProfile: (patientId) => apiClient.get(`/doctor/patients/${patientId}`),
  updatePatientRisk: (patientId, riskLevel) =>
    apiClient.patch(`/doctor/patients/${patientId}/risk`, { riskLevel }),
  getPatientPrescriptions: (patientId) =>
    apiClient.get(`/doctor/patients/${patientId}/prescriptions`),
  createPatientPrescription: (patientId, data) =>
    apiClient.post(`/doctor/patients/${patientId}/prescriptions`, data),
  getPatientDiagnostics: (patientId) =>
    apiClient.get(`/doctor/patients/${patientId}/diagnostics`),
  createPatientDiagnostic: (patientId, data) =>
    apiClient.post(`/doctor/patients/${patientId}/diagnostics`, data),
  getPatientTrends: (patientId) => apiClient.get(`/doctor/patients/${patientId}/trends`),
  
  // Appointments
  getDoctorAppointments: (params) => apiClient.get('/doctor/appointments', { params }),
  getDoctorAppointmentById: (appointmentId) =>
    apiClient.get(`/doctor/appointments/${appointmentId}`),
  acceptAppointment: (appointmentId) =>
    apiClient.patch(`/doctor/appointments/${appointmentId}/accept`),
  startVideoConsultation: (appointmentId) =>
    apiClient.patch(`/doctor/appointments/${appointmentId}/video/start`),
  completeAppointment: (appointmentId, data) =>
    apiClient.patch(`/doctor/appointments/${appointmentId}/complete`, data),
  cancelAppointment: (appointmentId) =>
    apiClient.patch(`/doctor/appointments/${appointmentId}/cancel`),
  updateAppointmentStatus: (appointmentId, status, notes) =>
    apiClient.put(`/doctor/appointments/${appointmentId}/status`, { status, notes }),
  
  // Alerts
  getAlerts: (params) => apiClient.get('/doctor/alerts', { params }),
  acknowledgeAlert: (alertId) =>
    apiClient.patch(`/doctor/alerts/${alertId}/acknowledge`),
  resolveAlert: (alertId, data) =>
    apiClient.patch(`/doctor/alerts/${alertId}/resolve`, data),
  
  // Other
  getDoctorSchedule: () => apiClient.get('/doctor/schedule'),
  updateSchedule: (data) => apiClient.put('/doctor/schedule', data),
  getDoctorEarnings: () => apiClient.get('/doctor/earnings'),
  getDoctorReviews: (params) => apiClient.get('/doctor/reviews', { params }),

  // Notifications (messages)
  sendAdminMessage: (data) => apiClient.post('/notifications/doctor/send-admin', data),
  replyNotification: (id, data) => apiClient.post(`/notifications/${id}/reply`, data),
  getNotifications: (params) => apiClient.get('/notifications/me', { params }),
  getUnreadCount: () => apiClient.get('/notifications/me/unread-count'),
  markAllNotificationsRead: () => apiClient.patch('/notifications/me/read-all'),
  clearNotifications: () => apiClient.delete('/notifications/me/clear'),
  markNotificationRead: (id) => apiClient.patch(`/notifications/${id}/read`),
};

// ============================================
// PATIENT SERVICES (for patient portal if needed)
// ============================================
export const patientAPI = {
  getProfile: () => apiClient.get('/patient/profile'),
  updateProfile: (data) => apiClient.put('/patient/profile', data),
  getHealthRecords: (params) => apiClient.get('/patient/health-records', { params }),
  getAppointments: (params) => apiClient.get('/patient/appointments', { params }),
};

export { apiClient };
export default apiClient;
