import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context';
import { BookCard } from '../components/ui';

export default function Home() {
  const { user, quote } = useAuth();
  const [books, setBooks] = useState([]);

  useEffect(() => {
    api('/books').then(setBooks);
  }, []);

  // only show books that already have a cover on the home page
  const withCover = books.filter((b) => b.cover_url);
  const classics = withCover.filter((b) => b.category_name === 'Classic Literature').slice(0, 4);
  const filipino = withCover.filter((b) => b.category_name === 'Filipino').slice(0, 4);
  const newest = withCover.slice(0, 4);

  return (
    <>
      <section>
        <h2 className="section-title">Welcome back, {user.name}!</h2>
        <p>
          Browse by category, read what other readers say, and order your next book. We deliver
          nationwide.
        </p>

        {quote && (
          <blockquote className="mt-5 rounded-r-lg border-l-4 border-brand bg-white/60 px-5 py-4">
            <p className="italic">&ldquo;{quote.text}&rdquo;</p>
            <footer className="mt-2 text-sm font-bold text-brand">&mdash; {quote.author}</footer>
          </blockquote>
        )}
      </section>

      {classics.length > 0 && (
        <section>
          <h2 className="section-title">Classic Highlights</h2>
          <p className="mb-4 text-sm text-gray-600">Timeless stories every reader should know.</p>
          <div className="book-grid">
            {classics.map((b) => <BookCard key={b.id} book={b} />)}
          </div>
        </section>
      )}

      {filipino.length > 0 && (
        <section>
          <h2 className="section-title">Filipino Spotlight</h2>
          <p className="mb-4 text-sm text-gray-600">
            Stories and voices from Filipino authors, rooted in our history and culture.
          </p>
          <div className="book-grid">
            {filipino.map((b) => <BookCard key={b.id} book={b} />)}
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title">New Arrivals</h2>
        <p className="mb-4 text-sm text-gray-600">
          Fresh additions to our shelves. Be the first to read them.
        </p>
        <div className="book-grid">
          {newest.map((b) => <BookCard key={b.id} book={b} />)}
        </div>
        <Link to="/shop" className="btn">View All Books</Link>
      </section>
    </>
  );
}