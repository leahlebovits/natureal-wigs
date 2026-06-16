import { useEffect, useMemo, useState } from 'react';
import { fetchAssignments, fetchSellers, updateAssignmentStatus } from '../api';
import { Assignment, Seller } from '../types';

type SortDir = 'asc' | 'desc';
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>{active && dir === 'desc' ? '▼' : '▲'}</span>;
}
import { useAuth } from '../AuthContext';

const STATUS_FILTERS = [
  { value: 'pending', label: 'Pending' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'assigned', label: 'Received' },
];

export default function AdminShipmentsPage({ defaultStatus = 'pending' }: { defaultStatus?: string }) {
  const { session } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(defaultStatus);
  const [loading, setLoading] = useState(false);
  const [sortKey, setSortKey] = useState<'wig_style' | 'seller_name' | 'status' | 'date'>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [error, setError] = useState('');

  const loadShipments = async () => {
    if (!session) return;
    setError('');
    setLoading(true);
    try {
      const [assignmentsResponse, sellersResponse] = await Promise.all([
        fetchAssignments(session.token, statusFilter),
        fetchSellers(session.token),
      ]);
      setAssignments(assignmentsResponse);
      setSellers(sellersResponse);
    } catch (err: any) {
      setError(err?.message || 'Unable to load shipment data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadShipments(); }, [session, statusFilter]);

  const sellerMap = useMemo(() => new Map(sellers.map((s) => [s.id, s])), [sellers]);

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const filteredAssignments = useMemo(() => {
    const filtered = assignments.filter((a) => {
      const q = `${a.wig_style} ${a.wig_color} ${a.wig_size} ${a.seller_name}`.toLowerCase();
      return q.includes(search.toLowerCase());
    });
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'wig_style') cmp = (a.wig_style || '').localeCompare(b.wig_style || '');
      else if (sortKey === 'seller_name') cmp = (a.seller_name || '').localeCompare(b.seller_name || '');
      else if (sortKey === 'status') cmp = (a.status || '').localeCompare(b.status || '');
      else if (sortKey === 'date') {
        const at = a.dispatched_at ?? a.assigned_at ?? '';
        const bt = b.dispatched_at ?? b.assigned_at ?? '';
        cmp = at.localeCompare(bt);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [assignments, search, sortKey, sortDir]);

  const dispatchAssignment = async (assignment: Assignment) => {
    if (!session) return;
    const updated = await updateAssignmentStatus(session.token, assignment.id, 'dispatched').catch(console.error);
    if (updated) setAssignments((cur) => cur.map((item) => (item.id === assignment.id ? updated : item)));
  };

  const printLabel = (assignment: Assignment) => {
    const seller = sellerMap.get(assignment.seller_id);
    const shipTo = seller?.home_address || seller?.work_address || '';
    const sellerName = assignment.seller_name || seller?.name || '';
    const wigDesc = [assignment.wig_style, assignment.wig_color, assignment.wig_size].filter(Boolean).join(' · ');
    const barcode = assignment.barcode || '';

    const html = `<!doctype html>
<html>
<head>
  <title>Shipping Label</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 12px;
      color: #000;
      background: #fff;
    }
    .label {
      width: 4in;
      min-height: 6in;
      border: 2px solid #000;
      padding: 0;
      margin: 0.25in auto;
      display: flex;
      flex-direction: column;
    }
    .label-header {
      background: #000;
      color: #fff;
      text-align: center;
      font-size: 10px;
      font-weight: bold;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      padding: 4px 8px;
    }
    .label-section {
      padding: 10px 12px;
      border-bottom: 1.5px solid #000;
    }
    .label-section:last-child { border-bottom: none; }
    .section-title {
      font-size: 9px;
      font-weight: bold;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #555;
      margin-bottom: 4px;
    }
    .address-name {
      font-size: 15px;
      font-weight: bold;
      line-height: 1.3;
      margin-bottom: 2px;
    }
    .address-line {
      font-size: 13px;
      line-height: 1.4;
      white-space: pre-line;
    }
    .from-name { font-size: 12px; font-weight: bold; }
    .from-line { font-size: 11px; color: #333; }
    .wig-row { display: flex; justify-content: space-between; margin-top: 3px; }
    .wig-value { font-size: 13px; font-weight: bold; }
    .barcode-section {
      padding: 10px 12px;
      text-align: center;
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    .barcode-text {
      font-family: 'Courier New', monospace;
      font-size: 18px;
      font-weight: bold;
      letter-spacing: 0.15em;
    }
    .barcode-label { font-size: 9px; color: #666; text-transform: uppercase; letter-spacing: 0.08em; }
    @media print {
      body { margin: 0; }
      .label { margin: 0; border: 2px solid #000; width: 100%; min-height: 100vh; }
    }
  </style>
</head>
<body>
  <div class="label">
    <div class="label-header">Natureal Paris · Shipping Label</div>

    <div class="label-section">
      <div class="section-title">From</div>
      <div class="from-name">Natureal Wigs</div>
      <div class="from-line">919 E 24th St</div>
    </div>

    <div class="label-section" style="flex:1; padding: 14px 12px;">
      <div class="section-title">Ship To</div>
      <div class="address-name">${sellerName}</div>
      <div class="address-line">${shipTo || 'Address not on file'}</div>
    </div>

    <div class="label-section">
      <div class="section-title">Contents</div>
      <div class="wig-value">${wigDesc}</div>
      <div class="wig-row">
        <span style="font-size:11px;color:#555;">Status</span>
        <span style="font-size:11px;font-weight:bold;text-transform:capitalize;">${assignment.status}</span>
      </div>
    </div>

    ${barcode ? `
    <div class="barcode-section">
      <div class="barcode-label">Barcode</div>
      <div class="barcode-text">${barcode}</div>
    </div>` : ''}
  </div>
  <script>window.onload = () => { window.print(); }<\/script>
</body>
</html>`;

    const w = window.open('', '_blank', 'width=640,height=800');
    if (w) { w.document.write(html); w.document.close(); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Pending Shipments</h1>
          <p>{filteredAssignments.length} of {assignments.length} shipments</p>
        </div>
        <div className="page-actions">
          <input
            type="search"
            placeholder="Search wig or seller…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 260 }}
          />
        </div>
      </div>

      <div className="filter-chips">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className={`filter-chip${statusFilter === f.value ? ' filter-chip-active' : ''}`}
            onClick={() => setStatusFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <div className="error-card">{error}</div>}
      {loading && <div className="status-line">Loading…</div>}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {(['wig_style', 'seller_name', 'status', 'date'] as const).map((key, i) => (
                <th key={key} className="sortable" onClick={() => handleSort(key)} style={{ userSelect: 'none', whiteSpace: 'nowrap' }}>
                  {['Wig / Item', 'Seller', 'Status', 'Updated'][i]}
                  <SortIcon active={sortKey === key} dir={sortDir} />
                </th>
              ))}
              <th>Ship-to Address</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAssignments.map((assignment) => {
              const seller = sellerMap.get(assignment.seller_id);
              const address = seller?.home_address || seller?.work_address || '—';
              const updatedAt = (assignment.dispatched_at ?? assignment.assigned_at ?? '').slice(0, 10);
              return (
                <tr key={assignment.id}>
                  <td>
                    <div className="table-row-title">{assignment.wig_style}</div>
                    <div className="table-row-subtitle">{assignment.wig_color} • {assignment.wig_size}</div>
                  </td>
                  <td>
                    <div className="table-row-title">{assignment.seller_name}</div>
                    <div className="table-row-subtitle">{seller?.phone ?? ''}</div>
                  </td>
                  <td>
                    <span className={`status-pill ${assignment.status === 'pending' ? 'status-assigned' : assignment.status === 'dispatched' ? 'status-available' : 'status-sold'}`}>
                      {assignment.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.83rem', color: '#6b6570' }}>{updatedAt || '—'}</td>
                  <td style={{ fontSize: '0.83rem', color: '#c9b8c8' }}>{address}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button type="button" className="secondary-button" style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }} onClick={() => printLabel(assignment)}>
                        Label
                      </button>
                      {assignment.status === 'pending' && (
                        <button type="button" style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }} onClick={() => dispatchAssignment(assignment)}>
                          Dispatch
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
