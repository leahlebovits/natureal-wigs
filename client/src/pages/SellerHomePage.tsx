import { useEffect, useMemo, useState } from 'react';
import { fetchAssignments } from '../api';
import { Assignment } from '../types';
import { useAuth } from '../AuthContext';

type SortDir = 'asc' | 'desc';
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>{active && dir === 'desc' ? '▼' : '▲'}</span>;
}

export default function SellerHomePage() {
  const { session } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [sortKey, setSortKey] = useState<'wig_style' | 'barcode' | 'status'>('wig_style');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  useEffect(() => {
    if (!session?.sellerId) return;
    fetchAssignments(session.token).then((data) => {
      setAssignments(data.filter((a) =>
        a.seller_id === session.sellerId && a.status === 'assigned'
      ));
    }).catch(console.error);
  }, [session]);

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
          <h1>My Wigs</h1>
          <p>Your active assigned inventory.</p>
        </div>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {th('Wig', 'wig_style')}
                {th('Barcode', 'barcode')}
                {th('Status', 'status')}
              </tr>
            </thead>
            <tbody>
              {sorted.map((assignment) => {
                const style = assignment.wig_style || (assignment as any).wig_name || 'Unknown';
                const color = assignment.wig_color || 'Unknown';
                const size = assignment.wig_size || 'Unknown';
                const status = assignment.status;
                return (
                  <tr key={assignment.id}>
                    <td>{style} / {color} / {size}</td>
                    <td>{assignment.barcode}</td>
                    <td>{status}</td>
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
