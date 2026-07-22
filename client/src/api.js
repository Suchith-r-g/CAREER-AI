const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error || 'Request failed';
    throw new Error(message);
  }

  return payload;
}

export function sendCareerMessage(message, profile) {
  return request('/api/career/chat', {
    method: 'POST',
    body: JSON.stringify({ message, profile })
  });
}

export function generateRoadmap(profile) {
  return request('/api/career/roadmap', {
    method: 'POST',
    body: JSON.stringify({ profile })
  });
}
