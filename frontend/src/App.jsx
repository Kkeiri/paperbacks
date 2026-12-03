import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Guard from './components/Guard';
import Welcome from './pages/Welcome';
import ForgotPassword from './pages/ForgotPassword';
import Home from './pages/Home';
import Shop from './pages/Shop';
import BookDetail from './pages/BookDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import TrackPackage from './pages/TrackPackage';
import Receipt from './pages/Receipt';
import Account from './pages/Account';
import About from './pages/About';
import AdminDashboard from './pages/admin/AdminDashboard';

const client = (el) => <Guard role="customer">{el}</Guard>;

export default function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route element={<Layout />}>
        <Route path="/" element={client(<Home />)} />
        <Route path="/shop" element={client(<Shop />)} />
        <Route path="/book/:id" element={client(<BookDetail />)} />
        <Route path="/cart" element={client(<Cart />)} />
        <Route path="/checkout" element={client(<Checkout />)} />
        <Route path="/orders" element={client(<Orders />)} />
        <Route path="/orders/:id/track" element={client(<TrackPackage />)} />
        <Route path="/account" element={client(<Account />)} />
        <Route path="/about" element={client(<About />)} />
        <Route path="/receipt/:id" element={<Guard><Receipt /></Guard>} />
        <Route path="/admin" element={<Guard role="admin"><AdminDashboard /></Guard>} />
      </Route>
    </Routes>
  );
}