import { useEffect, useState } from 'react';
import { fetchUsers, createUser, deleteUser, fetchSellers, AppUser } from '../api';
import { Seller } from '../types';
import { useAuth } from '../AuthContext';

interface CreateModalProps {
  sellers: Seller[];
  onClose: () => void;
  onSave: (payload: { email: string; password: string; role: 'admin' | 'seller'; seller_id?: string }) => Promise<void>;
}

function CreateModal({ sellers, onClose, onSave }: CreateModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'seller'>('seller');
  const [sellerId, setSellerId] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!email.trim()) { setErr('Email is required.'); return; }
    if (password.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (role === 'seller' && !sellerId) { setErr('Select a seller to link this account to.'); return; }
    setSaving(true);
    try {
      await onSave({ email: email.trim(), password, role, seller_id: role === 'seller' ? sellerId : undefined });
    } catch (e: any) {
      setErr(e?.message || 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const labelStyle: React.CSSProperties = { fontSize: '0.8rem', color: '#a09aaa', display: 'block', marginBottom: '0.3rem' };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginBottom: '1.25rem' }}>Create Account</h2>
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          <div>
            <label style={labelStyle}>Email</label>
            <input
              type="email"
              placeholder="user@example.com"
              value={email}
              autoFocus
              onChange={(e) => { setEmail(e.target.value); setErr(''); }}
            />
          </div>
          <div>
            <label style={labelStyle}>Temporary Password</label>
            <input
              type="password"
              placeholder="Min. 6 characters"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErr(''); }}
            />
          </div>
          <div>
            <label style={labelStyle}>Role</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {(['seller', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => { setRole(r); setSellerId(''); setErr(''); }}
                  style={{
                    flex: 1,
                    padding: '0.45rem',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    borderRadius: '0.4rem',
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                    background: role === r ? 'rgba(160,32,168,0.25)' : 'rgba(255,255,255,0.05)',
                    color: role === r ? '#d060dc' : '#a09aaa',
                    border: role === r ? '1px solid rgba(160,32,168,0.5)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          {role === 'seller' && (
            <div>
              <label style={labelStyle}>Link to Seller</label>
              <select
                value={sellerId}
                onChange={(e) => { setSellerId(e.target.value); setErr(''); }}
                style={{
                  width: '100%',
                  padding: '0.55rem 0.85rem',
                  fontSize: '0.85rem',
                  background: 'rgba(255,255,255,0.06)',
                  color: '#f7f4ff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '0.6rem',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="" style={{ background: '#1a0a10' }}>Select seller…</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id} style={{ background: '#1a0a10' }}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {err && <p style={{ color: '#fca5a5', fontSize: '0.82rem' }}>{err}</p>}
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button type="button" onClick={handleSave} disabled={saving} style={{ flex: 1 }}>
            {saving ? 'Creating…' : 'Create Account'}
          </button>
          <button type="button" className="secondary-button" onClick={onClose} style={{ flex: 1 }}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  const { session } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const [u, s] = await Promise.all([fetchUsers(session.token), fetchSellers(session.token)]);
      setUsers(u);
      setSellers(s);
    } catch (e: any) {
      setError(e?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [session]);

  const sellerMap = new Map(sellers.map((s) => [s.id, s.name]));

  const handleCreate = async (payload: { email: string; password: string; role: 'admin' | 'seller'; seller_id?: string }) => {
    if (!session) return;
    await createUser(session.token, payload);
    setShowModal(false);
    load();
  };

  const handleDelete = async (user: AppUser) => {
    if (!session || !confirm(`Delete account for ${user.email}? This cannot be undone.`)) return;
    try {
      await deleteUser(session.token, user.id);
      setUsers((cur) => cur.filter((u) => u.id !== user.id));
    } catch (e: any) {
      setError(e?.message || 'Failed to delete user.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Users</h1>
          <p>Manage login accounts and role access.</p>
        </div>
        <div className="page-actions">
          <button type="button" onClick={() => setShowModal(true)}>+ Create Account</button>
        </div>
      </div>

      {error && <div className="error-card">{error}</div>}
      {loading && <div className="status-line">Loading…</div>}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Role</th>
              <th>Linked Seller</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td style={{ fontWeight: 600, color: '#fff' }}>{u.email}</td>
                <td>
                  <span className={`status-pill ${u.role === 'admin' ? 'status-available' : 'status-assigned'}`}>
                    {u.role ?? '—'}
                  </span>
                </td>
                <td style={{ fontSize: '0.85rem', color: '#cc88d4' }}>
                  {u.seller_id ? (sellerMap.get(u.seller_id) ?? u.seller_id) : '—'}
                </td>
                <td style={{ fontSize: '0.82rem', color: '#6b6570' }}>
                  {u.created_at ? u.created_at.slice(0, 10) : '—'}
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => handleDelete(u)}
                    style={{
                      padding: '0.22rem 0.65rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      borderRadius: '0.35rem',
                      background: 'rgba(239,68,68,0.12)',
                      color: '#fca5a5',
                      border: '1px solid rgba(239,68,68,0.28)',
                      cursor: 'pointer',
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={5} style={{ color: '#6b6570', padding: '1.5rem', textAlign: 'center' }}>
                  No accounts yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <CreateModal
          sellers={sellers}
          onClose={() => setShowModal(false)}
          onSave={handleCreate}
        />
      )}
    </div>
  );
}
