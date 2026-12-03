import { Link } from 'react-router-dom';
import { peso } from '../api';
import { useCart } from '../context';
import { Cover } from '../components/ui';

export default function Cart() {
  const { cart, setQty, removeFromCart } = useCart();
  const total = cart.reduce((n, i) => n + i.price * i.quantity, 0);

  if (!cart.length) {
    return (
      <section>
        <h2 className="section-title">My Cart</h2>
        <p className="mb-4">Your cart is empty.</p>
        <Link to="/shop" className="btn">Browse Books</Link>
      </section>
    );
  }

  return (
    <section>
      <h2 className="section-title">My Cart</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Cover</th><th>Title</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr>
          </thead>
          <tbody>
            {cart.map((i) => (
              <tr key={i.book_id}>
                <td><Cover book={{ cover_url: i.cover_url, title: i.title }} /></td>
                <td>{i.title}</td>
                <td>{peso(i.price)}</td>
                <td>
                  <input
                    type="number"
                    min="1"
                    max={i.stock}
                    value={i.quantity}
                    onChange={(e) => setQty(i.book_id, e.target.value)}
                    className="field !w-20 !mt-0"
                  />
                </td>
                <td>{peso(i.price * i.quantity)}</td>
                <td><button className="btn-danger" onClick={() => removeFromCart(i.book_id)}>Remove</button></td>
              </tr>
            ))}
            <tr className="grand-total">
              <td colSpan="4" className="cell-right"><b>Subtotal</b></td>
              <td colSpan="2"><b>{peso(total)}</b></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        <Link to="/shop" className="btn-light">Continue Shopping</Link>
        <Link to="/checkout" className="btn">Proceed to Checkout</Link>
      </div>
    </section>
  );
}