import { useEffect, useRef, useState } from 'react';
import { scanBarcode, scanReceive, scanAssign, scanReturn, fetchSellers, updateWig } from '../api';
import { Seller } from '../types';
import { useAuth } from '../AuthContext';

type ScanResult =
  | { type: 'wig'; wig: any; assignment: any | null }
  | { type: 'order_barcode'; order_id: string; order_status: string; style: string; color: string; size: string; barcode: string }
  | { type: 'unknown'; barcode: string };

function ResultCard({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ padding: '0.85rem 1rem', borderRadius: '0.6rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
      {children}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#7a7585', marginBottom: '0.35rem' }}>{children}</div>;
}

function WigMeta({ wig }: { wig: any }) {
  return (
    <div style={{ marginBottom: '0.65rem' }}>
      <div style={{ fontWeight: 700, fontSize: '1rem', color: '#fff', marginBottom: '0.1rem' }}>{wig.style ?? wig.name}</div>
      <div style={{ fontSize: '0.83rem', color: '#cc88d4', marginBottom: '0.1rem' }}>{wig.color} · {wig.size}</div>
      <div style={{ fontSize: '0.75rem', color: '#6b6570' }}>Barcode {wig.barcode}</div>
    </div>
  );
}

export default function AdminScanPage() {
  const { session } = useAuth();
  const [barcode, setBarcode] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraAvailable, setCameraAvailable] = useState(false);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [selectedSeller, setSelectedSeller] = useState('');
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const scanningRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const Detector = (window as any).BarcodeDetector;
    if (!navigator.mediaDevices || !Detector) { setCameraAvailable(false); return; }
    Detector.getSupportedFormats()
      .then((f: string[]) => setCameraAvailable(f.length > 0))
      .catch(() => setCameraAvailable(false));
  }, []);

  useEffect(() => {
    if (!session) return;
    fetchSellers(session.token).then(setSellers).catch(console.error);
  }, [session]);

  useEffect(() => {
    if (!cameraActive) { stopCamera(); return; }
    const startCamera = async () => {
      if (!navigator.mediaDevices || !videoRef.current) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        trackRef.current = stream.getVideoTracks()[0];
        scanLoop();
      } catch { setFeedback({ type: 'error', msg: 'Unable to access camera.' }); setCameraActive(false); }
    };
    startCamera();
    return () => stopCamera();
  }, [cameraActive]);

  const stopCamera = () => {
    trackRef.current?.stop(); trackRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    scanningRef.current = false;
  };

  const scanLoop = async () => {
    if (!videoRef.current || scanningRef.current) return;
    scanningRef.current = true;
    const Detector = (window as any).BarcodeDetector;
    if (!Detector) { scanningRef.current = false; return; }
    const detector = new Detector({ formats: ['qr_code', 'ean_13', 'code_128', 'code_39', 'upc_a', 'upc_e'] });
    const frame = async () => {
      if (!videoRef.current || !cameraActive) { scanningRef.current = false; return; }
      try {
        const barcodes = await detector.detect(videoRef.current);
        if (barcodes.length > 0 && barcodes[0].rawValue) {
          await doScan(barcodes[0].rawValue);
          scanningRef.current = false;
        } else requestAnimationFrame(frame);
      } catch { requestAnimationFrame(frame); }
    };
    frame();
  };

  const doScan = async (value?: string) => {
    if (!session) return;
    const bc = (value ?? barcode).trim();
    if (!bc) return;
    setFeedback(null); setResult(null); setSelectedSeller(''); setBusy(true);
    try {
      const data = (await scanBarcode(session.token, bc)) as ScanResult;
      setResult(data);
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err?.message || 'Scan failed.' });
    } finally {
      setBarcode(''); setBusy(false); inputRef.current?.focus();
    }
  };

  const doReceive = async (bc: string) => {
    if (!session) return;
    setBusy(true);
    try {
      const data = (await scanReceive(session.token, bc)) as any;
      setFeedback({ type: 'success', msg: `✓ ${data.wig.style} received and added to inventory.` });
      setResult(null);
    } catch (err: any) { setFeedback({ type: 'error', msg: err?.message }); }
    finally { setBusy(false); }
  };

  const doAssign = async (bc: string) => {
    if (!session || !selectedSeller) return;
    setBusy(true);
    try {
      await scanAssign(session.token, bc, selectedSeller);
      const seller = sellers.find((s) => s.id === selectedSeller);
      setFeedback({ type: 'success', msg: `✓ Wig assigned to ${seller?.name ?? 'seller'}.` });
      setResult(null);
    } catch (err: any) { setFeedback({ type: 'error', msg: err?.message }); }
    finally { setBusy(false); }
  };

  const doReturn = async (bc: string) => {
    if (!session) return;
    setBusy(true);
    try {
      const data = (await scanReturn(session.token, bc)) as any;
      setFeedback({ type: 'success', msg: `✓ ${data.wig_style} returned from ${data.seller_name}.` });
      setResult(null);
    } catch (err: any) { setFeedback({ type: 'error', msg: err?.message }); }
    finally { setBusy(false); }
  };

  const doMarkAvailable = async (wigId: string, wigStyle: string) => {
    if (!session) return;
    setBusy(true);
    try {
      await updateWig(session.token, wigId, { status: 'available' });
      setFeedback({ type: 'success', msg: `✓ ${wigStyle} is now available in inventory.` });
      setResult(null);
    } catch (err: any) { setFeedback({ type: 'error', msg: err?.message }); }
    finally { setBusy(false); }
  };

  const renderResult = () => {
    if (!result) return null;

    if (result.type === 'order_barcode') {
      return (
        <ResultCard>
          <Label>Pre-assigned barcode — not yet received</Label>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#fff', marginBottom: '0.1rem' }}>{result.style}</div>
          <div style={{ fontSize: '0.83rem', color: '#cc88d4', marginBottom: '0.1rem' }}>{result.color} · {result.size}</div>
          <div style={{ fontSize: '0.75rem', color: '#6b6570', marginBottom: '0.75rem' }}>
            Order #{result.order_id.slice(0, 8).toUpperCase()} · {result.order_status}
          </div>
          <button type="button" disabled={busy} onClick={() => doReceive(result.barcode)}
            style={{ padding: '0.4rem 1rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '0.4rem', background: 'rgba(16,185,129,0.18)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.3)', cursor: 'pointer' }}>
            Receive into Inventory
          </button>
        </ResultCard>
      );
    }

    if (result.type === 'wig') {
      const { wig, assignment } = result;
      const status: string = wig.status;

      if (status === 'available') {
        return (
          <ResultCard>
            <Label>Available — assign to seller</Label>
            <WigMeta wig={wig} />
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <select
                value={selectedSeller}
                onChange={(e) => setSelectedSeller(e.target.value)}
                style={{
                  flex: 1,
                  padding: '0.55rem 0.85rem',
                  fontSize: '0.85rem',
                  background: 'rgba(255,255,255,0.06)',
                  color: '#f7f4ff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '0.6rem',
                  outline: 'none',
                  cursor: 'pointer',
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23a09aaa' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.7rem center',
                  paddingRight: '2.2rem',
                }}
              >
                <option value="" style={{ background: '#1a0a10' }}>Select seller…</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id} style={{ background: '#1a0a10', color: '#f7f4ff' }}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!selectedSeller || busy}
                onClick={() => doAssign(wig.barcode)}
                style={{ padding: '0.55rem 1rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '0.6rem', background: 'rgba(160,32,168,0.18)', color: '#d060dc', border: '1px solid rgba(160,32,168,0.35)', cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                Assign
              </button>
            </div>
          </ResultCard>
        );
      }

      if (status === 'assigned' || status === 'dispatched') {
        return (
          <ResultCard>
            <Label>{status === 'dispatched' ? 'Dispatched to seller' : 'With seller'}</Label>
            <WigMeta wig={wig} />
            {assignment && (
              <div style={{ fontSize: '0.82rem', color: '#a09aaa', marginBottom: '0.65rem' }}>
                Seller: <span style={{ color: '#fff', fontWeight: 600 }}>{assignment.seller_name}</span>
              </div>
            )}
            <button type="button" disabled={busy} onClick={() => doReturn(wig.barcode)}
              style={{ padding: '0.4rem 1rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '0.4rem', background: 'rgba(239,68,68,0.12)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.28)', cursor: 'pointer' }}>
              Mark Returned
            </button>
          </ResultCard>
        );
      }

      if (status === 'returned') {
        return (
          <ResultCard>
            <Label>Returned — awaiting processing</Label>
            <WigMeta wig={wig} />
            <button type="button" disabled={busy} onClick={() => doMarkAvailable(wig.id, wig.style ?? wig.name)}
              style={{ padding: '0.4rem 1rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '0.4rem', background: 'rgba(160,32,168,0.18)', color: '#d060dc', border: '1px solid rgba(160,32,168,0.35)', cursor: 'pointer' }}>
              Mark Available
            </button>
          </ResultCard>
        );
      }

      if (status === 'sold') {
        return (
          <ResultCard>
            <Label>Sold</Label>
            <WigMeta wig={wig} />
            <span style={{ padding: '0.2rem 0.6rem', borderRadius: '0.35rem', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(16,185,129,0.12)', color: '#6ee7b7' }}>Sold</span>
          </ResultCard>
        );
      }

      return (
        <ResultCard>
          <Label>Wig found</Label>
          <WigMeta wig={wig} />
          <span className={`status-pill status-${status}`}>{status}</span>
        </ResultCard>
      );
    }

    if (result.type === 'unknown') {
      return (
        <ResultCard>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#fca5a5', marginBottom: '0.3rem' }}>Unknown barcode</div>
          <div style={{ fontSize: '0.83rem', color: '#a09aaa' }}>
            <code style={{ fontFamily: 'monospace', color: '#fff' }}>{result.barcode}</code> — not found in inventory or any order.
          </div>
        </ResultCard>
      );
    }

    return null;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Scan Wig</h1>
          <p>Scan to receive, assign, or return a wig.</p>
        </div>
      </div>

      <div className="scan-grid">
        {/* Camera panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#7a7585' }}>Camera scan</div>
          <div className="camera-frame" style={{ borderRadius: '0.75rem', minHeight: 240 }}>
            <video ref={videoRef} className="camera-video" playsInline muted />
            {!cameraActive && (
              <div className="camera-overlay" style={{ flexDirection: 'column', fontSize: '0.82rem', color: '#6b6570' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '0.5rem', opacity: 0.4 }}>
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" />
                </svg>
                Camera inactive
              </div>
            )}
          </div>
          <button type="button" disabled={!cameraAvailable} onClick={() => setCameraActive((a) => !a)}
            style={{ width: '100%', padding: '0.6rem', fontSize: '0.85rem' }}>
            {cameraActive ? 'Stop Camera' : 'Start Camera'}
          </button>
          {!cameraAvailable && <p style={{ fontSize: '0.75rem', color: '#6b6570', margin: 0 }}>Requires Barcode Detector API support.</p>}
        </div>

        {/* Manual + result panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#7a7585' }}>Manual entry</div>
          <p style={{ fontSize: '0.83rem', color: '#6b6570', margin: 0 }}>Type or scan with a USB barcode scanner — press Enter.</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              ref={inputRef}
              value={barcode}
              placeholder="Enter or scan barcode…"
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && doScan()}
              style={{ flex: 1, minWidth: 0 }}
              autoFocus
            />
            <button type="button" disabled={busy} onClick={() => doScan()} style={{ whiteSpace: 'nowrap', padding: '0 1rem', fontSize: '0.85rem' }}>
              Look up
            </button>
          </div>

          {feedback && (
            <div style={{
              padding: '0.65rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.83rem',
              background: feedback.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
              border: `1px solid ${feedback.type === 'success' ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
              color: feedback.type === 'success' ? '#6ee7b7' : '#fca5a5',
            }}>{feedback.msg}</div>
          )}

          {renderResult()}

          {/* Quick reference */}
          <div style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {[
              { dot: '#6ee7b7', text: 'Order barcode → Receive into inventory' },
              { dot: '#d060dc', text: 'Available wig → Assign to seller' },
              { dot: '#fca5a5', text: 'With seller → Mark returned' },
              { dot: '#f97316', text: 'Returned wig → Mark available' },
            ].map((item) => (
              <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.73rem', color: '#6b6570' }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: item.dot, flexShrink: 0 }} />
                {item.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
