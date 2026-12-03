import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { peso } from '../api';
import { toCartItem, useCart } from '../context';

export function Stars({ value = 0 }) {
  const n = Math.round(Number(value) || 0);
  return (
    <span className="text-brand" title={`${value || 0} / 5`}>
      {'★'.repeat(n)}
      {'☆'.repeat(5 - n)}
    </span>
  );
}

export function Cover({ book, className = 'book-cover' }) {
  if (book.cover_url) {
    return <img className={className} src={book.cover_url} alt={`${book.title} cover`} />;
  }
  return (
    <div className={`${className} bg-tint text-brand text-xs p-2 flex items-center justify-center text-center`}>
      {book.title}
    </div>
  );
}

const STATUS_STYLE = {
  pending: 'bg-tint text-ink',
  paid: 'bg-sand text-brand',
  shipped: 'bg-brand-light text-white',
  delivered: 'bg-success text-white',
  cancelled: 'bg-danger text-white',
};

export const StatusBadge = ({ status }) => (
  <span className={`px-2 py-0.5 rounded-full text-xs capitalize ${STATUS_STYLE[status] || ''}`}>
    {status}
  </span>
);

export const Stat = ({ label, value }) => (
  <div className="stat-card">
    <div className="text-2xl font-bold text-brand">{value}</div>
    <div className="text-sm">{label}</div>
  </div>
);

export function BookCard({ book }) {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);
  const out = book.stock < 1;

  const add = () => {
    addToCart(book);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className="book-card">
      <Link to={`/book/${book.id}`}>
        <Cover book={book} className="cover-lg" />
      </Link>
      <Link to={`/book/${book.id}`} className="font-bold mt-2 text-brand hover:underline">
        {book.title}
      </Link>
      <p className="text-sm">{book.author_name}</p>
      <p className="text-sm">
        <Stars value={book.avg_rating} /> ({book.review_count})
      </p>

      {/* price + buttons pinned to the bottom so every card lines up */}
      <div className="mt-auto pt-2 flex flex-col items-center">
        <p className="font-bold my-1">{peso(book.price)}</p>
        {out ? (
          <p className="text-danger text-sm">Out of stock</p>
        ) : (
          <div className="flex gap-2 flex-wrap justify-center">
            <button className="btn-light" onClick={add}>
              {added ? 'Added!' : 'Add to Cart'}
            </button>
            <button
              className="btn"
              onClick={() => navigate('/checkout', { state: { items: [toCartItem(book)] } })}
            >
              Buy Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}