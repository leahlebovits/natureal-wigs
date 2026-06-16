import { useEffect, useMemo, useState } from 'react';
import { fetchWigRequests, updateWigRequest, fetchRecallRequests } from '../api';
import { WigRequest, RecallRequest } from '../types';
import { useAuth } from '../AuthContext';

type SortDir = 'asc' | 'desc';
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>{active && dir === 'desc' ? '▼' : '▲'}</span>;
}

function SectionTitle({ label, count }: { label: string; count: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
      <span style={{ fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#7a7585' }}>{label}</span>
      <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '0.08rem 0.45rem', borderRadius: '999px', background: 'rgba(160,32,168,0.18)', color: '#d060dc' }}>{count}</span>
    </div>
  );
}

export default function AdminRequestsPage() {
  const { session } = useAuth();
  const [requests, setRequests] = useState<WigRequest[]>([]);
  const [recalls, setRecalls] = useState<RecallRequest[]>([]);
  const [reqSort, setReqSort] = useState<'seller_name' | 'style' | 'quantity' | 'status'>('seller_name');
  const [reqDir, setReqDir] = useState<SortDir>('asc');
  const [recSort, setRecSort] = useState<'seller_name' | 'wig_name' | 'status'>('seller_name');
  const [recDir, setRecDir] = useState<SortDir>('asc');

  useEffect(() => {
    if (!session) return;
    fetchWigRequests(session.token).then(setRequests).catch(console.error);
    fetchRecallRequests(session.token).then(setRecalls).catch(console.error);
  }, [session]);

  const updateStatus = async (id: number, status: string) => {
    if (!session) return;
    const updated = await updateWigRequest(session.token, id, status).catch(console.error);
    if (updated) setRequests((cur) => cur.map((item) => (item.id === id ? updated : item)));
  };

  const handleReqSort = (key: typeof reqSort) => {
    if (reqSort === key) setReqDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setReqSort(key); setReqDir('asc'); }
  };
  const handleRecSort = (key: typeof recSort) => {
    if (recSort === key) setRecDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setRecSort(key); setRecDir('asc'); }
  };

  const sortedReqs = useMemo(() => [...requests].sort((a, b) => {
    let cmp = reqSort === 'quantity' ? a.quantity - b.quantity : (String((a as any)[reqSort] || '')).localeCompare(String((b as any)[reqSort] || ''));
    return reqDir === 'asc' ? cmp : -cmp;
  }), [requests, reqSort, reqDir]);

  const sortedRecs = useMemo(() => [...recalls].sort((a, b) => {
    const av = String((a as any)[recSort] || '');
    const bv = String((b as any)[recSort] || '');
    return recDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
  }), [recalls, recSort, recDir]);

  const reqTh = (label: string, key: typeof reqSort) => (
    <th className="sortable" onClick={() => handleReqSort(key)} style={{ userSelect: 'none', whiteSpace: 'nowrap' }}>
      {label}<SortIcon active={reqSort === key} dir={reqDir} />
    </th>
  );
  const recTh = (label: string, key: typeof recSort) => (
    <th className="sortable" onClick={() => handleRecSort(key)} style={{ userSelect: 'none', whiteSpace: 'nowrap' }}>
      {label}<SortIcon active={recSort === key} dir={recDir} />
    </th>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Wig Requests</h1>
          <p>Review seller stock requests and manage recalls.</p>
        </div>
      </div>

      <SectionTitle label="Pending Requests" count={requests.length} />
      <div className="table-scroll" style={{ marginBottom: '1.25rem' }}>
        <table>
          <thead>
            <tr>
              {reqTh('Seller', 'seller_name')}
              {reqTh('Wig', 'style')}
              {reqTh('Qty', 'quantity')}
              {reqTh('Status', 'status')}
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {sortedReqs.length === 0 ? (
              <tr><td colSpan={5} style={{ color: '#6b6570', fontSize: '0.83rem', padding: '0.75rem 0.85rem' }}>No pending requests.</td></tr>
            ) : sortedReqs.map((req) => (
              <tr key={req.id}>
                <td style={{ fontSize: '0.88rem' }}>{req.seller_name}</td>
                <td>
                  <div className="table-row-title">{req.style}</div>
                  <div className="table-row-subtitle">{[req.color, req.size].filter(Boolean).join(' · ')}</div>
                </td>
                <td style={{ fontSize: '0.88rem' }}>{req.quantity}</td>
                <td><span className={`status-pill status-${req.status}`}>{req.status}</span></td>
                <td>
                  {req.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="button" onClick={() => updateStatus(req.id, 'approved')} style={{ padding: '0.22rem 0.65rem', fontSize: '0.75rem', fontWeight: 600, borderRadius: '0.35rem', background: 'rgba(16,185,129,0.13)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.3)', cursor: 'pointer' }}>Approve</button>
                      <button type="button" onClick={() => updateStatus(req.id, 'declined')} style={{ padding: '0.22rem 0.65rem', fontSize: '0.75rem', fontWeight: 600, borderRadius: '0.35rem', background: 'rgba(239,68,68,0.12)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.28)', cursor: 'pointer' }}>Decline</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SectionTitle label="Recall Requests" count={recalls.length} />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {recTh('Seller', 'seller_name')}
              {recTh('Wig', 'wig_name')}
              <th>Barcode</th>
              {recTh('Status', 'status')}
            </tr>
          </thead>
          <tbody>
            {sortedRecs.length === 0 ? (
              <tr><td colSpan={4} style={{ color: '#6b6570', fontSize: '0.83rem', padding: '0.75rem 0.85rem' }}>No recall requests.</td></tr>
            ) : sortedRecs.map((recall) => (
              <tr key={recall.id}>
                <td style={{ fontSize: '0.88rem' }}>{recall.seller_name}</td>
                <td>
                  <div className="table-row-title">{recall.wig_name}</div>
                  <div className="table-row-subtitle">{[recall.wig_color, recall.wig_size].filter(Boolean).join(' · ')}</div>
                </td>
                <td style={{ fontSize: '0.82rem', color: '#6b6570' }}>{recall.barcode || '—'}</td>
                <td><span className={`status-pill status-${recall.status}`}>{recall.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
