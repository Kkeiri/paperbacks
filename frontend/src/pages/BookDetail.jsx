import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, fmtDate, peso } from '../api';
import { toCartItem, useAuth, useCart } from '../context';
import { Cover, Stars } from '../components/ui';

export default function BookDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState({ rating: 5, comment: '' });
  const [msg, setMsg] = useState('');
  const [added, setAdded] = useState(false);

  const load = () => {
    api(`/books/${id}`).then(setBook);
    api(`/reviews/book/${id}`).then(setReviews);
  };
  useEffect(() => {
    load();
  }, [id]);

  if (!book) return <p>Loading...</p>;
  const out = book.stock < 1;

  const add = () => {
    addToCart(book, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api(`/reviews/book/${id}`, {
        method: 'POST',
        body: { rating: Number(form.rating), comment: form.comment },
      });
      setForm({ rating: 5, comment: '' });
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const deleteReview = async (reviewId) => {
    if (!window.confirm('Delete your review?')) return;
    await api(`/reviews/${reviewId}`, { method: 'DELETE' });
    load();
  };

  return (
    <>
      <section>
        <h2 className="section-title">About the Book</h2>
        <div className="grid md:grid-cols-[180px_1fr] gap-5">
          <Cover book={book} className="cover-lg !w-40" />
          <div>
            <h3 className="text-2xl font-bold text-brand">{book.title}</h3>
            <p className="mb-2">
              by {book.author_name} &middot; {book.category_name || 'Uncategorized'}
            </p>
            <p className="mb-2">
              <Stars value={book.avg_rating} /> {book.avg_rating || 'No ratings yet'} ({book.review_count} reviews)
            </p>
            <p className="mb-3">{book.description}</p>
            <p className="text-xl font-bold mb-1">{peso(book.price)}</p>
            <p className="text-sm mb-3">{out ? 'Out of stock' : `${book.stock} in stock`}</p>

            {!out && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max={book.stock}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(Number(e.target.value) || 1, book.stock)))}
                  className="field !w-20 !mt-0"
                />
                <button className="btn-light" onClick={add}>{added ? 'Added!' : 'Add to Cart'}</button>
                <button
                  className="btn"
                  onClick={() => navigate('/checkout', { state: { items: [toCartItem(book, qty)] } })}
                >
                  Buy Now
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section>
        <h2 className="section-title">Book Reviews</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Reader</th><th>Rating</th><th>Comment</th><th>Date</th><th></th></tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td>{r.user_name}</td>
                  <td><Stars value={r.rating} /></td>
                  <td>{r.comment}</td>
                  <td>{fmtDate(r.created_at)}</td>
                  <td>
                    {r.user_id === user.id && (
                      <button className="btn-danger" onClick={() => deleteReview(r.id)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
              {!reviews.length && <tr><td colSpan="5">No reviews yet. Be the first!</td></tr>}
            </tbody>
          </table>
        </div>

        <form onSubmit={submitReview} className="bg-white border border-line rounded-lg p-4">
          <h3 className="font-bold text-brand">Write a Review</h3>
          <p className="text-sm">Posting again will update your earlier review.</p>
          <label className="label">
            Rating
            <select className="field" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>
              ))}
            </select>
          </label>
          <label className="label">
            Comment
            <textarea className="field" rows={3} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
          </label>
          <button className="btn mt-3" type="submit">Submit Review</button>
          {msg && <span className="text-danger text-sm ml-3">{msg}</span>}
        </form>
      </section>
    </>
  );
}