import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchWigs } from '../api';
import { Wig } from '../types';
import { useAuth } from '../AuthContext';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'sold', label: 'Sold' },
  { value: 'returned', label: 'Returned' },
];

type SortDir = 'asc' | 'desc';
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>{active && dir === 'desc' ? '▼' : '▲'}</span>;
}

function printWigBarcodes(wigs: Wig[]) {
  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const labelHtml = wigs.map((w) => {
    const style = w.style ?? (w as any).name ?? 'Unknown';
    return `
    <div class="label">
      <div class="label-top">
        <span class="brand">Natureal Wigs</span>
        <span class="date">${today}</span>
      </div>
      <div class="wig-name">${style}</div>
      <div class="wig-detail">${w.color ?? ''} &middot; ${w.size ?? ''}</div>
      <div class="barcode-wrap">
        ${w.barcode
          ? `<svg class="barcode" data-value="${w.barcode}"></svg>
             <div class="barcode-num">${w.barcode}</div>`
          : `<div class="no-barcode">No barcode assigned</div>`
        }
      </div>
    </div>`;
  }).join('');

  const html = `<!doctype html>
<html>
<head>
  <title>Barcode Labels</title>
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
    .label-top { display: flex; justify-content: space-between; align-items: center; }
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

export default function AdminInventoryPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [wigs, setWigs] = useState<Wig[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<'style' | 'status' | 'price' | 'barcode'>('style');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelected((prev) =>
      prev.size === sorted.length ? new Set() : new Set(sorted.map((w) => w.id))
    );
  };

  useEffect(() => {
    if (!session) return;
    fetchWigs(session.token, status || undefined).then(setWigs).catch(console.error);
  }, [session, status]);

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const filtered = useMemo(() =>
    wigs.filter((wig) => {
      const style = wig.style ?? (wig as any).name ?? '';
      return [style, wig.color ?? '', wig.size ?? '', wig.barcode ?? ''].join(' ').toLowerCase().includes(search.toLowerCase());
    }), [wigs, search]);

  const sorted = useMemo(() => [...filtered].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'style') cmp = ((a.style ?? (a as any).name) || '').localeCompare((b.style ?? (b as any).name) || '');
    else if (sortKey === 'status') cmp = (a.status || '').localeCompare(b.status || '');
    else if (sortKey === 'price') cmp = (a.price ?? 0) - (b.price ?? 0);
    else if (sortKey === 'barcode') cmp = (a.barcode || '').localeCompare(b.barcode || '');
    return sortDir === 'asc' ? cmp : -cmp;
  }), [filtered, sortKey, sortDir]);

  const th = (label: string, key: typeof sortKey) => (
    <th className="sortable" onClick={() => handleSort(key)} style={{ userSelect: 'none', whiteSpace: 'nowrap' }}>
      {label}<SortIcon active={sortKey === key} dir={sortDir} />
    </th>
  );

  const selectedWigs = sorted.filter((w) => selected.has(w.id));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Inventory</h1>
          <p>Manage all your wig stock, pricing, and details.</p>
        </div>
        <div className="page-actions">
          <div className="search-box">
            <input type="search" placeholder="Search by style, color, size, or barcode…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {selected.size > 0 && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => printWigBarcodes(selectedWigs)}
              style={{ whiteSpace: 'nowrap' }}
            >
              Print Barcodes ({selected.size})
            </button>
          )}
          <button type="button" onClick={() => navigate('/admin/inventory/new')}>+ Add Wig</button>
        </div>
      </div>

      <div className="filter-chips">
        {STATUS_FILTERS.map((f) => (
          <button key={f.value} type="button" className={`filter-chip${status === f.value ? ' filter-chip-active' : ''}`} onClick={() => setStatus(f.value)}>
            {f.label}
          </button>
        ))}
        <span className="filter-count">{sorted.length} of {wigs.length} items</span>
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th style={{ width: 36 }}>
                <input
                  type="checkbox"
                  checked={selected.size > 0 && selected.size === sorted.length}
                  ref={(el) => { if (el) el.indeterminate = selected.size > 0 && selected.size < sorted.length; }}
                  onChange={toggleSelectAll}
                  style={{ accentColor: '#d060dc', cursor: 'pointer' }}
                />
              </th>
              {th('Style & Details', 'style')}
              {th('Status', 'status')}
              {th('Price', 'price')}
              {th('Barcode', 'barcode')}
            </tr>
          </thead>
          <tbody>
            {sorted.map((wig) => {
              const style = wig.style ?? (wig as any).name ?? 'Untitled';
              const isSelected = selected.has(wig.id);
              return (
                <tr
                  key={wig.id}
                  className="clickable-row"
                  onClick={() => navigate(`/admin/inventory/${wig.id}/edit`)}
                  style={isSelected ? { background: 'rgba(160,32,168,0.08)' } : {}}
                >
                  <td onClick={(e) => e.stopPropagation()} style={{ cursor: 'default' }}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(wig.id)}
                      style={{ accentColor: '#d060dc', cursor: 'pointer' }}
                    />
                  </td>
                  <td>
                    <div className="table-row-title">{style}</div>
                    <div className="table-row-subtitle">{wig.color ?? 'Unknown'} • {wig.size ?? 'Unknown'}</div>
                  </td>
                  <td><span className={`status-pill status-${wig.status}`}>{wig.status}</span></td>
                  <td className="price-cell">${wig.price?.toFixed(2)}</td>
                  <td style={{ color: '#9ca3af', fontSize: '0.85rem' }}>{wig.barcode || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
