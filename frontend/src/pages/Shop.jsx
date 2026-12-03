import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { BookCard } from '../components/ui';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const [search, setSearch] = useState('');
  const [cats, setCats] = useState([]);
  const [books, setBooks] = useState([]);

  const trackRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    api('/categories').then(setCats);
  }, []);

  useEffect(() => {
    const q = new URLSearchParams();
    if (category) q.set('category', category);
    if (search) q.set('search', search);
    api(`/books?${q}`).then(setBooks);
  }, [category, search]);

  // show/hide arrows depending on scroll position
  const updateArrows = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [cats]);

  // keep the active tab visible
  useEffect(() => {
    trackRef.current
      ?.querySelector('.cat-tab.active')
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [category, cats]);

  const scrollTabs = (dir) =>
    trackRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });

  const pick = (id) => setParams(id ? { category: id } : {});

  return (
    <section>
      <h2 className="section-title">Our Book Catalog</h2>

      <div className="cat-bar">
        <button
          type="button"
          className="cat-arrow"
          onClick={() => scrollTabs(-1)}
          disabled={!canLeft}
          aria-label="Scroll categories left"
        >
          &#8249;
        </button>

        <div className="cat-track" ref={trackRef} onScroll={updateArrows}>
          <button className={`cat-tab ${!category ? 'active' : ''}`} onClick={() => pick('')}>
            All
          </button>
          {cats.map((c) => (
            <button
              key={c.id}
              className={`cat-tab ${String(c.id) === category ? 'active' : ''}`}
              onClick={() => pick(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="cat-arrow"
          onClick={() => scrollTabs(1)}
          disabled={!canRight}
          aria-label="Scroll categories right"
        >
          &#8250;
        </button>
      </div>

      <input
        className="field mb-4"
        placeholder="Search by title or author..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {books.length ? (
        <div className="book-grid">
          {books.map((b) => <BookCard key={b.id} book={b} />)}
        </div>
      ) : (
        <p>No books found.</p>
      )}
    </section>
  );
}