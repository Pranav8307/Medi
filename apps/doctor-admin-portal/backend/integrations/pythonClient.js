const DEFAULT_TIMEOUT_MS = 5000;

function getBaseUrl() {
  return (process.env.PYTHON_AI_URL || '').replace(/\/$/, '');
}

export async function generateDoctorRegistrationInsight(payload) {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    return null;
  }

  const summaryText = [
    `New doctor registration: ${payload?.name || 'Unknown doctor'}.`,
    `Specialization: ${payload?.specialization || 'Unknown'}.`,
    `Experience: ${payload?.experience || 0} years.`,
    `Consultation fee: ${payload?.consultationFee || 0}.`,
    payload?.qualifications?.length
      ? `Qualifications: ${payload.qualifications.join(', ')}.`
      : 'Qualifications: not provided.',
  ].join(' ');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/triage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: summaryText }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data || null;
  } catch (error) {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
