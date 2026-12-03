import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, fmtDate, peso } from '../api';
import { Cover } from '../components/ui';
import { TABS, canReturn, inTab, stamp, statusLabel, tabOf } from '../orderTabs';

const RETURN_REASONS = [
  'Damaged book',
  'Wrong book received',
  'Missing or misprinted pages',
  'Book not as described',
  'Other',
];

function StarPicker({ value, onChange }) {
  return (
    <div className="flex gap-1 text-3xl text-brand">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          className="leading-none hover:scale-110"
        >
          {n <= value ? '★' : '☆'}
        </button>
      ))}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-cream p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-xl font-bold text-brand">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-2xl leading-none text-gray-500 hover:text-ink"
          >
            &times;
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Delivery and book condition review (different from the story review on each book page)
function ReviewForm({ order, onDone }) {
  const [delivery, setDelivery] = useState(0);
  const [condition, setCondition] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!delivery || !condition) {
      setError('Please rate both the delivery and the books.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api(`/orders/${order.id}/delivery-review`, {
        method: 'POST',
        body: { delivery_rating: delivery, condition_rating: condition, comment },
      });
      onDone('Thank you! Your delivery review was saved.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <p className="text-sm text-gray-600">
        Order #{order.id}. This review is about the delivery and the physical books. To review the
        story itself, open the book page.
      </p>

      <p className="label font-semibold">Delivery performance</p>
      <p className="mb-1 text-xs text-gray-500">Speed, courier handling and packaging</p>
      <StarPicker value={delivery} onChange={setDelivery} />

      <p className="label font-semibold">Physical appearance of the books</p>
      <p className="mb-1 text-xs text-gray-500">Cover, pages and overall condition</p>
      <StarPicker value={condition} onChange={setCondition} />

      <label className="label">
        Comment (optional)
        <textarea
          className="field"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </label>

      <div className="mt-4 flex items-center gap-3">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Submit Review'}
        </button>
        {error && <span className="text-sm text-danger">{error}</span>}
      </div>
    </form>
  );
}

function ReturnForm({ order, onDone }) {
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/orders/${order.id}/return`, { method: 'POST', body: { reason, details } });
      onDone('Return request sent. We will review it soon.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <p className="text-sm text-gray-600">
        Order #{order.id}. Returns are accepted within 7 days of delivery.
      </p>
      <label className="label">
        Reason
        <select className="field" value={reason} onChange={(e) => setReason(e.target.value)}>
          {RETURN_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label className="label">
        Details (optional)
        <textarea
          className="field"
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </label>
      <div className="mt-4 flex items-center gap-3">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Sending...' : 'Send Request'}
        </button>
        {error && <span className="text-sm text-danger">{error}</span>}
      </div>
    </form>
  );
}

function OrderCard({ order, onCancel, onReview, onReturn }) {
  const tab = tabOf(order);
  const canCancel = tab === 'pay' || tab === 'ship';
  const items = order.items || [];

  return (
    <article className="mb-4 rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">
          Order #{order.id}{' '}
          <span className="text-sm font-normal text-gray-600">&middot; {fmtDate(order.created_at)}</span>
        </p>
        <p className="font-bold text-brand">{statusLabel(order)}</p>
      </div>

      {tab === 'receive' && (
        <Link
          to={`/orders/${order.id}/track`}
          className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-sand p-4 hover:bg-tint"
        >
          <div>
            <p className="font-bold">
              {order.latest ? `${stamp(order.latest.created_at)} ${order.latest.title}` : 'Your package is on the way'}
            </p>
            {order.latest?.description && (
              <p className="text-sm text-gray-600">{order.latest.description}</p>
            )}
          </div>
          <span className="text-2xl text-gray-500">&rsaquo;</span>
        </Link>
      )}

      <div className="mt-3 divide-y divide-line">
        {items.map((i, idx) => (
          <div key={idx} className="flex items-center gap-3 py-3">
            <Cover book={{ cover_url: i.cover_url, title: i.title }} className="book-cover !mx-0 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{i.title}</p>
              <p className="text-sm text-gray-600">x{i.quantity}</p>
            </div>
            <p className="font-bold">{peso(i.price)}</p>
          </div>
        ))}
      </div>

      <p className="mt-2 text-right">
        Total: <b className="text-lg">{peso(order.total)}</b>
      </p>
      {tab === 'pay' && (
        <p className="mt-1 text-right text-sm text-gray-600">
          Waiting for your {order.payment_method} payment to be confirmed.
        </p>
      )}
      {order.return_status && (
        <p className="mt-1 text-right text-sm text-gray-600">Return request: {order.return_status}</p>
      )}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {canCancel && (
          <button className="btn-light" onClick={() => onCancel(order)}>Cancel order</button>
        )}
        {tab === 'receive' && (
          <Link to={`/orders/${order.id}/track`} className="btn">Track package</Link>
        )}
        {order.status === 'delivered' && !order.has_review && (
          <button className="btn" onClick={() => onReview(order)}>Rate delivery &amp; books</button>
        )}
        {order.status === 'delivered' && order.has_review && (
          <span className="self-center text-sm text-success">Delivery reviewed</span>
        )}
        {canReturn(order) && (
          <button className="btn-light" onClick={() => onReturn(order)}>Request return</button>
        )}
        <Link to={`/receipt/${order.id}`} className="btn-light">Receipt</Link>
      </div>
    </article>
  );
}

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab = TABS.some((t) => t.key === requested) ? requested : 'all';

  const [orders, setOrders] = useState(null);
  const [modal, setModal] = useState(null);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const load = () =>
    api('/orders/mine')
      .then(setOrders)
      .catch((e) => setMsg({ text: e.message, type: 'error' }));

  useEffect(() => {
    load();
  }, []);

  const cancel = async (o) => {
    if (!window.confirm(`Cancel order #${o.id}?`)) return;
    try {
      await api(`/orders/${o.id}/cancel`, { method: 'PUT' });
      setMsg({ text: 'Order cancelled.', type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.message, type: 'error' });
    }
  };

  const finish = (text, goTab) => {
    setModal(null);
    setMsg({ text, type: 'success' });
    if (goTab) setParams({ tab: goTab });
    load();
  };

  if (!orders) return <p>Loading...</p>;

  const shown = orders.filter((o) => inTab(o, tab));
  const count = (key) => orders.filter((o) => inTab(o, key)).length;

  return (
    <section>
      <h2 className="section-title">My Orders</h2>

      <div className="auth-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setParams(t.key === 'all' ? {} : { tab: t.key })}
          >
            {t.label}
            {t.key !== 'all' && ` (${count(t.key)})`}
          </button>
        ))}
      </div>

      {msg.text && (
        <p className={`mb-3 ${msg.type === 'error' ? 'text-danger' : 'text-success'}`}>{msg.text}</p>
      )}

      {shown.length ? (
        shown.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            onCancel={cancel}
            onReview={(order) => setModal({ type: 'review', order })}
            onReturn={(order) => setModal({ type: 'return', order })}
          />
        ))
      ) : (
        <>
          <p className="mb-4">No orders here yet.</p>
          <Link to="/shop" className="btn">Start Shopping</Link>
        </>
      )}

      {modal?.type === 'review' && (
        <Modal title="Rate your delivery and books" onClose={() => setModal(null)}>
          <ReviewForm order={modal.order} onDone={(text) => finish(text)} />
        </Modal>
      )}
      {modal?.type === 'return' && (
        <Modal title="Request a return" onClose={() => setModal(null)}>
          <ReturnForm order={modal.order} onDone={(text) => finish(text, 'return')} />
        </Modal>
      )}
    </section>
  );
}