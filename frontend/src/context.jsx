import { createContext, useContext, useEffect, useState } from 'react';
import quotes from './quotes';

const AuthCtx = createContext(null);
const CartCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);
export const useCart = () => useContext(CartCtx);

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const pickQuote = () => quotes[Math.floor(Math.random() * quotes.length)];

export const toCartItem = (book, quantity = 1) => ({
  book_id: book.id,
  title: book.title,
  price: Number(book.price),
  cover_url: book.cover_url,
  stock: book.stock,
  quantity,
});

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => read('user', null));
  const [cart, setCart] = useState(() => read('cart', []));
  const [quote, setQuote] = useState(() => {
    const saved = read('quote', null);
    if (saved) return saved;
    const q = pickQuote();
    localStorage.setItem('quote', JSON.stringify(q));
    return q;
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const login = (token, u) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);

    // a new random quote every time someone logs in
    const q = pickQuote();
    localStorage.setItem('quote', JSON.stringify(q));
    setQuote(q);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('quote');
    setUser(null);
    setCart([]);
  };

  const updateUser = (patch) => {
    const u = { ...user, ...patch };
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  const addToCart = (book, qty = 1) =>
    setCart((c) => {
      const found = c.find((i) => i.book_id === book.id);
      if (found) {
        return c.map((i) =>
          i.book_id === book.id ? { ...i, quantity: Math.min(i.quantity + qty, book.stock) } : i
        );
      }
      return [...c, toCartItem(book, Math.min(qty, book.stock))];
    });

  const setQty = (id, q) =>
    setCart((c) =>
      c.map((i) =>
        i.book_id === id ? { ...i, quantity: Math.max(1, Math.min(Number(q) || 1, i.stock)) } : i
      )
    );

  const removeFromCart = (id) => setCart((c) => c.filter((i) => i.book_id !== id));
  const clearCart = () => setCart([]);

  return (
    <AuthCtx.Provider value={{ user, quote, login, logout, updateUser }}>
      <CartCtx.Provider value={{ cart, addToCart, setQty, removeFromCart, clearCart }}>
        {children}
      </CartCtx.Provider>
    </AuthCtx.Provider>
  );
}