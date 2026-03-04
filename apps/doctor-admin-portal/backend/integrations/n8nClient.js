const DEFAULT_TIMEOUT_MS = 5000;

function getWebhookUrl() {
  return process.env.N8N_WEBHOOK_URL || '';
}

export async function publishN8nEvent(eventType, payload = {}) {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    return { delivered: false, skipped: true };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: 'doctor-master-backend',
        eventType,
        createdAt: new Date().toISOString(),
        payload,
      }),
      signal: controller.signal,
    });

    return {
      delivered: response.ok,
      skipped: false,
      status: response.status,
    };
  } catch (error) {
    return {
      delivered: false,
      skipped: false,
      error: error.message,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
