import { useEffect, useMemo, useState } from 'react';
import { fetchAssignments, updateAssignmentStatus } from '../api';
import { Assignment } from '../types';
import { useAuth } from '../AuthContext';

type SortDir = 'asc' | 'desc';
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>{active && dir === 'desc' ? '▼' : '▲'}</span>;
}

export default function SellerIncomingPage() {
  const { session } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [sortKey, setSortKey] = useState<'wig_style' | 'barcode'>('wig_style');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  useEffect(() => {
    if (!session?.sellerId) return;
    fetchAssignments(session.token, 'dispatched').then((data) => {
      setAssignments(data.filter((a) => a.seller_id === session.sellerId));
    }).catch(console.error);
  }, [session]);

  const markReceived = async (assignment: Assignment) => {
    if (!session) return;
    const updated = await updateAssignmentStatus(session.token, assignment.id, 'assigned').catch(console.error);
    if (updated) setAssignments((cur) => cur.filter((item) => item.id !== assignment.id));
  };

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sorted = useMemo(() => [...assignments].sort((a, b) => {
    const av = String((a as any)[sortKey] || '');
    const bv = String((b as any)[sortKey] || '');
    return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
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
          <h1>Incoming</h1>
          <p>Confirm receipt of your dispatched wigs.</p>
        </div>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {th('Wig', 'wig_style')}
                {th('Barcode', 'barcode')}
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((assignment) => {
                const style = assignment.wig_style || (assignment as any).wig_name || 'Unknown';
                const color = assignment.wig_color || 'Unknown';
                const size = assignment.wig_size || 'Unknown';
                return (
                  <tr key={assignment.id}>
                    <td>{style} / {color} / {size}</td>
                    <td>{assignment.barcode}</td>
                    <td><button onClick={() => markReceived(assignment)}>Mark as received</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
