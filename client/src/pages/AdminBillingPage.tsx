import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchBillingSummary } from '../api';
import { SellerBillingSummary } from '../types';
import { useAuth } from '../AuthContext';

type SortKey = keyof Pick<SellerBillingSummary, 'seller_name' | 'wig_count' | 'total_billed' | 'total_paid' | 'outstanding'>;
type SortDir = 'asc' | 'desc';

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return (
    <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>
      {active && dir === 'desc' ? '▼' : '▲'}
    </span>
  );
}

export default function AdminBillingPage() {
  const { session } = useAuth();
  const [rows, setRows] = useState<SellerBillingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('outstanding');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    if (!session) return;
    fetchBillingSummary(session.token)
      .then(setRows)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [session]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sorted = [...rows].sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];
    let cmp = 0;
    if (typeof av === 'string' && typeof bv === 'string') {
      cmp = av.localeCompare(bv);
    } else {
      cmp = (av as number) - (bv as number);
    }
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const totalOutstanding = rows.reduce((sum, r) => sum + r.outstanding, 0);
  const sellersWithBalance = rows.filter((r) => r.outstanding > 0).length;

  const th = (label: string, key: SortKey) => (
    <th
      className="sortable"
      onClick={() => handleSort(key)}
      style={{ userSelect: 'none', whiteSpace: 'nowrap' }}
    >
      {label}
      <SortIcon active={sortKey === key} dir={sortDir} />
    </th>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Billing</h1>
          <p>Track outstanding balances and record payments for each seller.</p>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="metric-card">
          <div className="metric-title">Total Outstanding</div>
          <div className="metric-value" style={{ color: totalOutstanding > 0 ? '#f97316' : '#10b981' }}>
            ${totalOutstanding.toFixed(2)}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-title">Sellers with Balance</div>
          <div className="metric-value">{sellersWithBalance}</div>
        </div>
        <div className="metric-card">
          <div className="metric-title">Total Sellers</div>
          <div className="metric-value">{rows.length}</div>
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {th('Seller', 'seller_name')}
                {th('Wigs on Bill', 'wig_count')}
                {th('Total Billed', 'total_billed')}
                {th('Total Paid', 'total_paid')}
                {th('Outstanding', 'outstanding')}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.seller_id}>
                  <td>
                    <div className="table-row-title">{row.seller_name || '—'}</div>
                  </td>
                  <td style={{ fontSize: '0.88rem', color: '#a09aaa' }}>{row.wig_count}</td>
                  <td style={{ fontSize: '0.9rem' }}>${row.total_billed.toFixed(2)}</td>
                  <td style={{ fontSize: '0.9rem', color: '#6ee7b7' }}>${row.total_paid.toFixed(2)}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: row.outstanding > 0 ? '#f97316' : '#10b981' }}>
                      ${row.outstanding.toFixed(2)}
                    </span>
                  </td>
                  <td>
                    <Link
                      to={`/admin/billing/${row.seller_id}`}
                      style={{
                        background: 'rgba(160,32,168,0.18)',
                        color: '#d060dc',
                        border: '1px solid rgba(160,32,168,0.35)',
                        padding: '0.22rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        borderRadius: '0.35rem',
                        textDecoration: 'none',
                        display: 'inline-block',
                      }}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#6b6570', padding: '2rem' }}>
                    No sellers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
