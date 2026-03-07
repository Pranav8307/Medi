import { request } from './httpClient';
import { getUnifiedDoctors } from './doctorService';

const SYMPTOM_SPECIALTY_RULES = [
  { specialty: 'Cardiologist', keywords: ['chest', 'heart', 'palpitation', 'blood pressure'] },
  { specialty: 'Neurologist', keywords: ['headache', 'migraine', 'dizziness', 'seizure'] },
  { specialty: 'Dermatologist', keywords: ['skin', 'rash', 'acne', 'itching'] },
  { specialty: 'Orthopedist', keywords: ['joint', 'bone', 'back pain', 'knee'] },
  { specialty: 'Psychiatry', keywords: ['anxiety', 'stress', 'depression', 'panic', 'sleep'] },
  { specialty: 'Pediatric', keywords: ['child', 'kid', 'infant', 'baby'] },
];

function normalizeText(value) {
  return String(value || '').trim();
}

function inferSpecialtyFromSymptoms(symptoms) {
  const text = normalizeText(symptoms).toLowerCase();
  if (!text) return 'General Medicine';

  const matched = SYMPTOM_SPECIALTY_RULES.find((rule) =>
    rule.keywords.some((keyword) => text.includes(keyword))
  );

  return matched?.specialty || 'General Medicine';
}

export function triggerSos(token, payload) {
  return request('/ai/sos', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getRiskWarning(token, payload) {
  return request('/ai/risk-warning', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getDoctorRecommendationsFromApi(token, payload) {
  return request('/ai/recommend-doctors', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function getSmartDoctorRecommendations({ token, symptoms = '', location = '' }) {
  const fallbackSpecialty = inferSpecialtyFromSymptoms(symptoms);

  try {
    const apiResult = await getDoctorRecommendationsFromApi(token, { symptoms, specialization: fallbackSpecialty });
    const doctors = Array.isArray(apiResult?.data?.doctors) ? apiResult.data.doctors : [];

    if (doctors.length > 0) {
      return {
        source: 'backend-ai',
        inferredSpecialty: apiResult?.data?.inferredSpecialty || fallbackSpecialty,
        doctors,
      };
    }
  } catch (error) {
    // Fallback below
  }

  const unifiedDoctors = await getUnifiedDoctors(token);
  const filtered = (unifiedDoctors || [])
    .filter((doctor) => {
      const specialtyText = String(doctor?.specialtyType || doctor?.specialty || '').toLowerCase();
      const locationText = String(doctor?.location || '').toLowerCase();
      const specialtyMatch =
        specialtyText.includes(fallbackSpecialty.toLowerCase()) ||
        fallbackSpecialty.toLowerCase().includes(specialtyText) ||
        fallbackSpecialty === 'General Medicine';
      const locationMatch = !location || locationText.includes(String(location).toLowerCase()) || locationText.includes('online');
      return specialtyMatch && locationMatch;
    })
    .slice(0, 5)
    .map((doctor) => ({
      id: doctor?._id || doctor?.id,
      name: doctor?.name,
      specialization: doctor?.specialty || doctor?.specialtyType || fallbackSpecialty,
      rating: doctor?.rating || 0,
      consultationFee: doctor?.price || 0,
      location: doctor?.location || 'Available Online',
    }));

  return {
    source: 'local-fallback',
    inferredSpecialty: fallbackSpecialty,
    doctors: filtered,
  };
}

