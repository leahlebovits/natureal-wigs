import { useEffect, useMemo, useState } from 'react';
import { fetchAssignments, updateAssignmentStatus } from '../api';
import { Assignment } from '../types';
import { useAuth } from '../AuthContext';

const ACTION_STYLES: Record<string, React.CSSProperties> = {
  dispatch: { background: 'rgba(160,32,168,0.18)', color: '#d060dc', border: '1px solid rgba(160,32,168,0.35)' },
  received: { background: 'rgba(59,130,246,0.14)', color: '#93c5fd', border: '1px solid rgba(59,130,246,0.3)' },
  sold:     { background: 'rgba(16,185,129,0.13)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.3)' },
  returned: { background: 'rgba(239,68,68,0.12)',  color: '#fca5a5', border: '1px solid rgba(239,68,68,0.28)' },
};

function ActionBtn({ variant, label, onClick }: { variant: keyof typeof ACTION_STYLES; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{ ...ACTION_STYLES[variant], padding: '0.22rem 0.65rem', fontSize: '0.75rem', fontWeight: 600, borderRadius: '0.35rem', cursor: 'pointer' }}>
      {label}
    </button>
  );
}

type SortDir = 'asc' | 'desc';
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>{active && dir === 'desc' ? '▼' : '▲'}</span>;
}

export default function AdminAssignmentsPage() {
  const { session } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [sortKey, setSortKey] = useState<'wig_style' | 'seller_name' | 'status' | 'date'>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    if (!session) return;
    fetchAssignments(session.token).then(setAssignments).catch(console.error);
  }, [session]);

  const changeStatus = async (assignment: Assignment, status: string) => {
    if (!session) return;
    const updated = await updateAssignmentStatus(session.token, assignment.id, status).catch(console.error);
    if (updated) setAssignments((cur) => cur.map((item) => (item.id === assignment.id ? updated : item)));
  };

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sorted = useMemo(() => [...assignments].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'wig_style') cmp = (a.wig_style || '').localeCompare(b.wig_style || '');
    else if (sortKey === 'seller_name') cmp = (a.seller_name || '').localeCompare(b.seller_name || '');
    else if (sortKey === 'status') cmp = (a.status || '').localeCompare(b.status || '');
    else if (sortKey === 'date') {
      const at = a.sold_at ?? a.returned_at ?? a.dispatched_at ?? a.assigned_at ?? '';
      const bt = b.sold_at ?? b.returned_at ?? b.dispatched_at ?? b.assigned_at ?? '';
      cmp = at.localeCompare(bt);
    }
    return sortDir === 'asc' ? cmp : -cmp;
  }), [assignments, sortKey, sortDir]);

  const th = (label: string, key: typeof sortKey) => (
    <th className="sortable" onClick={() => handleSort(key)} style={{ userSelect: 'none', whiteSpace: 'nowrap' }}>
      {label}<SortIcon active={sortKey === key} dir={sortDir} />
    </th>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Assignments</h1>
          <p>Track wig assignments and update shipment or sales status from here.</p>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {th('Wig', 'wig_style')}
              {th('Seller', 'seller_name')}
              <th>Barcode</th>
              {th('Status', 'status')}
              {th('Updated', 'date')}
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((assignment) => {
              const style = assignment.wig_style || 'Unknown';
              const color = assignment.wig_color || '';
              const size = assignment.wig_size || '';
              const seller = assignment.seller_name || '—';
              const status = assignment.status;
              const timestamp = assignment.sold_at ?? assignment.returned_at ?? assignment.dispatched_at ?? assignment.assigned_at ?? '';
              const date = timestamp ? timestamp.slice(0, 10) : '—';

              return (
                <tr key={assignment.id}>
                  <td>
                    <div className="table-row-title">{style}</div>
                    {(color || size) && <div className="table-row-subtitle">{[color, size].filter(Boolean).join(' · ')}</div>}
                  </td>
                  <td style={{ fontSize: '0.88rem' }}>{seller}</td>
                  <td style={{ fontSize: '0.82rem', color: '#6b6570' }}>{assignment.barcode || '—'}</td>
                  <td><span className={`status-pill status-${status}`}>{status}</span></td>
                  <td style={{ fontSize: '0.82rem', color: '#6b6570' }}>{date}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      {status === 'pending' && <ActionBtn variant="dispatch" label="Dispatch" onClick={() => changeStatus(assignment, 'dispatched')} />}
                      {status === 'dispatched' && <ActionBtn variant="received" label="Mark received" onClick={() => changeStatus(assignment, 'assigned')} />}
                      {status === 'assigned' && <>
                        <ActionBtn variant="sold" label="Sold" onClick={() => changeStatus(assignment, 'sold')} />
                        <ActionBtn variant="returned" label="Returned" onClick={() => changeStatus(assignment, 'returned')} />
                      </>}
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
