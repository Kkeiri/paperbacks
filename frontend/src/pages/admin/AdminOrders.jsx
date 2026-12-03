import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate, peso, STATUSES } from '../../api';
import { Stars, StatusBadge } from '../../components/ui';

const COURIERS = ['J&T Express', 'LBC', 'JRS Express', 'Flash Express', 'Ninja Van'];
const UPDATES = ['Arrived at sorting facility', 'In transit', 'Out for delivery', 'Delivery attempted'];

export function Orders() {
  const [orders, setOrders] = useState([]);
  const [msg, setMsg] = useState('');
  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState({ courier: '', tracking_no: '', title: '', description: '' });

  const load = () => api('/orders').then(setOrders);
  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id, status) => {
    try {
      await api(`/orders/${id}/status`, { method: 'PUT', body: { status } });
      setMsg('');
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const toggleEditor = (o) => {
    if (openId === o.id) {
      setOpenId(null);
      return;
    }
    setOpenId(o.id);
    setForm({ courier: o.courier || '', tracking_no: o.tracking_no || '', title: '', description: '' });
  };

  const saveTracking = async (e) => {
    e.preventDefault();
    try {
      await api(`/orders/${openId}/tracking`, { method: 'PUT', body: form });
      setMsg('Tracking saved.');
      setOpenId(null);
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <section>
      <h2 className="section-title">Orders and Delivery</h2>
      <p className="mb-3 text-sm text-gray-600">
        pending (GCash or Bank Transfer) = To Pay &middot; paid, or pending with COD = To Ship &middot;
        shipped = To Receive &middot; delivered = To Review / To Return.
      </p>
      {msg && <p className="mb-2 text-danger">{msg}</p>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th><th>Customer</th><th>Date</th><th>Region</th><th>Payment</th>
              <th>Total</th><th>Delivery Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <Fragment key={o.id}>
                <tr>
                  <td>#{o.id}</td>
                  <td>{o.customer}</td>
                  <td>{fmtDate(o.created_at)}</td>
                  <td>{o.region}</td>
                  <td>{o.payment_method}</td>
                  <td>{peso(o.total)}</td>
                  <td>
                    {o.status === 'cancelled' ? (
                      <StatusBadge status="cancelled" />
                    ) : (
                      <select className="field !mt-0" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>
                      {['pending', 'paid', 'shipped', 'delivered'].map((st) => (
                      <option key={st} value={st}>{st.charAt(0).toUpperCase() + st.slice(1)}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    {o.status !== 'cancelled' && (
                      <button className="btn-light mr-2" onClick={() => toggleEditor(o)}>Tracking</button>
                    )}
                    <Link className="btn-light" to={`/receipt/${o.id}`}>Receipt</Link>
                  </td>
                </tr>

                {openId === o.id && (
                  <tr>
                    <td colSpan="8" className="!bg-sand">
                      <form onSubmit={saveTracking} className="grid gap-x-4 md:grid-cols-2">
                        <label className="label">
                          Courier
                          <input className="field" list="couriers" value={form.courier} onChange={set('courier')} />
                        </label>
                        <label className="label">
                          Tracking number
                          <input className="field" value={form.tracking_no} onChange={set('tracking_no')} />
                        </label>
                        <label className="label">
                          New tracking update (optional)
                          <input className="field" list="updates" value={form.title} onChange={set('title')} />
                        </label>
                        <label className="label">
                          Update details (optional)
                          <input className="field" value={form.description} onChange={set('description')} />
                        </label>
                        <div className="mt-4 flex gap-2 md:col-span-2">
                          <button className="btn" type="submit">Save Tracking</button>
                          <button className="btn-light" type="button" onClick={() => setOpenId(null)}>Close</button>
                        </div>
                      </form>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {!orders.length && <tr><td colSpan="8">No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <datalist id="couriers">{COURIERS.map((c) => <option key={c} value={c} />)}</datalist>
      <datalist id="updates">{UPDATES.map((u) => <option key={u} value={u} />)}</datalist>
    </section>
  );
}

export function Returns() {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');

  const load = () => api('/orders/admin/returns').then(setRows);
  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id, status) => {
    try {
      await api(`/orders/admin/returns/${id}`, { method: 'PUT', body: { status } });
      setMsg('');
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <section>
      <h2 className="section-title">Return Requests</h2>
      {msg && <p className="mb-2 text-danger">{msg}</p>}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Order #</th><th>Customer</th><th>Reason</th><th>Details</th><th>Date</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link className="link" to={`/receipt/${r.order_id}`}>#{r.order_id}</Link>
                </td>
                <td>{r.user_name}</td>
                <td>{r.reason}</td>
                <td>{r.details}</td>
                <td>{fmtDate(r.created_at)}</td>
                <td>
                  <select className="field !mt-0" value={r.status} onChange={(e) => setStatus(r.id, e.target.value)}>
                    {['requested', 'approved', 'rejected', 'completed'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="6">No return requests yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DeliveryReviews() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    api('/orders/admin/delivery-reviews').then(setRows);
  }, []);

  const avg = (key) =>
    rows.length ? (rows.reduce((n, r) => n + r[key], 0) / rows.length).toFixed(1) : '0';

  return (
    <section>
      <h2 className="section-title">Delivery and Book Condition Reviews</h2>
      <p className="mb-3 text-sm">
        Average delivery: <b>{avg('delivery_rating')} / 5</b> &middot; Average book condition:{' '}
        <b>{avg('condition_rating')} / 5</b> &middot; {rows.length} review{rows.length === 1 ? '' : 's'}
      </p>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Order #</th><th>Customer</th><th>Delivery</th><th>Book condition</th><th>Comment</th><th>Date</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>#{r.order_id}</td>
                <td>{r.user_name}</td>
                <td><Stars value={r.delivery_rating} /></td>
                <td><Stars value={r.condition_rating} /></td>
                <td>{r.comment}</td>
                <td>{fmtDate(r.created_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="6">No delivery reviews yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}