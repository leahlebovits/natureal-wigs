import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchSellers } from '../api';
import { Seller } from '../types';
import { useAuth } from '../AuthContext';

type SortDir = 'asc' | 'desc';
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return <span style={{ marginLeft: '0.3rem', opacity: active ? 1 : 0.3, fontSize: '0.7rem' }}>{active && dir === 'desc' ? '▼' : '▲'}</span>;
}

function toWhatsApp(phone: string) { return phone.replace(/\D/g, ''); }

function PhoneCell({ phone }: { phone?: string }) {
  if (!phone) return <span style={{ color: '#6b6570' }}>—</span>;
  const wa = toWhatsApp(phone);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}>
      <span style={{ color: '#f7f4ff', fontSize: '0.75rem' }}>{phone}</span>
      <a href={`tel:${phone}`} className="icon-action" title="Call">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.72 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.62 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.6a16 16 0 0 0 6 6l.96-.96a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
      </a>
      <a href={`sms:${phone}`} className="icon-action" title="Text">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      </a>
      <a href={`https://wa.me/${wa}`} className="icon-action icon-action-whatsapp" target="_blank" rel="noreferrer" title="WhatsApp">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
      </a>
    </div>
  );
}

function EmailCell({ email }: { email?: string }) {
  if (!email) return <span style={{ color: '#6b6570' }}>—</span>;
  return (
    <a href={`mailto:${email}`} className="contact-chip contact-chip-email" title="Send email">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
      {email}
    </a>
  );
}

export default function AdminSellersPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sortKey, setSortKey] = useState<'name' | 'work_address' | 'home_address'>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  useEffect(() => {
    if (!session) return;
    fetchSellers(session.token).then(setSellers).catch(console.error);
  }, [session]);

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sorted = useMemo(() => [...sellers].sort((a, b) => {
    const av = (a[sortKey] || '').toLowerCase();
    const bv = (b[sortKey] || '').toLowerCase();
    return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
  }), [sellers, sortKey, sortDir]);

  const th = (label: string, key: typeof sortKey) => (
    <th className="sortable" onClick={() => handleSort(key)} style={{ userSelect: 'none', whiteSpace: 'nowrap' }}>
      {label}<SortIcon active={sortKey === key} dir={sortDir} />
    </th>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Sellers</h1>
          <p>Manage the roster of sellers who work with the brand.</p>
        </div>
        <div className="page-actions">
          <button type="button" onClick={() => navigate('/admin/sellers/new')}>+ Add Seller</button>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {th('Name', 'name')}
              <th>Phone</th>
              <th>Email</th>
              {th('Billing Address', 'work_address')}
              {th('Shipping Address', 'home_address')}
            </tr>
          </thead>
          <tbody>
            {sorted.map((seller) => (
              <tr key={seller.id} className="clickable-row" onClick={() => navigate(`/admin/sellers/${seller.id}/edit`)}>
                <td>
                  <div style={{ fontWeight: 600, color: '#fff' }}>{seller.company || seller.name}</div>
                  {seller.company && seller.name && seller.name !== seller.company && (
                    <div style={{ fontSize: '0.78rem', color: '#7a7585' }}>{seller.name}</div>
                  )}
                </td>
                <td onClick={(e) => e.stopPropagation()}><PhoneCell phone={seller.phone} /></td>
                <td onClick={(e) => e.stopPropagation()}><EmailCell email={seller.email} /></td>
                <td style={{ color: '#c9b8c8', fontSize: '0.88rem' }}>{seller.work_address || '—'}</td>
                <td style={{ color: '#c9b8c8', fontSize: '0.88rem' }}>{seller.home_address || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
