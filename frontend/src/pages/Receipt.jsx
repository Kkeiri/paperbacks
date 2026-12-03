import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmtDate, peso } from '../api';
import { useAuth } from '../context';
import { StatusBadge } from '../components/ui';

export default function Receipt() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="text-danger">{error}</p>;
  if (!order) return <p>Loading...</p>;

  const subtotal = order.items.reduce((n, i) => n + i.price * i.quantity, 0);

  return (
    <section>
      <h2 className="section-title">Receipt #{order.id}</h2>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Title</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id}>
                <td>{i.title}</td>
                <td>{i.quantity}</td>
                <td>{peso(i.price)}</td>
                <td>{peso(i.price * i.quantity)}</td>
              </tr>
            ))}
            <tr><td colSpan="3" className="cell-right">Subtotal</td><td>{peso(subtotal)}</td></tr>
            <tr><td colSpan="3" className="cell-right">Delivery Fee ({order.region})</td><td>{peso(order.shipping_fee)}</td></tr>
            <tr className="grand-total">
              <td colSpan="3" className="cell-right"><b>Grand Total</b></td>
              <td><b>{peso(order.total)}</b></td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 className="section-title">Customer and Delivery Information</h2>
      <div className="table-wrap">
        <table className="data-table">
          <tbody>
            <tr><td>Order Date</td><td>{fmtDate(order.created_at)}</td></tr>
            <tr><td>Customer Name</td><td>{order.customer}</td></tr>
            <tr><td>Email</td><td>{order.email}</td></tr>
            <tr><td>Contact Number</td><td>{order.phone}</td></tr>
            <tr><td>Delivery Address</td><td>{order.shipping_address}</td></tr>
            <tr><td>Region</td><td>{order.region} (2-5 business days nationwide)</td></tr>
            <tr><td>Payment Method</td><td>{order.payment_method}</td></tr>
            <tr><td>Delivery Status</td><td><StatusBadge status={order.status} /></td></tr>
          </tbody>
        </table>
      </div>

      <p className="mb-4"><b>Thank you for shopping with Paperbacks!</b></p>
      <div className="flex gap-2 no-print">
        <button className="btn" onClick={() => window.print()}>Print Receipt</button>
        {user.role === 'admin' ? (
          <Link to="/admin" className="btn-light">Back to Dashboard</Link>
        ) : (
          <Link to="/orders" className="btn-light">All My Orders</Link>
        )}
      </div>
    </section>
  );
}