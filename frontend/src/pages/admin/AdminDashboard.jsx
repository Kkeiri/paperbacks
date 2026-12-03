import { useEffect, useState } from 'react';
import { api, fmtDate, peso } from '../../api';
import { Stars, Stat } from '../../components/ui';
import { PasswordCard } from '../../components/PasswordUI';
import { Authors, Books, Categories } from './AdminManage';
import { DeliveryReviews, Orders, Returns } from './AdminOrders';

const TABS = ['Summary', 'Books', 'Categories', 'Authors', 'Orders', 'Returns', 'Reviews', 'Customers', 'Account'];
const DELIVERY_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('Summary');
  return (
    <>
      <h2 className="section-title">Admin Dashboard</h2>
      <div className="auth-tabs">
        {TABS.map((t) => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Summary' && <Summary />}
      {tab === 'Books' && <Books />}
      {tab === 'Categories' && <Categories />}
      {tab === 'Authors' && <Authors />}
      {tab === 'Orders' && <Orders />}
      {tab === 'Returns' && <Returns />}
      {tab === 'Reviews' && <Reviews />}
      {tab === 'Customers' && <Customers />}
      {tab === 'Account' && (
        <section>
          <h2 className="section-title">My Account</h2>
          <PasswordCard full />
        </section>
      )}
    </>
  );
}

function Summary() {
  const [s, setS] = useState(null);
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    api('/admin/summary').then(setS);
    api('/orders')
      .then((rows) => setOrders(Array.isArray(rows) ? rows : []))
      .catch(() => setOrders([]));
  }, []);

  if (!s || orders === null) return <p>Loading...</p>;

  const statusCount = Object.fromEntries(DELIVERY_STATUSES.map((st) => [st, 0]));
  orders.forEach((o) => {
    const st = String(o.status || '').toLowerCase();
    if (st in statusCount) statusCount[st] += 1;
  });
  statusCount.paid = statusCount.paid + statusCount.shipped + statusCount.delivered;

  const dist = Object.fromEntries(s.reviews.distribution.map((d) => [d.rating, d.count]));

  return (
    <>
      <section>
        <h2 className="section-title">Sales Summary</h2>
        <div className="stat-row">
          <Stat label="Total Sales" value={peso(s.sales.revenue)} />
          <Stat label="Orders (not cancelled)" value={s.sales.orders} />
          <Stat label="Books Sold" value={s.sales.books_sold} />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Top Selling Book</th><th>Sold</th><th>Sales</th></tr></thead>
              <tbody>
                {s.sales.topBooks.map((b) => (
                  <tr key={b.title}><td>{b.title}</td><td>{b.sold}</td><td>{peso(b.revenue)}</td></tr>
                ))}
                {!s.sales.topBooks.length && <tr><td colSpan="3">No sales yet.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Category</th><th>Sales</th></tr></thead>
              <tbody>
                {s.sales.byCategory.map((c) => (
                  <tr key={c.category}><td>{c.category}</td><td>{peso(c.revenue)}</td></tr>
                ))}
                {!s.sales.byCategory.length && <tr><td colSpan="2">No sales yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section>
        <h2 className="section-title">Stock Summary</h2>
        <div className="stat-row">
          <Stat label="Book Titles" value={s.stock.titles} />
          <Stat label="Units in Stock" value={s.stock.units} />
          <Stat label="Low Stock (1-5)" value={s.stock.low} />
          <Stat label="Out of Stock" value={s.stock.out_of_stock} />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Needs Restocking</th><th>Stock Left</th></tr></thead>
            <tbody>
              {s.stock.lowStock.map((b) => (
                <tr key={b.id}><td>{b.title}</td><td>{b.stock}</td></tr>
              ))}
              {!s.stock.lowStock.length && <tr><td colSpan="2">All books are well stocked.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="section-title">Delivery Summary</h2>
        <div className="stat-row !grid-cols-2 md:!grid-cols-5">
          {DELIVERY_STATUSES.map((st) => (
            <Stat key={st} label={st[0].toUpperCase() + st.slice(1)} value={statusCount[st]} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">Book Review Summary</h2>
        <div className="stat-row">
          <Stat label="Total Reviews" value={s.reviews.total} />
          <Stat label="Average Rating" value={`${s.reviews.average} / 5`} />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Rating</th><th>Reviews</th></tr></thead>
              <tbody>
                {[5, 4, 3, 2, 1].map((n) => (
                  <tr key={n}><td><Stars value={n} /></td><td>{dist[n] || 0}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Top Rated Book</th><th>Avg</th><th>Reviews</th></tr></thead>
              <tbody>
                {s.reviews.topRated.map((b) => (
                  <tr key={b.title}><td>{b.title}</td><td>{b.average}</td><td>{b.count}</td></tr>
                ))}
                {!s.reviews.topRated.length && <tr><td colSpan="3">No reviews yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const load = () => api('/admin/reviews').then(setReviews);
  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    await api(`/reviews/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <>
      <section>
        <h2 className="section-title">Story Reviews</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Book</th><th>Reader</th><th>Rating</th><th>Comment</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td>{r.title}</td>
                  <td>{r.user_name}</td>
                  <td><Stars value={r.rating} /></td>
                  <td>{r.comment}</td>
                  <td>{fmtDate(r.created_at)}</td>
                  <td><button className="btn-danger" onClick={() => remove(r.id)}>Delete</button></td>
                </tr>
              ))}
              {!reviews.length && <tr><td colSpan="6">No reviews yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <DeliveryReviews />
    </>
  );
}

function Customers() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    api('/admin/customers').then(setRows);
  }, []);

  return (
    <section>
      <h2 className="section-title">Customers</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th>Joined</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.phone}</td>
                <td>{c.address}</td>
                <td>{fmtDate(c.created_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="5">No customers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}