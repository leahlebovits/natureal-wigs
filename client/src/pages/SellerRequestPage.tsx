import { useState } from 'react';
import { createWigRequest } from '../api';
import { useAuth } from '../AuthContext';

export default function SellerRequestPage() {
  const { session } = useAuth();
  const [form, setForm] = useState({ style: '', color: '', size: '', quantity: '1', notes: '' });
  const [message, setMessage] = useState('');

  const handleSubmit = async () => {
    if (!session) return;
    await createWigRequest(session.token, {
      seller_id: session.sellerId,
      seller_name: session.sellerName,
      style: form.style,
      color: form.color,
      size: form.size,
      quantity: Number(form.quantity),
      notes: form.notes,
    })
      .then(() => setMessage('Request submitted.'))
      .catch((err) => setMessage(err.message));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Request Stock</h1>
          <p>Request a new wig type from the admin.</p>
        </div>
      </div>
      <div className="card">
        <div className="form-grid">
          <input value={form.style} placeholder="Style" onChange={(e) => setForm({ ...form, style: e.target.value })} />
          <input value={form.color} placeholder="Color" onChange={(e) => setForm({ ...form, color: e.target.value })} />
          <input value={form.size} placeholder="Size" onChange={(e) => setForm({ ...form, size: e.target.value })} />
          <input type="number" min="1" value={form.quantity} placeholder="Quantity" onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
        </div>
        <textarea value={form.notes} placeholder="Notes" onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <button onClick={handleSubmit}>Submit request</button>
        {message && <div className="status-message">{message}</div>}
      </div>
    </div>
  );
}
