
const API = import.meta.env.VITE_API_URL || 'http://localhost:3002';

export async function api(path, data, method = data ? 'POST' : 'GET') {
  const response = await fetch(`${API}/api/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
    credentials: 'include'
  });

  const result = await response.json();

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('account')) {
      location.replace('#login');
    }
    throw new Error(result.message);
  }

  return result;
}

export const money = price => (price / 1000).toFixed(3) + ' OMR';
