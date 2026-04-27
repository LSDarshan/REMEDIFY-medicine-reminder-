async function jsonFetch(path, options) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return await res.json();
}

export async function serverHealth() {
  return await jsonFetch('/api/health');
}

export async function getProfile() {
  return await jsonFetch('/api/profile');
}

export async function setProfilePhone(phone) {
  return await jsonFetch('/api/profile', { method: 'POST', body: JSON.stringify({ phone }) });
}

export async function replaceMedicines(medicines) {
  return await jsonFetch('/api/medicines/replace', {
    method: 'POST',
    body: JSON.stringify({ medicines }),
  });
}

