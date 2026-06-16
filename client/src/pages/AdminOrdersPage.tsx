import { useEffect, useMemo, useState } from 'react';
import { fetchOrders, updateOrder, deleteOrder, Order } from '../api';
import { useAuth } from '../AuthContext';

const STATUSES: { value: Order['status']; label: string; color: string; bg: string }[] = [
  { value: 'pending',    label: 'Pending',    color: '#fcd34d', bg: 'rgba(251,191,36,0.12)' },
  { value: 'in_process', label: 'In Process', color: '#93c5fd', bg: 'rgba(59,130,246,0.12)' },
  { value: 'shipped',    label: 'Shipped',    color: '#d060dc', bg: 'rgba(160,32,168,0.12)' },
  { value: 'received',   label: 'Received',   color: '#6ee7b7', bg: 'rgba(16,185,129,0.12)' },
];

function printBarcodes(order: Order) {
  const date = new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const labelHtml = order.items.map((l) => `
    <div class="label">
      <div class="label-top">
        <span class="brand">Natureal Wigs</span>
        <span class="date">${date}</span>
      </div>
      <div class="wig-name">${l.style}</div>
      <div class="wig-detail">${l.color} &middot; ${l.size}</div>
      <div class="barcode-wrap">
        ${l.barcode
          ? `<svg class="barcode" data-value="${l.barcode}"></svg>
             <div class="barcode-num">${l.barcode}</div>`
          : `<div class="no-barcode">No barcode assigned</div>`
        }
      </div>
    </div>`).join('');

  const html = `<!doctype html>
<html>
<head>
  <title>Barcodes — Order ${order.id.slice(0, 8).toUpperCase()}</title>
  <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @page { size: 4in 2in; margin: 0; }
    body { font-family: Arial, sans-serif; background: #fff; }
    .label {
      width: 4in;
      height: 2in;
      padding: 0.12in 0.15in;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-after: always;
      overflow: hidden;
    }
    .label:last-child { page-break-after: avoid; }
    .label-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .brand { font-size: 7pt; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #555; }
    .date { font-size: 7pt; color: #999; }
    .wig-name { font-size: 14pt; font-weight: 800; line-height: 1.1; }
    .wig-detail { font-size: 9pt; color: #444; margin-top: 1pt; }
    .barcode-wrap { text-align: center; }
    .barcode { width: 100%; height: 0.65in; }
    .barcode-num { font-family: 'Courier New', monospace; font-size: 8pt; font-weight: 700; letter-spacing: 0.1em; margin-top: 2pt; }
    .no-barcode { font-size: 8pt; color: #999; padding: 6pt 0; }
  </style>
</head>
<body>
  ${labelHtml}
  <script>
    window.onload = () => {
      document.querySelectorAll('.barcode[data-value]').forEach(function(el) {
        JsBarcode(el, el.getAttribute('data-value'), {
          format: 'CODE128',
          width: 2,
          height: 60,
          displayValue: false,
          margin: 0,
        });
      });
      window.print();
    };
  <\/script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=500,height=350');
  if (w) { w.document.write(html); w.document.close(); }
}

function groupItems(items: Order['items']) {
  const map = new Map<string, { style: string; color: string; size: string; barcodes: string[] }>();
  for (const item of items) {
    const key = `${item.style}|${item.color}|${item.size}`;
    if (!map.has(key)) map.set(key, { style: item.style, color: item.color, size: item.size, barcodes: [] });
    map.get(key)!.barcodes.push(item.barcode);
  }
  return [...map.values()];
}

function emailOrder(order: Order) {
  const date = new Date(order.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const lines = groupItems(order.items).map((i) => `- ${i.style} / ${i.color} / ${i.size} — Qty: ${i.barcodes.length}`).join('\n');
  const body = encodeURIComponent(
    `Hi,\n\nPlease process the following reorder placed on ${date}:\n\n${lines}\n\nTotal units: ${order.total_units}\n\nThank you,\nNatureal Wigs\n919 E 24th St`
  );
  const subject = encodeURIComponent(`Reorder — ${date} — ${order.total_units} units`);
  window.open(`mailto:?subject=${subject}&body=${body}`);
}

function StatusBadge({ status }: { status: Order['status'] }) {
  const s = STATUSES.find((x) => x.value === status)!;
  return (
    <span style={{ padding: '0.2rem 0.6rem', borderRadius: '0.35rem', fontSize: '0.75rem', fontWeight: 600, background: s.bg, color: s.color }}>
      {s.label}
    </span>
  );
}

export default function AdminOrdersPage() {
  const { session } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sortKey, setSortKey] = useState<'date' | 'status' | 'units'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    fetchOrders(session.token).then(setOrders).catch(console.error).finally(() => setLoading(false));
  }, [session]);

  const setStatus = async (order: Order, status: Order['status']) => {
    if (!session) return;
    const updated = await updateOrder(session.token, order.id, { status }).catch(console.error);
    if (updated) setOrders((cur) => cur.map((o) => o.id === order.id ? updated : o));
  };

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sortedOrders = useMemo(() => [...orders].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'date') cmp = a.created_at.localeCompare(b.created_at);
    else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
    else if (sortKey === 'units') cmp = a.total_units - b.total_units;
    return sortDir === 'asc' ? cmp : -cmp;
  }), [orders, sortKey, sortDir]);

  const remove = async (id: string) => {
    if (!session || !confirm('Delete this order?')) return;
    await deleteOrder(session.token, id).catch(console.error);
    setOrders((cur) => cur.filter((o) => o.id !== id));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Orders</h1>
          <p>Track restock orders from placement through receipt.</p>
        </div>
      </div>

      {loading && <div className="status-line">Loading…</div>}

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        {([['date', 'Date'], ['status', 'Status'], ['units', 'Units']] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => handleSort(key)}
            className="secondary-button"
            style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem', fontWeight: sortKey === key ? 700 : 400 }}
          >
            {label} {sortKey === key ? (sortDir === 'asc' ? '▲' : '▼') : <span style={{ opacity: 0.3 }}>▲</span>}
          </button>
        ))}
      </div>

      {orders.length === 0 && !loading && (
        <p style={{ color: '#6b6570', fontSize: '0.88rem' }}>No orders yet. Place one from the Reorder Center.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {sortedOrders.map((order) => {
          const date = new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          const isOpen = expanded === order.id;
          const nextStatuses = STATUSES.filter((s) => s.value !== order.status);

          return (
            <div key={order.id} className="card" style={{ padding: '0.85rem 1rem' }}>
              {/* Header row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }} onClick={() => setExpanded(isOpen ? null : order.id)}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.2rem' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#fff' }}>
                      Order #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#6b6570' }}>
                    {date} · {order.items.length} line{order.items.length !== 1 ? 's' : ''} · {order.total_units} units
                  </div>
                </div>
                <span style={{ color: '#6b6570', fontSize: '0.8rem' }}>{isOpen ? '▲' : '▼'}</span>
              </div>

              {/* Expanded detail */}
              {isOpen && (
                <div style={{ marginTop: '0.85rem', borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '0.85rem' }}>

                  {/* Items table — grouped by style/color/size */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '0.85rem' }}>
                    <thead>
                      <tr>
                        {['Style', 'Color', 'Size', 'Qty', 'Barcodes'].map((h) => (
                          <th key={h} style={{ textAlign: 'left', padding: '0.35rem 0.5rem', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6570', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {groupItems(order.items).map((group, i) => (
                        <tr key={i}>
                          <td style={{ padding: '0.4rem 0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{group.style}</td>
                          <td style={{ padding: '0.4rem 0.5rem', fontSize: '0.83rem', color: '#cc88d4' }}>{group.color}</td>
                          <td style={{ padding: '0.4rem 0.5rem', fontSize: '0.83rem', color: '#cc88d4' }}>{group.size}</td>
                          <td style={{ padding: '0.4rem 0.5rem', fontSize: '0.85rem', fontWeight: 700, color: '#fff' }}>{group.barcodes.length}</td>
                          <td style={{ padding: '0.4rem 0.5rem', fontSize: '0.72rem', color: '#6b6570', fontFamily: 'monospace' }}>{group.barcodes.join(', ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Action row */}
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {/* Status transitions */}
                    {nextStatuses.map((s) => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setStatus(order, s.value)}
                        style={{ padding: '0.25rem 0.7rem', fontSize: '0.75rem', fontWeight: 600, borderRadius: '0.35rem', background: s.bg, color: s.color, border: `1px solid ${s.color}44`, cursor: 'pointer' }}
                      >
                        Mark {s.label}
                      </button>
                    ))}

                    <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={() => emailOrder(order)}
                        className="secondary-button"
                        style={{ padding: '0.25rem 0.7rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                        </svg>
                        Email Supplier
                      </button>
                      <button
                        type="button"
                        onClick={() => printBarcodes(order)}
                        className="secondary-button"
                        style={{ padding: '0.25rem 0.7rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 7V4h3"/><path d="M20 7V4h-3"/><path d="M4 17v3h3"/><path d="M20 17v3h-3"/><path d="M7 12h10"/>
                        </svg>
                        Print Barcodes
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(order.id)}
                        style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', borderRadius: '0.35rem', background: 'transparent', color: '#6b6570', border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer' }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Notes */}
                  {order.notes && (
                    <div style={{ marginTop: '0.6rem', fontSize: '0.78rem', color: '#6b6570' }}>
                      Note: {order.notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
