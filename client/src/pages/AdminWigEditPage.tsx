import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createWig, fetchWig, updateWig } from '../api';
import { Wig } from '../types';
import { useAuth } from '../AuthContext';

const STATUS_OPTIONS = [
  { value: 'available', label: 'Available', color: '#a5f0ff', bg: 'rgba(96,221,255,0.12)' },
  { value: 'assigned', label: 'Assigned', color: '#ffdf9c', bg: 'rgba(255,188,73,0.12)' },
  { value: 'sold', label: 'Sold', color: '#b9ffde', bg: 'rgba(84,255,172,0.12)' },
  { value: 'returned', label: 'Returned', color: '#ffb5c8', bg: 'rgba(255,104,146,0.12)' },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="form-field">
      <label className="form-label">{label}</label>
      {children}
    </div>
  );
}

const defaultForm: Partial<Wig> = {
  style: '',
  color: '',
  size: '',
  barcode: '',
  price: 0,
  status: 'available',
};

export default function AdminWigEditPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const params = useParams();
  const isNew = !params.id;
  const [form, setForm] = useState<Partial<Wig>>(defaultForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session || !params.id) return;
    fetchWig(session.token, params.id)
      .then((wig) => setForm(wig))
      .catch((err) => setError(err.message));
  }, [session, params.id]);

  const handleSave = async () => {
    if (!session) return;
    setError('');
    setSaving(true);
    try {
      const payload = {
        style: form.style,
        color: form.color,
        size: form.size,
        barcode: form.barcode,
        status: form.status,
        price: Number(form.price) || 0,
      };
      if (isNew) {
        await createWig(session.token, payload);
      } else if (params.id) {
        await updateWig(session.token, params.id, payload);
      }
      navigate('/admin/inventory');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save wig');
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof Wig) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isNew ? 'Add New Wig' : 'Edit Wig'}</h1>
          <p>{isNew ? 'Fill in the details below to add this wig to inventory.' : 'Update the wig details and save.'}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="secondary-button" onClick={() => navigate('/admin/inventory')}>
            Cancel
          </button>
          <button type="button" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Add to Inventory' : 'Save Changes'}
          </button>
        </div>
      </div>

      {error && <div className="error-card" style={{ marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1rem', alignItems: 'start' }}>

        {/* Left column — item details */}
        <div className="card">
          <div className="wig-form-section-title">Item Details</div>
          <div className="wig-form-grid">
            <Field label="Style / Name">
              <input
                value={form.style || (form as any).name || ''}
                placeholder="e.g. Body Wave, Straight, Curly…"
                onChange={set('style')}
              />
            </Field>
            <Field label="Color">
              <input
                value={form.color || ''}
                placeholder="e.g. Natural Black, Blonde, Burgundy…"
                onChange={set('color')}
              />
            </Field>
            <Field label="Size">
              <input
                value={form.size || ''}
                placeholder='e.g. 12", 16", 20"…'
                onChange={set('size')}
              />
            </Field>
            <Field label="Barcode">
              <input
                value={form.barcode || ''}
                placeholder="Leave blank to auto-generate"
                onChange={set('barcode')}
              />
            </Field>
          </div>
        </div>

        {/* Right column — pricing & status */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card">
            <div className="wig-form-section-title">Pricing</div>
            <Field label="Price (USD)">
              <div className="price-input-wrap">
                <span className="price-input-symbol">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price ?? 0}
                  placeholder="0.00"
                  onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
                  style={{ paddingLeft: '2rem' }}
                />
              </div>
            </Field>
          </div>

          <div className="card">
            <div className="wig-form-section-title">Status</div>
            <div className="status-selector">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`status-option${form.status === opt.value ? ' status-option-active' : ''}`}
                  style={form.status === opt.value ? { background: opt.bg, color: opt.color, borderColor: opt.color + '55' } : {}}
                  onClick={() => setForm((f) => ({ ...f, status: opt.value }))}
                >
                  <span
                    className="status-option-dot"
                    style={{ background: form.status === opt.value ? opt.color : 'rgba(255,255,255,0.2)' }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
