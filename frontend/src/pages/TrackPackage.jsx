import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmtDate, peso } from '../api';
import { Cover } from '../components/ui';
import { stamp } from '../orderTabs';

const day = (s) =>
  new Date(`${s}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });

export default function TrackPackage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api(`/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="text-danger">{error}</p>;
  if (!order) return <p>Loading...</p>;

  const events = showAll ? order.tracking : order.tracking.slice(0, 2);
  const cod =
    order.payment_method === 'Cash on Delivery' && !['delivered', 'cancelled'].includes(order.status);
  const delivered = order.status === 'delivered';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.tracking_no);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* copy is not available in this browser */
    }
  };

  return (
    <section>
      <Link to="/orders?tab=receive" className="link text-sm">&larr; Back to My Orders</Link>
      <h2 className="section-title mt-3">Track Package</h2>

      <div className="mb-4 rounded-xl border border-line bg-white p-5">
        <p className="text-lg font-bold">
          {delivered ? 'Delivered on: ' : 'Estimated delivery: '}
          <span className="text-success">
            {delivered && order.delivered_at
              ? fmtDate(order.delivered_at)
              : order.est_from && order.est_to
              ? `${day(order.est_from)} - ${day(order.est_to)}`
              : 'available once your order ships'}
          </span>
        </p>

        {cod && (
          <p className="mt-2 flex items-center gap-2">
            <span className="rounded bg-success px-1.5 py-0.5 text-xs font-bold text-white">COD</span>
            Please prepare {peso(order.total)} in cash
          </p>
        )}

        <hr className="my-4 border-line" />

        <p className="font-bold">{order.courier || 'Courier will be assigned when your order ships'}</p>
        {order.tracking_no ? (
          <p className="mt-1">
            {order.tracking_no}
            <button type="button" onClick={copy} className="link ml-3 text-sm">
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </p>
        ) : (
          <p className="mt-1 text-sm text-gray-600">Your tracking number will appear once your order ships.</p>
        )}
      </div>

      <div className="mb-4 rounded-xl border border-line bg-white p-5">
        {order.tracking.length ? (
          events.map((e, i) => (
            <div key={i} className="grid grid-cols-[100px_24px_1fr] gap-x-2">
              <div className="text-sm text-gray-600">{stamp(e.created_at)}</div>
              <div className="flex flex-col items-center">
                <span className={`mt-1.5 h-3 w-3 rounded-full ${i === 0 ? 'bg-success' : 'bg-gray-300'}`} />
                <span className="w-px flex-1 bg-gray-300" />
              </div>
              <div className="pb-5">
                <p className={i === 0 ? 'font-bold' : 'text-gray-600'}>{e.title}</p>
                {e.description && <p className="text-sm text-gray-600">{e.description}</p>}
              </div>
            </div>
          ))
        ) : (
          <p>No updates yet.</p>
        )}

        {order.tracking.length > 2 && (
          <button className="btn-light mt-2 w-full" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      <div className="mb-4 rounded-xl border border-line bg-white p-5">
        <p className="mb-2 font-bold">
          {order.items.length} item{order.items.length > 1 ? 's' : ''}
        </p>
        <div className="divide-y divide-line">
          {order.items.map((i) => (
            <div key={i.id} className="flex items-center gap-3 py-3">
              <Cover book={{ cover_url: i.cover_url, title: i.title }} className="book-cover !mx-0 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{i.title}</p>
                <p className="text-sm text-gray-600">x{i.quantity}</p>
              </div>
              <p className="font-bold">{peso(i.price)}</p>
            </div>
          ))}
        </div>
      </div>

      <Link to={`/receipt/${order.id}`} className="btn-light">View Receipt</Link>
    </section>
  );
}