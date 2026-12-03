export const RETURN_DAYS = 7;

export const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pay', label: 'To Pay' },
  { key: 'ship', label: 'To Ship' },
  { key: 'receive', label: 'To Receive' },
  { key: 'review', label: 'To Review' },
  { key: 'return', label: 'To Return' },
];

// Delivered order that can still be returned (7 days, no request yet)
export const canReturn = (o) => {
  if (o.status !== 'delivered' || o.return_status) return false;
  const since = new Date(o.delivered_at || o.created_at).getTime();
  return Date.now() - since <= RETURN_DAYS * 24 * 60 * 60 * 1000;
};

// Which stage an order is in
export function tabOf(o) {
  if (o.status === 'cancelled') return 'cancelled';
  if (o.return_status) return 'return';
  if (o.status === 'delivered') return o.has_review ? 'completed' : 'review';
  if (o.status === 'shipped') return 'receive';
  if (o.status === 'paid' || (o.status === 'pending' && o.payment_method === 'Cash on Delivery')) {
    return 'ship';
  }
  return 'pay';
}

export function inTab(o, key) {
  if (key === 'all') return true;
  if (key === 'return') return !!o.return_status || canReturn(o);
  return tabOf(o) === key;
}

const RETURN_LABEL = {
  requested: 'Return requested',
  approved: 'Return approved',
  rejected: 'Return rejected',
  completed: 'Returned',
};

export function statusLabel(o) {
  if (o.status === 'cancelled') return 'Cancelled';
  if (o.return_status) return RETURN_LABEL[o.return_status];
  switch (tabOf(o)) {
    case 'pay': return 'To pay';
    case 'ship': return 'To ship';
    case 'receive': return 'In transit';
    default: return 'Delivered';
  }
}

export const stamp = (d) =>
  new Date(d).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });