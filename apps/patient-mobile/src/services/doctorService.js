import { request } from './httpClient';
import { API_BASE_URL } from '../config/api';

function normalizeBaseUrl(value) {
  return String(value || '').trim().replace(/\/$/, '');
}

function toApiBase(value) {
  const normalized = normalizeBaseUrl(value);
  if (!normalized) return '';
  return normalized.endsWith('/api') ? normalized : `${normalized}/api`;
}

function unique(values) {
  const seen = new Set();
  return values.filter((item) => {
    const key = normalizeBaseUrl(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isMongoObjectId(value) {
  return /^[a-f\d]{24}$/i.test(String(value || ''));
}

function normalizeDoctorPortalHost(raw) {
  const trimmed = String(raw || '').trim().replace(/\/$/, '');
  if (!trimmed) return trimmed;

  const baseHost = String(API_BASE_URL || '').match(/^https?:\/\/([^/:]+)/i)?.[1];
  if (!baseHost) return trimmed;

  return trimmed.replace(
    /^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/i,
    `$1${baseHost}`
  );
}

function resolveDoctorPortalApiBaseCandidates() {
  const raw = process.env.EXPO_PUBLIC_DOCTOR_PORTAL_API_BASE_URL;
  const envCandidate = raw ? toApiBase(normalizeDoctorPortalHost(raw)) : '';

  const currentBase = String(API_BASE_URL || '').replace(/\/$/, '');
  if (!currentBase) {
    return unique([
      envCandidate,
      'http://localhost:5001/api',
      'http://localhost:5000/api',
    ]);
  }

  const withoutApiPath = currentBase.replace(/\/api$/i, '');
  const derivedCandidates = /:\d+$/.test(withoutApiPath)
    ? [
        `${withoutApiPath.replace(/:\d+$/, ':5001')}/api`,
        `${withoutApiPath.replace(/:\d+$/, ':5000')}/api`,
      ]
    : [`${withoutApiPath}:5001/api`, `${withoutApiPath}:5000/api`];

  return unique([
    envCandidate,
    ...derivedCandidates,
    'http://localhost:5001/api',
    'http://localhost:5000/api',
  ]);
}

const DOCTOR_PORTAL_API_BASE_CANDIDATES = resolveDoctorPortalApiBaseCandidates();

function buildPortalDoctorsEndpoint(apiBase) {
  const normalized = normalizeBaseUrl(apiBase);
  return `${normalized}/public/doctors`;
}

function buildPortalDoctorReviewsEndpoint(apiBase, doctorId) {
  const normalized = normalizeBaseUrl(apiBase);
  return `${normalized}/public/doctors/${doctorId}/reviews`;
}

async function fetchPortalDoctorsFrom(apiBase) {
  const endpoint = `${buildPortalDoctorsEndpoint(apiBase)}?t=${Date.now()}`;
  const response = await fetch(endpoint, {
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  });
  if (!response.ok) {
    throw new Error(`Portal doctors request failed (${response.status}) at ${apiBase}`);
  }

  const payload = await response.json();
  return Array.isArray(payload?.data) ? payload.data : [];
}

function resolveDoctorPortalApiBase() {
  const firstCandidate = DOCTOR_PORTAL_API_BASE_CANDIDATES[0];
  if (firstCandidate) return firstCandidate;

  const raw = process.env.EXPO_PUBLIC_DOCTOR_PORTAL_API_BASE_URL;
  if (raw) {
    const trimmed = normalizeDoctorPortalHost(raw);
    return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
  }

  const currentBase = String(API_BASE_URL || '').replace(/\/$/, '');
  if (!currentBase) return '';

  const withoutApiPath = currentBase.replace(/\/api$/i, '');
  if (/:\d+$/.test(withoutApiPath)) {
    return `${withoutApiPath.replace(/:\d+$/, ':5000')}/api`;
  }

  return `${withoutApiPath}:5000/api`;
}

const DOCTOR_PORTAL_API_BASE_URL = resolveDoctorPortalApiBase();

const specialties = [
  { id: 'all', name: 'All', count: 4400, icon: 'apps-outline' },
  { id: '1', name: 'Dentist', count: 1200, icon: 'medical-outline' },
  { id: '2', name: 'Cardiologist', count: 800, icon: 'heart-outline' },
  { id: '3', name: 'Neurologist', count: 600, icon: 'pulse-outline' },
  { id: '4', name: 'Orthopedist', count: 900, icon: 'body-outline' },
  { id: '5', name: 'Ophthalmologist', count: 500, icon: 'eye-outline' },
  { id: '6', name: 'Pulmonologist', count: 400, icon: 'fitness-outline' },
];

const doctors = [
  {
    id: 'd1',
    name: 'Dr Fresh Smile',
    specialty: 'Pediatric',
    specialtyType: 'Dentist',
    rating: 4.8,
    patients: 400,
    experienceYears: 4,
    price: 250,
    location: 'New York',
    image: 'https://images.unsplash.com/photo-1612349316228-5942a9b489c2?auto=format&fit=crop&w=900&q=80',
    about: 'Gentle and expert dental care for children, ensuring healthy teeth, bright smiles, and a comfortable experience every visit.',
  },
  {
    id: 'd2',
    name: 'Dr. Sparkle',
    specialty: 'Neurologist',
    specialtyType: 'Neurologist',
    rating: 4.6,
    patients: 310,
    experienceYears: 7,
    price: 220,
    location: 'New York',
    image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=900&q=80',
    about: 'Focused on migraine, epilepsy, and neural function recovery with evidence-based treatment and long-term tracking.',
  },
  {
    id: 'd3',
    name: 'Dr Heart Wise',
    specialty: 'Cardiologist',
    specialtyType: 'Cardiologist',
    rating: 4.9,
    patients: 520,
    experienceYears: 11,
    price: 300,
    location: 'Boston',
    image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=900&q=80',
    about: 'Cardiac risk prevention, ECG interpretation, and personalized plans for hypertension and chronic heart conditions.',
  },
  {
    id: 'd4',
    name: 'Dr Bone Care',
    specialty: 'Orthopedic',
    specialtyType: 'Orthopedist',
    rating: 4.7,
    patients: 280,
    experienceYears: 8,
    price: 210,
    location: 'San Francisco',
    image: 'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?auto=format&fit=crop&w=900&q=80',
    about: 'Sports injury recovery, joint pain management, and post-operative rehabilitation plans tailored to active lifestyles.',
  },
];

function ensureUniqueDoctorIds(items) {
  const source = Array.isArray(items) ? items : [];
  const seen = new Map();

  return source.map((doctor, index) => {
    const base = String(
      doctor?.id || doctor?._id || doctor?.email || doctor?.name || `doctor-${index}`
    );

    const count = seen.get(base) || 0;
    seen.set(base, count + 1);

    const id = count === 0 ? base : `${base}-${count}`;

    return {
      ...doctor,
      id,
      _id: doctor?._id || id,
    };
  });
}

export function searchDoctors({ query = '', location = '' }) {
  const term = query.trim().toLowerCase();
  const loc = location.trim().toLowerCase();

  const filtered = specialties.filter((item) => {
    if (!term && !loc) return true;
    return item.name.toLowerCase().includes(term) || item.name.toLowerCase().includes(loc);
  });

  return Promise.resolve(filtered);
}

export function getSpecialties() {
  return Promise.resolve(specialties);
}

export function getDoctors() {
  return Promise.resolve(ensureUniqueDoctorIds(doctors));
}

export function getDoctorById(id) {
  return Promise.resolve(doctors.find((item) => item.id === id) || null);
}

export function listRegisteredDoctors(token) {
  return request('/auth/doctors', { token });
}

export async function listPortalVerifiedDoctors() {
  if (!DOCTOR_PORTAL_API_BASE_CANDIDATES.length && !DOCTOR_PORTAL_API_BASE_URL) {
    return [];
  }

  const candidates = unique([DOCTOR_PORTAL_API_BASE_URL, ...DOCTOR_PORTAL_API_BASE_CANDIDATES]);
  const failures = [];

  for (const apiBase of candidates) {
    try {
      return await fetchPortalDoctorsFrom(apiBase);
    } catch (error) {
      failures.push(error.message);
    }
  }

  throw new Error(`Portal doctors request failed. Tried: ${failures.join(' | ')}`);
}

function buildDoctorFromRegistered(item, index = 0) {
  const specialty = item.specialization || item.specialty || 'General Physician';
  const name = item.name || 'Doctor';
  const doctorId = item.id || item._id || `r-${index}`;
  return {
    id: doctorId,
    _id: item._id || doctorId,
    name,
    specialty,
    specialtyType: specialty,
    rating: Number(item.averageRating || item.rating || 4.7),
    totalReviews: Number(item.totalReviews || 0),
    patients: Number(item.totalPatients || item.patients || 300),
    experienceYears: Number(item.experience || item.experienceYears || 6),
    price: Number(item.consultationFee || item.price || 250),
    location: 'Available Online',
    image:
      item.avatar ||
      item.image ||
      'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=900&q=80',
    about:
      item.about ||
      `${name} specializes in ${specialty} care with patient-centered treatment plans.`,
    availableSlots: Array.isArray(item.availableSlots) ? item.availableSlots : [],
    workingDays: Array.isArray(item.workingDays) ? item.workingDays : [],
  };
}

export async function getUnifiedDoctors(token) {
  if (!token) return getDoctors();

  try {
    const registered = await listRegisteredDoctors(token);
    if (Array.isArray(registered) && registered.length > 0) {
      return ensureUniqueDoctorIds(
        registered.map((item, index) => buildDoctorFromRegistered(item, index))
      );
    }
  } catch (error) {
    // fallback below
  }

  try {
    const portalDoctors = await listPortalVerifiedDoctors();
    if (Array.isArray(portalDoctors) && portalDoctors.length > 0) {
      return ensureUniqueDoctorIds(
        portalDoctors.map((item, index) => buildDoctorFromRegistered(item, index))
      );
    }
  } catch (error) {
    // fallback below
  }

  return getDoctors();
}

export async function listDoctorReviews(doctorId, { page = 1, limit = 10 } = {}) {
  if (!isMongoObjectId(doctorId)) {
    return { reviews: [], averageRating: 0, total: 0 };
  }

  const candidates = unique([DOCTOR_PORTAL_API_BASE_URL, ...DOCTOR_PORTAL_API_BASE_CANDIDATES]);
  const failures = [];

  for (const apiBase of candidates) {
    try {
      const endpoint = `${buildPortalDoctorReviewsEndpoint(apiBase, doctorId)}?page=${page}&limit=${limit}`;
      const response = await fetch(endpoint);
      if (!response.ok) {
        throw new Error(`Portal reviews request failed (${response.status}) at ${apiBase}`);
      }

      const payload = await response.json();
      const reviews = Array.isArray(payload?.data) ? payload.data : [];

      return {
        reviews,
        averageRating: Number(payload?.averageRating || 0),
        total: Number(payload?.pagination?.total || reviews.length || 0),
      };
    } catch (error) {
      failures.push(error.message);
    }
  }

  throw new Error(`Portal reviews request failed. Tried: ${failures.join(' | ')}`);
}

export async function submitDoctorReview(doctorId, payload) {
  if (!isMongoObjectId(doctorId)) {
    throw new Error('Invalid doctor id for review submission');
  }

  const candidates = unique([DOCTOR_PORTAL_API_BASE_URL, ...DOCTOR_PORTAL_API_BASE_CANDIDATES]);
  const failures = [];

  for (const apiBase of candidates) {
    try {
      const response = await fetch(buildPortalDoctorReviewsEndpoint(apiBase, doctorId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload || {}),
      });

      if (!response.ok) {
        let message = `Portal review submission failed (${response.status}) at ${apiBase}`;
        try {
          const errorPayload = await response.json();
          if (errorPayload?.message) {
            message = errorPayload.message;
          }
        } catch (error) {
          // Keep fallback message
        }
        throw new Error(message);
      }

      return response.json();
    } catch (error) {
      failures.push(error.message);
    }
  }

  throw new Error(`Portal review submission failed. Tried: ${failures.join(' | ')}`);
}
