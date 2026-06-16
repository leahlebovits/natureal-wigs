import { useEffect, useState } from 'react';
import { fetchDashboard } from '../api';
import { useAuth } from '../AuthContext';

function fmt(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(value);
}

function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const R = 70;
  const SW = 32;
  const C = 2 * Math.PI * R;
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  if (total === 0) {
    return (
      <svg viewBox="-100 -100 200 200" style={{ width: '100%', maxWidth: 200, display: 'block', margin: '0 auto' }}>
        <circle r={R} cx={0} cy={0} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={SW} />
      </svg>
    );
  }

  let cumulative = 0;
  const arcs = segments.map((s) => {
    const dashLen = (s.value / total) * C;
    const dashOffset = C - cumulative;
    const arc = { ...s, dashLen, dashOffset };
    cumulative += dashLen;
    return arc;
  });

  return (
    <svg viewBox="-100 -100 200 200" style={{ width: '100%', maxWidth: 200, display: 'block', margin: '0 auto' }}>
      {arcs.map((arc) => (
        <circle
          key={arc.label}
          r={R}
          cx={0}
          cy={0}
          fill="none"
          stroke={arc.color}
          strokeWidth={SW}
          strokeDasharray={`${arc.dashLen} ${C - arc.dashLen}`}
          strokeDashoffset={arc.dashOffset}
          transform="rotate(-90)"
        />
      ))}
    </svg>
  );
}

function BarChart({ bars, yMax, yMin }: { bars: { label: string; value: number; color: string }[]; yMax: number; yMin: number }) {
  const chartH = 160;
  const range = Math.max(yMax - yMin, 1);
  const zeroY = ((yMax - 0) / range) * chartH; // px from top where zero sits
  const step = (yMax - yMin) / 4;
  const ticks = [yMax, yMax - step, yMax - step * 2, yMax - step * 3, yMin];

  return (
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'stretch' }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingBottom: '2rem', minWidth: 52, textAlign: 'right' }}>
        {ticks.map((t, i) => (
          <span key={i} style={{ fontSize: '0.72rem', color: t < 0 ? '#f87171' : '#6b7280', lineHeight: 1 }}>
            {t < 0 ? '-' : ''}${Math.abs(t) >= 1000 ? `${Math.round(Math.abs(t) / 1000)}k` : Math.round(Math.abs(t))}
          </span>
        ))}
      </div>
      <div style={{ flex: 1, borderLeft: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ position: 'relative', height: chartH }}>
          {ticks.map((t, i) => (
            <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: `${(i / (ticks.length - 1)) * 100}%`, borderTop: `1px solid ${t === 0 ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)'}` }} />
          ))}
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', gap: '1.25rem', padding: '0 1rem', paddingBottom: `${chartH - zeroY}px` }}>
            {bars.map((b) => {
              const barH = (Math.abs(b.value) / range) * chartH;
              const isNegative = b.value < 0;
              return (
                <div key={b.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
                  {isNegative && (
                    <div style={{ height: `${barH}px`, background: '#ef4444', borderRadius: '0 0 6px 6px', marginTop: `${chartH - zeroY}px`, transform: 'translateY(100%)', position: 'absolute', width: 'calc((100% - 2rem) / 3)', minHeight: barH > 0 ? 4 : 0 }} />
                  )}
                  {!isNegative && (
                    <div style={{ height: `${barH}px`, background: b.color, borderRadius: '6px 6px 0 0', minHeight: b.value > 0 ? 4 : 0 }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1.25rem', padding: '0.5rem 1rem 0' }}>
          {bars.map((b) => (
            <span key={b.label} style={{ flex: 1, textAlign: 'center', fontSize: '0.8rem', color: b.value < 0 ? '#f87171' : '#9ca3af' }}>
              {b.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricIcon({ children, bgColor }: { children: React.ReactNode; bgColor: string }) {
  return (
    <div style={{ background: bgColor, borderRadius: '50%', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {children}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { session } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    fetchDashboard(session.token)
      .then(setStats)
      .catch((err) => setError(err.message));
  }, [session]);

  const inventorySegments = stats
    ? [
        { label: 'Available', value: stats.available_wigs ?? 0, color: '#d060dc' },
        { label: 'Assigned', value: stats.assigned_wigs ?? 0, color: '#a020a8' },
        { label: 'Sold', value: stats.sold_wigs ?? 0, color: '#7b1088' },
        { label: 'Returned', value: stats.returned_wigs ?? 0, color: '#b45309' },
      ]
    : [];

  const financialBars = stats
    ? [
        { label: 'Revenue', value: stats.total_revenue ?? 0, color: '#a020a8' },
        { label: 'Cost', value: stats.inventory_cost ?? 0, color: '#b45309' },
        { label: 'Profit', value: stats.total_profit ?? 0, color: (stats.total_profit ?? 0) >= 0 ? '#d060dc' : '#ef4444' },
      ]
    : [];

  const financialMax = Math.max(...financialBars.map((b) => b.value), 0);
  const financialMin = Math.min(...financialBars.map((b) => b.value), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Overview</h1>
          <p>Track your inventory health and sales performance.</p>
        </div>
      </div>

      {error && <div className="error-card">{error}</div>}

      {!stats ? (
        <div style={{ color: 'var(--muted)' }}>Loading…</div>
      ) : (
        <>
          <div className="metric-grid" style={{ marginBottom: '0.75rem' }}>
            <div className="metric-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="metric-title">Total Profit</div>
                  <div className="metric-value">{fmt(stats.total_profit ?? 0)}</div>
                  <div style={{ marginTop: '0.75rem', color: '#a3e635', fontSize: '0.85rem' }}>↗ Net margin</div>
                </div>
                <MetricIcon bgColor="rgba(158,32,168,0.18)">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d090d8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                    <polyline points="17 6 23 6 23 12" />
                  </svg>
                </MetricIcon>
              </div>
            </div>

            <div className="metric-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="metric-title">Total Revenue</div>
                  <div className="metric-value">{fmt(stats.total_revenue ?? 0)}</div>
                </div>
                <MetricIcon bgColor="rgba(158,32,168,0.18)">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d090d8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="1" x2="12" y2="23" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </MetricIcon>
              </div>
            </div>

            <div className="metric-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="metric-title">Inventory Cost</div>
                  <div className="metric-value">{fmt(stats.inventory_cost ?? 0)}</div>
                </div>
                <MetricIcon bgColor="rgba(180,83,9,0.18)">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  </svg>
                </MetricIcon>
              </div>
            </div>

            <div className="metric-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="metric-title">Total Wigs</div>
                  <div className="metric-value">{stats.total_wigs}</div>
                  <div style={{ marginTop: '0.75rem', color: '#9ca3af', fontSize: '0.85rem' }}>{stats.available_wigs} available</div>
                </div>
                <MetricIcon bgColor="rgba(255,255,255,0.06)">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                    <line x1="7" y1="7" x2="7.01" y2="7" />
                  </svg>
                </MetricIcon>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="card">
              <h3 style={{ color: '#f7f4ff', marginBottom: '1.5rem', fontSize: '1.05rem', fontWeight: 600 }}>Inventory Status</h3>
              <DonutChart segments={inventorySegments} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem 1.25rem', marginTop: '1.25rem', justifyContent: 'center' }}>
                {inventorySegments.map((s) => (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: '#d1d5db' }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: s.color, display: 'inline-block', flexShrink: 0 }} />
                    {s.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ color: '#f7f4ff', marginBottom: '1.5rem', fontSize: '1.05rem', fontWeight: 600 }}>Financial Overview</h3>
              <BarChart bars={financialBars} yMax={financialMax} yMin={financialMin} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
