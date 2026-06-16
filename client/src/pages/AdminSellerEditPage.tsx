import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createSeller, fetchSeller, updateSeller } from '../api';
import { Seller } from '../types';
import { useAuth } from '../AuthContext';

function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="form-field">
      <label className="form-label">
        <span className="form-label-icon">{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}

const IconUser = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
  </svg>
);
const IconPhone = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.72 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.62 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.6a16 16 0 0 0 6 6l.96-.96a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);
const IconMail = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
  </svg>
);
const IconBuilding = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="1" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </svg>
);
const IconHome = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const defaultForm: Partial<Seller> = { company: '', name: '', phone: '', phone_2: '', email: '', work_address: '', home_address: '' };

export default function AdminSellerEditPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const params = useParams();
  const isNew = !params.id;
  const [form, setForm] = useState<Partial<Seller>>(defaultForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session || !params.id) return;
    fetchSeller(session.token, params.id)
      .then((seller) => setForm(seller))
      .catch((err) => setError(err.message));
  }, [session, params.id]);

  const handleSave = async () => {
    if (!session) return;
    setError('');
    setSaving(true);
    try {
      const payload = { company: form.company, name: form.name, phone: form.phone, phone_2: form.phone_2, email: form.email, work_address: form.work_address, home_address: form.home_address };
      if (isNew) {
        await createSeller(session.token, payload);
      } else if (params.id) {
        await updateSeller(session.token, params.id, payload);
      }
      navigate('/admin/sellers');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save seller');
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof Seller) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isNew ? 'Add Seller' : 'Edit Seller'}</h1>
          <p>{isNew ? "Fill in the seller's contact details and save." : 'Update seller information and save changes.'}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="secondary-button" onClick={() => navigate('/admin/sellers')}>
            Cancel
          </button>
          <button type="button" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Add Seller' : 'Save Changes'}
          </button>
        </div>
      </div>

      {error && <div className="error-card" style={{ marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'start' }}>

        {/* Left — contact info */}
        <div className="card">
          <div className="wig-form-section-title">Contact Info</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <Field label="Company / Business Name" icon={<IconBuilding />}>
              <input
                value={form.company || ''}
                placeholder="e.g. Abstrax Hair Designs"
                onChange={set('company')}
              />
            </Field>
            <Field label="Contact Name" icon={<IconUser />}>
              <input
                value={form.name || ''}
                placeholder="e.g. Jerry Smith"
                onChange={set('name')}
              />
            </Field>
            <Field label="Main Phone" icon={<IconPhone />}>
              <input
                type="tel"
                value={form.phone || ''}
                placeholder="e.g. 914-723-0034"
                onChange={set('phone')}
              />
            </Field>
            <Field label="Alt. Phone" icon={<IconPhone />}>
              <input
                type="tel"
                value={form.phone_2 || ''}
                placeholder="e.g. 914-723-0035"
                onChange={set('phone_2')}
              />
            </Field>
            <Field label="Email Address" icon={<IconMail />}>
              <input
                type="email"
                value={form.email || ''}
                placeholder="e.g. info@example.com"
                onChange={set('email')}
              />
            </Field>
          </div>
        </div>

        {/* Right — addresses */}
        <div className="card">
          <div className="wig-form-section-title">Addresses</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <Field label="Billing Address" icon={<IconBuilding />}>
              <textarea
                value={form.work_address || ''}
                placeholder="Street, City, State, ZIP"
                rows={3}
                onChange={set('work_address')}
                style={{ resize: 'vertical' }}
              />
            </Field>
            <Field label="Shipping Address" icon={<IconHome />}>
              <textarea
                value={form.home_address || ''}
                placeholder="Street, City, State, ZIP (if different from billing)"
                rows={3}
                onChange={set('home_address')}
                style={{ resize: 'vertical' }}
              />
            </Field>
          </div>
        </div>

      </div>
    </div>
  );
}
