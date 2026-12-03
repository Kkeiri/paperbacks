import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, PAYMENTS, peso, SHIPPING } from '../api';
import { useAuth, useCart } from '../context';

export default function Checkout() {
  const { state } = useLocation();
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const fromCart = !state?.items;
  const items = state?.items || cart;

  const [form, setForm] = useState({
    phone: '',
    address: '',
    region: 'Metro Manila',
    payment_method: 'Cash on Delivery',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/users/me').then((u) =>
      setForm((f) => ({ ...f, phone: u.phone || '', address: u.address || '' }))
    );
  }, []);

  if (!items.length) {
    return (
      <section>
        <h2 className="section-title">Checkout</h2>
        <p className="mb-4">Nothing to check out yet.</p>
        <Link to="/shop" className="btn">Browse Books</Link>
      </section>
    );
  }

  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const fee = SHIPPING[form.region];
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const placeOrder = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api('/orders', {
        method: 'POST',
        body: {
          shipping_address: form.address,
          phone: form.phone,
          region: form.region,
          payment_method: form.payment_method,
          items: items.map((i) => ({ book_id: i.book_id, quantity: i.quantity })),
        },
      });
      if (fromCart) clearCart();
      navigate(`/receipt/${res.order_id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <section>
      <h2 className="section-title">Order Summary</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Title</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.book_id}>
                <td>{i.title}</td>
                <td>{i.quantity}</td>
                <td>{peso(i.price)}</td>
                <td>{peso(i.price * i.quantity)}</td>
              </tr>
            ))}
            <tr><td colSpan="3" className="cell-right">Subtotal</td><td>{peso(subtotal)}</td></tr>
            <tr><td colSpan="3" className="cell-right">Delivery Fee ({form.region})</td><td>{peso(fee)}</td></tr>
            <tr className="grand-total">
              <td colSpan="3" className="cell-right"><b>Grand Total</b></td>
              <td><b>{peso(subtotal + fee)}</b></td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 className="section-title">Delivery Details</h2>
      <form onSubmit={placeOrder} className="bg-white border border-line rounded-lg p-4 grid gap-x-4 md:grid-cols-2">
        <p className="md:col-span-2 text-sm">
          Customer: <b>{user.name}</b> &middot; {user.email}
        </p>
        <label className="label">
          Contact Number
          <input className="field" required value={form.phone} onChange={set('phone')} />
        </label>
        <label className="label">
          Delivery Region (nationwide, 2-5 business days)
          <select className="field" value={form.region} onChange={set('region')}>
            {Object.keys(SHIPPING).map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="label md:col-span-2">
          Complete Delivery Address
          <textarea className="field" rows={3} required value={form.address} onChange={set('address')} placeholder="House no., street, barangay, city, province, ZIP" />
        </label>
        <label className="label">
          Payment Method
          <select className="field" value={form.payment_method} onChange={set('payment_method')}>
            {PAYMENTS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <div className="md:col-span-2 mt-4 flex items-center gap-3">
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Placing order...' : 'Place Order'}
          </button>
          {error && <span className="text-danger text-sm">{error}</span>}
        </div>
      </form>
    </section>
  );
}