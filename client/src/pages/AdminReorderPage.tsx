import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchStockGroups, createOrder } from '../api';
import { StockGroup } from '../types';
import { useAuth } from '../AuthContext';

type SortKey = 'style' | 'size' | 'color' | 'available' | 'assigned' | 'sold' | 'total' | 'stockLevel' | 'status';
type SortDirection = 'asc' | 'desc';
type OrderItem = StockGroup & { quantity: number };

function printOrderSheet(cart: OrderItem[]) {
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const total = cart.reduce((sum, item) => sum + item.quantity, 0);
  const rows = cart.map((item, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#f9f9f9'}">
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${item.style}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${item.color}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${item.size}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:600;">${item.quantity}</td>
    </tr>`).join('');

  const html = `<!doctype html>
<html>
<head>
  <title>Reorder Sheet — ${date}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #111; background: #fff; padding: 40px; }
    .header { border-bottom: 3px solid #000; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; }
    .brand-sub { font-size: 12px; color: #666; margin-top: 2px; }
    .meta { text-align: right; font-size: 12px; color: #555; }
    .meta strong { display: block; font-size: 14px; color: #111; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    thead { background: #111; color: #fff; }
    thead th { padding: 9px 12px; text-align: left; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; }
    thead th:last-child { text-align: center; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 11px; color: #888; }
    .total-row td { padding: 10px 12px; font-weight: 700; border-top: 2px solid #111; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Natureal Wigs</div>
      <div class="brand-sub">919 E 24th St</div>
    </div>
    <div class="meta">
      <strong>Reorder Sheet</strong>
      ${date}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Style</th>
        <th>Color</th>
        <th>Size</th>
        <th style="text-align:center;">Qty</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
      <tr class="total-row">
        <td colspan="3">Total units</td>
        <td style="text-align:center;">${total}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <span>Natureal Wigs · natureal-paris.com</span>
    <span>Printed ${date}</span>
  </div>
  <script>window.onload = () => window.print()<\/script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=800,height=700');
  if (w) { w.document.write(html); w.document.close(); }
}

export default function AdminReorderPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<StockGroup[]>([]);
  const [threshold, setThreshold] = useState(3);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('status');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<StockGroup | null>(null);
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadGroups = async () => {
    if (!session) return;
    setError(''); setLoading(true);
    try { setGroups(await fetchStockGroups(session.token)); }
    catch (err: any) { setError(err?.message || 'Unable to load stock data.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadGroups(); }, [session]);

  const filteredGroups = useMemo(
    () => groups.filter((g) => `${g.style} ${g.color} ${g.size}`.toLowerCase().includes(search.toLowerCase())),
    [groups, search]
  );

  const sortedGroups = useMemo(() => {
    const val = (g: StockGroup, k: SortKey) => {
      const total = g.available + g.assigned + g.sold;
      switch (k) {
        case 'style': return g.style.toLowerCase();
        case 'size': return g.size.toLowerCase();
        case 'color': return g.color.toLowerCase();
        case 'available': return g.available;
        case 'assigned': return g.assigned;
        case 'sold': return g.sold;
        case 'total': return total;
        case 'stockLevel': return total > 0 ? Math.round((g.available / total) * 100) : 0;
        case 'status': return g.available === 0 ? 0 : g.available <= threshold ? 1 : 2;
        default: return '';
      }
    };
    return [...filteredGroups].sort((a, b) => {
      const l = val(a, sortKey), r = val(b, sortKey);
      return l < r ? (sortDirection === 'asc' ? -1 : 1) : l > r ? (sortDirection === 'asc' ? 1 : -1) : 0;
    });
  }, [filteredGroups, sortKey, sortDirection, threshold]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDirection((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDirection('asc'); }
  };
  const sortIcon = (key: SortKey) => sortKey === key ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : '';
  const getStatus = (g: StockGroup) => g.available === 0 ? 'Out of stock' : g.available <= threshold ? 'Low stock' : 'Healthy';
  const getStockLevel = (g: StockGroup) => { const t = g.available + g.assigned + g.sold; return t > 0 ? Math.round((g.available / t) * 100) : 0; };

  const addToCart = () => {
    if (!selectedGroup) return;
    setCart((cur) => {
      const idx = cur.findIndex((i) => i.style === selectedGroup.style && i.color === selectedGroup.color && i.size === selectedGroup.size);
      if (idx >= 0) { const next = [...cur]; next[idx] = { ...next[idx], quantity: next[idx].quantity + orderQuantity }; return next; }
      return [...cur, { ...selectedGroup, quantity: orderQuantity }];
    });
    setSelectedGroup(null); setOrderQuantity(1);
  };

  const updateQty = (index: number, qty: number) => {
    if (qty < 1) return;
    setCart((cur) => { const next = [...cur]; next[index] = { ...next[index], quantity: qty }; return next; });
  };

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);

  const totalSkus = groups.length;
  const lowStock = groups.filter((g) => g.available > 0 && g.available <= threshold).length;
  const outOfStock = groups.filter((g) => g.available === 0).length;
  const healthy = groups.filter((g) => g.available > threshold).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reorder Center</h1>
          <p>Track stock levels and build a reorder sheet.</p>
        </div>
        <div className="page-actions" style={{ flexWrap: 'nowrap', gap: '0.5rem' }}>
          <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 160 }} />
          <label className="threshold-label" style={{ whiteSpace: 'nowrap', gap: '0.4rem' }}>
            Low stock at
            <input type="number" min={1} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} style={{ width: '3.5rem', minWidth: 0 }} />
          </label>
          <button type="button" className="secondary-button" style={{ whiteSpace: 'nowrap', padding: '0.5rem 0.9rem', fontSize: '0.82rem' }} onClick={loadGroups}>Refresh</button>
        </div>
      </div>

      {error && <div className="error-card">{error}</div>}
      {loading && <div className="status-line">Loading…</div>}

      <div className="metric-grid">
        <div className="metric-card"><p>Total SKUs</p><h2>{totalSkus}</h2></div>
        <div className="metric-card"><p>Low Stock</p><h2>{lowStock}</h2></div>
        <div className="metric-card"><p>Out of Stock</p><h2>{outOfStock}</h2></div>
        <div className="metric-card"><p>Healthy</p><h2>{healthy}</h2></div>
      </div>

      {/* Two-column: table + sticky cart */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: '1rem', alignItems: 'start' }}>

        <div className="table-scroll" style={{ marginTop: 0 }}>
          <table>
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggleSort('style')}>Style{sortIcon('style')}</th>
                <th className="sortable" onClick={() => toggleSort('size')}>Size{sortIcon('size')}</th>
                <th className="sortable" onClick={() => toggleSort('color')}>Color{sortIcon('color')}</th>
                <th className="sortable" onClick={() => toggleSort('available')}>Avail{sortIcon('available')}</th>
                <th className="sortable" onClick={() => toggleSort('total')}>Total{sortIcon('total')}</th>
                <th className="sortable" onClick={() => toggleSort('stockLevel')}>Level{sortIcon('stockLevel')}</th>
                <th className="sortable" onClick={() => toggleSort('status')}>Status{sortIcon('status')}</th>
              </tr>
            </thead>
            <tbody>
              {sortedGroups.map((group) => {
                const total = group.available + group.assigned + group.sold;
                const level = getStockLevel(group);
                const inCart = cart.some((i) => i.style === group.style && i.color === group.color && i.size === group.size);
                return (
                  <tr
                    key={`${group.style}-${group.color}-${group.size}`}
                    className="clickable-row"
                    onClick={() => { setSelectedGroup(group); setOrderQuantity(1); }}
                    style={inCart ? { background: 'rgba(160,32,168,0.08)' } : {}}
                  >
                    <td>
                      <div className="table-row-title">{group.style}{inCart && <span style={{ marginLeft: '0.4rem', fontSize: '0.65rem', color: '#d060dc', fontWeight: 700 }}>● IN CART</span>}</div>
                      <div className="table-row-subtitle">{group.color}</div>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{group.size}</td>
                    <td style={{ fontSize: '0.85rem' }}>{group.color}</td>
                    <td style={{ fontSize: '0.85rem' }}>{group.available}</td>
                    <td style={{ fontSize: '0.85rem' }}>{total}</td>
                    <td>
                      <div className="stock-level-cell">
                        <div className="stock-bar" style={{ width: `${level}%` }} />
                        <span>{level}%</span>
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${group.available === 0 ? 'status-returned' : group.available <= threshold ? 'status-assigned' : 'status-available'}`}>
                        {getStatus(group)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Sticky cart sidebar */}
        <div style={{ position: 'sticky', top: '1rem' }}>
          <div className="card" style={{ padding: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#7a7585' }}>
                Order Cart
              </span>
              {cart.length > 0 && (
                <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '0.08rem 0.45rem', borderRadius: '999px', background: 'rgba(160,32,168,0.18)', color: '#d060dc' }}>
                  {totalItems} pcs
                </span>
              )}
            </div>

            {cart.length === 0 ? (
              <p style={{ fontSize: '0.78rem', color: '#6b6570', lineHeight: 1.5 }}>
                Click any row to add items to your order.
              </p>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  {cart.map((item, idx) => (
                    <div key={idx} style={{ padding: '0.5rem 0.6rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#fff', marginBottom: '0.2rem' }}>{item.style}</div>
                      <div style={{ fontSize: '0.72rem', color: '#cc88d4', marginBottom: '0.4rem' }}>{item.color} · {item.size}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <button type="button" onClick={() => updateQty(idx, item.quantity - 1)}
                          style={{ width: '1.4rem', height: '1.4rem', padding: 0, fontSize: '0.9rem', borderRadius: '0.3rem', background: 'rgba(255,255,255,0.07)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, minWidth: '1.5rem', textAlign: 'center', color: '#fff' }}>{item.quantity}</span>
                        <button type="button" onClick={() => updateQty(idx, item.quantity + 1)}
                          style={{ width: '1.4rem', height: '1.4rem', padding: 0, fontSize: '0.9rem', borderRadius: '0.3rem', background: 'rgba(255,255,255,0.07)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                        <button type="button" onClick={() => setCart((c) => c.filter((_, i) => i !== idx))}
                          style={{ marginLeft: 'auto', fontSize: '0.7rem', color: '#6b6570', background: 'transparent', padding: '0 0.2rem', cursor: 'pointer', border: 'none' }}>✕</button>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#a09aaa' }}>
                    <span>Lines</span><span>{cart.length}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, color: '#fff' }}>
                    <span>Total units</span><span>{totalItems}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!session) return;
                      const order = await createOrder(session.token, {
                        lines: cart.map(({ style, color, size, quantity }) => ({ style, color, size, quantity })),
                      }).catch(console.error);
                      if (order) { setCart([]); navigate('/admin/orders'); }
                    }}
                    style={{ marginTop: '0.4rem', width: '100%', padding: '0.55rem', fontSize: '0.83rem', fontWeight: 600 }}
                  >
                    Place Order
                  </button>
                  <button type="button" className="secondary-button" onClick={() => setCart([])} style={{ width: '100%', padding: '0.4rem', fontSize: '0.75rem' }}>
                    Clear cart
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Add-to-cart modal */}
      {selectedGroup && (
        <div className="modal-backdrop" onClick={() => setSelectedGroup(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '0.25rem' }}>Add to Order</h2>
            <p style={{ marginBottom: '1rem' }}>{selectedGroup.style} · {selectedGroup.color} · {selectedGroup.size}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '0.83rem', color: '#a09aaa' }}>Quantity</span>
              <button type="button" onClick={() => setOrderQuantity((q) => Math.max(1, q - 1))}
                style={{ width: '2rem', height: '2rem', padding: 0, borderRadius: '0.4rem', background: 'rgba(255,255,255,0.07)', color: '#fff', cursor: 'pointer', fontSize: '1.1rem' }}>−</button>
              <span style={{ fontSize: '1.25rem', fontWeight: 700, minWidth: '2rem', textAlign: 'center', color: '#fff' }}>{orderQuantity}</span>
              <button type="button" onClick={() => setOrderQuantity((q) => q + 1)}
                style={{ width: '2rem', height: '2rem', padding: 0, borderRadius: '0.4rem', background: 'rgba(255,255,255,0.07)', color: '#fff', cursor: 'pointer', fontSize: '1.1rem' }}>+</button>
            </div>
            <div className="page-actions">
              <button type="button" className="secondary-button" onClick={() => setSelectedGroup(null)}>Cancel</button>
              <button type="button" onClick={addToCart}>Add to Cart</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
