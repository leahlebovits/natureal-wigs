import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchSellerBilling, recordPayment, deletePayment } from '../api';
import { SellerBillingDetail, Payment, BillingLineItem } from '../types';
import { useAuth } from '../AuthContext';

function printStatement(detail: SellerBillingDetail) {
  const sellerName = [detail.seller.first_name, detail.seller.last_name].filter(Boolean).join(' ');
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const itemRows = detail.line_items
    .map(
      (item) => `
      <tr>
        <td>${item.wig_style || '—'}</td>
        <td>${[item.wig_color, item.wig_size].filter(Boolean).join(' / ') || '—'}</td>
        <td>${item.barcode || '—'}</td>
        <td style="text-transform:capitalize">${item.status}</td>
        <td style="text-align:right">$${Number(item.price).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const paymentRows = detail.payments
    .map(
      (p) => `
      <tr>
        <td>${p.payment_date}</td>
        <td>${p.notes || '—'}</td>
        <td style="text-align:right;color:#16a34a">($${Number(p.amount).toFixed(2)})</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <title>Statement — ${sellerName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: #111; padding: 32px; font-size: 13px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: 0.04em; }
    .brand-sub { font-size: 11px; color: #666; margin-top: 2px; }
    .to-block { margin-bottom: 24px; }
    .to-block .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #999; margin-bottom: 4px; }
    .to-block .name { font-size: 16px; font-weight: 700; }
    h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #555; margin: 20px 0 8px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e5e7eb; font-size: 12px; }
    th { font-weight: 700; color: #374151; background: #f9fafb; }
    .summary { margin-top: 24px; border-top: 2px solid #111; padding-top: 12px; display: flex; justify-content: flex-end; }
    .summary-table { width: 240px; }
    .summary-table td { border: none; padding: 4px 0; }
    .summary-table .total-row td { font-weight: 800; font-size: 14px; border-top: 1px solid #111; padding-top: 8px; }
    @media print { body { padding: 16px; } @page { margin: 0.5in; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Natureal Wigs</div>
      <div class="brand-sub">919 E 24th St</div>
    </div>
    <div style="text-align:right;color:#555;font-size:12px">
      <div style="font-weight:700;font-size:15px">STATEMENT</div>
      <div>${today}</div>
    </div>
  </div>

  <div class="to-block">
    <div class="label">Bill To</div>
    <div class="name">${sellerName}</div>
    ${detail.seller.phone_1 ? `<div style="color:#555;font-size:12px">${detail.seller.phone_1}</div>` : ''}
    ${detail.seller.email ? `<div style="color:#555;font-size:12px">${detail.seller.email}</div>` : ''}
  </div>

  <h2>Assigned Wigs</h2>
  <table>
    <thead>
      <tr><th>Style</th><th>Color / Size</th><th>Barcode</th><th>Status</th><th style="text-align:right">Price</th></tr>
    </thead>
    <tbody>${itemRows || '<tr><td colspan="5" style="color:#999;text-align:center;padding:12px">No wigs on bill</td></tr>'}</tbody>
  </table>

  ${
    detail.payments.length > 0
      ? `<h2>Payments Received</h2>
  <table>
    <thead>
      <tr><th>Date</th><th>Notes</th><th style="text-align:right">Amount</th></tr>
    </thead>
    <tbody>${paymentRows}</tbody>
  </table>`
      : ''
  }

  <div class="summary">
    <table class="summary-table">
      <tr><td>Total Billed</td><td style="text-align:right">$${detail.total_billed.toFixed(2)}</td></tr>
      <tr><td>Total Paid</td><td style="text-align:right;color:#16a34a">($${detail.total_paid.toFixed(2)})</td></tr>
      <tr class="total-row"><td>Balance Due</td><td style="text-align:right">$${detail.outstanding.toFixed(2)}</td></tr>
    </table>
  </div>

  <script>window.onload = () => window.print()<\/script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=820,height=700');
  if (w) { w.document.write(html); w.document.close(); }
}

function emailStatement(detail: SellerBillingDetail) {
  const sellerName = [detail.seller.first_name, detail.seller.last_name].filter(Boolean).join(' ');
  const lines = detail.line_items
    .map((item) => `- ${item.wig_style || '?'} / ${item.wig_color || '?'} / ${item.wig_size || '?'} — $${Number(item.price).toFixed(2)}`)
    .join('\n');
  const payments = detail.payments
    .map((p) => `- ${p.payment_date}: $${Number(p.amount).toFixed(2)}${p.notes ? ` (${p.notes})` : ''}`)
    .join('\n');

  const body = encodeURIComponent(
    `Hi ${sellerName},\n\nHere is your current account statement with Natureal Wigs.\n\nASSIGNED WIGS:\n${lines || 'None'}\n\n` +
    (payments ? `PAYMENTS RECEIVED:\n${payments}\n\n` : '') +
    `TOTAL BILLED: $${detail.total_billed.toFixed(2)}\nTOTAL PAID: $${detail.total_paid.toFixed(2)}\nBALANCE DUE: $${detail.outstanding.toFixed(2)}\n\nPlease feel free to reach out with any questions.\n\nThank you,\nNatureal Wigs\n919 E 24th St`
  );

  const subject = encodeURIComponent(`Natureal Wigs — Account Statement for ${sellerName}`);
  const a = document.createElement('a');
  a.href = `mailto:${detail.seller.email || ''}?subject=${subject}&body=${body}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

interface PaymentModalProps {
  onClose: () => void;
  onSave: (amount: number, date: string, notes: string, wigIds?: string[]) => void;
  outstanding: number;
  lineItems: BillingLineItem[];
}

function PaymentModal({ onClose, onSave, outstanding, lineItems }: PaymentModalProps) {
  const [mode, setMode] = useState<'general' | 'specific'>('general');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [err, setErr] = useState('');

  const unpaidItems = lineItems.filter((i) => i.status !== 'sold');

  const toggleWig = (wigId: string, price: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(wigId)) {
        next.delete(wigId);
      } else {
        next.add(wigId);
      }
      return next;
    });
    setErr('');
  };

  const selectedTotal = unpaidItems
    .filter((i) => selectedIds.has(i.wig_id))
    .reduce((sum, i) => sum + Number(i.price), 0);

  const handleModeChange = (m: 'general' | 'specific') => {
    setMode(m);
    setSelectedIds(new Set());
    setAmount('');
    setErr('');
  };

  const handleSave = () => {
    if (mode === 'specific') {
      if (selectedIds.size === 0) {
        setErr('Select at least one wig.');
        return;
      }
      onSave(selectedTotal, date, notes, [...selectedIds]);
    } else {
      const n = parseFloat(amount);
      if (isNaN(n) || n <= 0) {
        setErr('Enter a valid amount greater than 0.');
        return;
      }
      onSave(n, date, notes);
    }
  };

  const labelStyle: React.CSSProperties = { fontSize: '0.8rem', color: '#a09aaa', display: 'block', marginBottom: '0.3rem' };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 480, maxHeight: '85vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginBottom: '1rem' }}>Record Payment</h2>

        {/* Mode toggle */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
          {(['general', 'specific'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleModeChange(m)}
              style={{
                flex: 1,
                padding: '0.45rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                borderRadius: '0.4rem',
                cursor: 'pointer',
                background: mode === m ? 'rgba(160,32,168,0.25)' : 'rgba(255,255,255,0.05)',
                color: mode === m ? '#d060dc' : '#a09aaa',
                border: mode === m ? '1px solid rgba(160,32,168,0.5)' : '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {m === 'general' ? 'General Payment' : 'For Specific Wigs'}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gap: '0.85rem' }}>

          {/* Specific wigs checklist */}
          {mode === 'specific' && (
            <div>
              <label style={labelStyle}>Select wigs being paid for</label>
              {unpaidItems.length === 0 ? (
                <p style={{ fontSize: '0.83rem', color: '#6b6570' }}>No unpaid wigs on this account.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: 220, overflowY: 'auto' }}>
                  {unpaidItems.map((item) => {
                    const checked = selectedIds.has(item.wig_id);
                    return (
                      <label
                        key={item.wig_id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          padding: '0.5rem 0.65rem',
                          borderRadius: '0.4rem',
                          cursor: 'pointer',
                          background: checked ? 'rgba(160,32,168,0.12)' : 'rgba(255,255,255,0.03)',
                          border: checked ? '1px solid rgba(160,32,168,0.35)' : '1px solid rgba(255,255,255,0.06)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleWig(item.wig_id, item.price)}
                          style={{ accentColor: '#d060dc', width: 15, height: 15, flexShrink: 0 }}
                        />
                        <span style={{ flex: 1, fontSize: '0.85rem', color: '#fff' }}>
                          {item.wig_style}
                          <span style={{ color: '#cc88d4', marginLeft: '0.4rem' }}>
                            {[item.wig_color, item.wig_size].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#6fffcd' }}>
                          ${Number(item.price).toFixed(2)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
              {selectedIds.size > 0 && (
                <div style={{ marginTop: '0.6rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ color: '#a09aaa' }}>{selectedIds.size} wig{selectedIds.size !== 1 ? 's' : ''} selected</span>
                  <span style={{ fontWeight: 700, color: '#6fffcd' }}>${selectedTotal.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {/* Amount — only shown for general mode */}
          {mode === 'general' && (
            <div>
              {outstanding > 0 && (
                <p style={{ marginBottom: '0.6rem', color: '#a09aaa', fontSize: '0.83rem' }}>
                  Outstanding: <strong style={{ color: '#f97316' }}>${outstanding.toFixed(2)}</strong>
                </p>
              )}
              <label style={labelStyle}>Amount ($)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => { setAmount(e.target.value); setErr(''); }}
                autoFocus
              />
            </div>
          )}

          <div>
            <label style={labelStyle}>Payment Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div>
            <label style={labelStyle}>Notes (optional)</label>
            <input
              type="text"
              placeholder="e.g. Cash, Zelle, partial payment..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {err && <p style={{ color: '#fca5a5', fontSize: '0.82rem' }}>{err}</p>}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button onClick={handleSave} style={{ flex: 1 }}>Save Payment</button>
          <button onClick={onClose} className="secondary-button" style={{ flex: 1 }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default function AdminBillingDetailPage() {
  const { session } = useAuth();
  const { sellerId } = useParams<{ sellerId: string }>();
  const [detail, setDetail] = useState<SellerBillingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => {
    if (!session || !sellerId) return;
    fetchSellerBilling(session.token, sellerId)
      .then(setDetail)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(load, [session, sellerId]);

  const handleRecordPayment = async (amount: number, date: string, notes: string, wigIds?: string[]) => {
    if (!session || !sellerId) return;
    setSaving(true);
    try {
      await recordPayment(session.token, sellerId, {
        amount,
        payment_date: date,
        notes: notes || undefined,
        wig_ids: wigIds,
      });
      setShowModal(false);
      load();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePayment = async (payment: Payment) => {
    if (!session || !sellerId) return;
    if (!confirm(`Delete payment of $${Number(payment.amount).toFixed(2)} on ${payment.payment_date}?`)) return;
    try {
      await deletePayment(session.token, sellerId, payment.id);
      load();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <p style={{ padding: '1rem' }}>Loading...</p>;
  if (!detail) return <p style={{ padding: '1rem', color: '#fca5a5' }}>Seller not found.</p>;

  const sellerName = [detail.seller.first_name, detail.seller.last_name].filter(Boolean).join(' ');

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: '0.35rem' }}>
            <Link
              to="/admin/billing"
              style={{ fontSize: '0.8rem', color: '#a09aaa', textDecoration: 'none' }}
            >
              ← Billing
            </Link>
          </div>
          <h1>{sellerName}</h1>
          <p>Account statement and payment history</p>
        </div>
        <div className="page-actions">
          <button
            onClick={() => printStatement(detail)}
            className="secondary-button"
            style={{ fontSize: '0.88rem', padding: '0.6rem 1.1rem' }}
          >
            Print Statement
          </button>
          {detail.seller.email && (
            <button
              onClick={() => emailStatement(detail)}
              className="secondary-button"
              style={{ fontSize: '0.88rem', padding: '0.6rem 1.1rem' }}
            >
              Email Statement
            </button>
          )}
          <button
            onClick={() => setShowModal(true)}
            style={{ fontSize: '0.88rem', padding: '0.6rem 1.1rem' }}
            disabled={saving}
          >
            Record Payment
          </button>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="metric-card">
          <div className="metric-title">Total Billed</div>
          <div className="metric-value">${detail.total_billed.toFixed(2)}</div>
        </div>
        <div className="metric-card">
          <div className="metric-title">Total Paid</div>
          <div className="metric-value" style={{ color: '#6ee7b7' }}>${detail.total_paid.toFixed(2)}</div>
        </div>
        <div className="metric-card">
          <div className="metric-title">Outstanding</div>
          <div
            className="metric-value"
            style={{ color: detail.outstanding > 0 ? '#f97316' : '#10b981' }}
          >
            ${detail.outstanding.toFixed(2)}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-title">Wigs on Bill</div>
          <div className="metric-value">{detail.line_items.length}</div>
        </div>
      </div>

      <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#cc88d4', marginBottom: '0.5rem' }}>
        Assigned Wigs
      </h2>
      <div className="table-scroll" style={{ marginBottom: '2rem' }}>
        <table>
          <thead>
            <tr>
              <th>Style</th>
              <th>Color / Size</th>
              <th>Barcode</th>
              <th>Status</th>
              <th>Date Assigned</th>
              <th style={{ textAlign: 'right' }}>Price</th>
            </tr>
          </thead>
          <tbody>
            {detail.line_items.map((item: BillingLineItem) => (
              <tr key={item.id}>
                <td>
                  <div className="table-row-title">{item.wig_style || '—'}</div>
                </td>
                <td style={{ fontSize: '0.85rem', color: '#cc88d4' }}>
                  {[item.wig_color, item.wig_size].filter(Boolean).join(' / ') || '—'}
                </td>
                <td style={{ fontSize: '0.8rem', color: '#6b6570', fontFamily: 'monospace' }}>
                  {item.barcode || '—'}
                </td>
                <td>
                  <span className={`status-pill status-${item.status}`}>{item.status}</span>
                </td>
                <td style={{ fontSize: '0.82rem', color: '#6b6570' }}>
                  {(item.assigned_at ?? '').slice(0, 10) || '—'}
                </td>
                <td style={{ textAlign: 'right', fontWeight: 600, color: '#6fffcd' }}>
                  ${Number(item.price).toFixed(2)}
                </td>
              </tr>
            ))}
            {detail.line_items.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#6b6570', padding: '2rem' }}>
                  No wigs currently on this seller's bill.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#cc88d4', marginBottom: '0.5rem' }}>
        Payment History
      </h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Notes</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {detail.payments.map((payment: Payment) => (
              <tr key={payment.id}>
                <td style={{ fontSize: '0.88rem' }}>{payment.payment_date}</td>
                <td style={{ fontWeight: 600, color: '#6ee7b7' }}>
                  ${Number(payment.amount).toFixed(2)}
                </td>
                <td style={{ fontSize: '0.85rem', color: '#a09aaa' }}>{payment.notes || '—'}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => handleDeletePayment(payment)}
                    style={{
                      background: 'rgba(239,68,68,0.12)',
                      color: '#fca5a5',
                      border: '1px solid rgba(239,68,68,0.28)',
                      padding: '0.22rem 0.65rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      borderRadius: '0.35rem',
                      cursor: 'pointer',
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {detail.payments.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: '#6b6570', padding: '2rem' }}>
                  No payments recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <PaymentModal
          outstanding={detail.outstanding}
          lineItems={detail.line_items}
          onClose={() => setShowModal(false)}
          onSave={handleRecordPayment}
        />
      )}
    </div>
  );
}
