import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useCart } from '../context';
import { TABS, inTab } from '../orderTabs';

const iconProps = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const CartIcon = () => (
  <svg {...iconProps}>
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
);

const ListIcon = () => (
  <svg {...iconProps}>
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <line x1="3" y1="6" x2="3.01" y2="6" />
    <line x1="3" y1="12" x2="3.01" y2="12" />
    <line x1="3" y1="18" x2="3.01" y2="18" />
  </svg>
);

export default function Layout() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isCustomer = user?.role === 'customer';

  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const cartCount = cart.reduce((n, i) => n + i.quantity, 0);
  const inDelivery = orders.filter((o) => ['pending', 'paid', 'shipped'].includes(o.status)).length;
  const counts = Object.fromEntries(
    TABS.slice(1).map((t) => [t.key, orders.filter((o) => inTab(o, t.key)).length])
  );

  const refresh = () => api('/orders/mine').then(setOrders).catch(() => {});

  // refresh the order counts whenever the page changes
  useEffect(() => {
    if (isCustomer) refresh();
  }, [isCustomer, pathname]);

  // close the orders panel when the page changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // close the orders panel when clicking outside it
  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const links = isCustomer
    ? [
        ['/', 'Home'],
        ['/shop', 'Shop'],
        ['/about', 'About Us'],
        ['/account', 'Account'],
      ]
    : [['/admin', 'Admin Dashboard']];

  return (
    <>
      <header id="site-header" className="relative !pt-16 md:!pt-12">
        {isCustomer && (
          <div className="absolute right-3 top-3 flex items-center gap-1 md:right-6 md:top-5">
            <NavLink
              to="/cart"
              aria-label="Cart"
              title="Cart"
              className={({ isActive }) =>
                `relative rounded-md p-2 transition-colors hover:bg-brand-light ${isActive ? 'bg-white/20' : ''}`
              }
            >
              <CartIcon />
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-brand">
                {cartCount}
              </span>
            </NavLink>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label="My Orders"
                title="My Orders"
                aria-expanded={open}
                onClick={() => {
                  if (!open) refresh();
                  setOpen(!open);
                }}
                className="rounded-md p-2 transition-colors hover:bg-brand-light"
              >
                <ListIcon />
              </button>

              {open && (
                <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-line bg-white p-4 text-left text-ink shadow-lg">
                  <p className="mb-2 font-bold text-brand">My Orders</p>
                  <div className="flex justify-between py-1 text-sm">
                    <span>Total orders</span>
                    <b>{orders.length}</b>
                  </div>
                  <div className="flex justify-between py-1 text-sm">
                    <span>In delivery</span>
                    <b>{inDelivery}</b>
                  </div>

                  <div className="my-2 border-t border-line" />

                  {TABS.slice(1).map((t) => (
                    <Link
                      key={t.key}
                      to={`/orders?tab=${t.key}`}
                      onClick={() => setOpen(false)}
                      className="flex justify-between py-1 text-sm hover:text-brand"
                    >
                      <span>{t.label}</span>
                      <b>{counts[t.key]}</b>
                    </Link>
                  ))}

                  <Link
                    to="/orders"
                    onClick={() => setOpen(false)}
                    className="btn mt-3 !block text-center"
                  >
                    View All Orders
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        <h1>Paperbacks</h1>
        <p className="tagline">Your Cozy Corner for Great Stories</p>
        <nav>
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
            >
              {label}
            </NavLink>
          ))}

          {/* customers log out from the Account page; admins keep it here */}
          {!isCustomer && (
            <button
              type="button"
              className="nav-link"
              onClick={() => {
                logout();
                navigate('/welcome');
              }}
            >
              Log Out
            </button>
          )}
        </nav>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer id="site-footer">
        <p>Paperbacks &middot; Caloocan City, Metro Manila, Philippines</p>
        <p>folklore@folktalesbookshop.com &middot; 0917 123 4567 &middot; Mon - Sat, 9:00 AM - 7:00 PM</p>
        <p>&copy; 2026 Paperbacks. Thank you for reading with us!</p>
      </footer>
    </>
  );
}