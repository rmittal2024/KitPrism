export const money = amount => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(amount);

export async function api(path, options = {}) {
  const { method = 'GET', body } = options;
  const response = await fetch('/api' + path, {
    method,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (response.status === 204) return null;
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Could not reach the KitPrism API. Check that the backend is running.');
  }
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || 'Request failed.'), { status: response.status });
  return data;
}

export function readCart() {
  try {
    const entries = JSON.parse(localStorage.getItem('kitprism-cart') || '[]');
    return Array.isArray(entries)
      ? entries.filter(item => typeof item?.id === 'string' && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 10)
      : [];
  } catch {
    return [];
  }
}
