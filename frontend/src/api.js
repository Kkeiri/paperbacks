const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + '/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && token && !path.startsWith('/auth')) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/welcome';
  }
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const peso = (n) =>
  '₱' + Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 });

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-PH', { dateStyle: 'medium' });

export const SHIPPING = { 'Metro Manila': 60, Luzon: 100, Visayas: 150, Mindanao: 150 };
export const PAYMENTS = ['Cash on Delivery', 'GCash', 'Bank Transfer'];
export const STATUSES = ['Pending', 'Paid', 'Shipped', 'Delivered', 'Cancelled'];