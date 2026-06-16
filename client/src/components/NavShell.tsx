import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { fetchAssignmentCounts } from '../api';

const logoUrl = new URL('../../natureal logo.JPG', import.meta.url).href;

const ICONS: Record<string, JSX.Element> = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  ),
  inventory: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7l8-4 8 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7z" />
      <path d="M12 3v14" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 20v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  list: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h13" /><path d="M8 12h13" /><path d="M8 18h13" />
      <path d="M3 6h1" /><path d="M3 12h1" /><path d="M3 18h1" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  plane: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  scan: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7V4h3" /><path d="M20 7V4h-3" />
      <path d="M4 17v3h3" /><path d="M20 17v3h-3" />
      <path d="M7 12h10" />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 4v5h5" /><path d="M21 20v-5h-5" />
      <path d="M5 9a7 7 0 0 1 14 0" /><path d="M19 15a7 7 0 0 1-14 0" />
    </svg>
  ),
  message: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16v12H5.5L4 17.5V4z" />
      <path d="M22 6l-10 7L2 6" />
    </svg>
  ),
  sparkle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l1.9 4.8 5.3.8-3.8 3.7.9 5.3L12 13.7 6.7 17.4l.9-5.3L3.8 7.6l5.3-.8L12 2z" />
    </svg>
  ),
  inbox: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16v12h-5l-3 3-3-3H4V4z" />
      <path d="M4 10h6l2 2 2-2h6" />
    </svg>
  ),
  clipboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 4h8a2 2 0 0 1 2 2v14H6V6a2 2 0 0 1 2-2z" />
      <path d="M9 4h6" /><path d="M9 8h6" />
    </svg>
  ),
  return: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 19V8H5l7-7v7h4" />
    </svg>
  ),
  orders: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6" /><path d="M9 16h4" />
    </svg>
  ),
  billing: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
      <path d="M6 15h4" />
      <path d="M14 15h4" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  signout: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

type NavItem = {
  path: string;
  label: string;
  icon: string;
  badge?: number;
  badgeColor?: 'orange' | 'blue';
};

export default function NavShell({ children }: { children: React.ReactNode }) {
  const { session, logout } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [dispatchedCount, setDispatchedCount] = useState(0);
  const location = useLocation();

  useEffect(() => {
    if (!session || session.role !== 'admin') return;
    fetchAssignmentCounts(session.token)
      .then((counts) => {
        setPendingCount(counts.pending);
        setDispatchedCount(counts.dispatched);
      })
      .catch(() => {});
  }, [session, location.pathname]);

  if (!session) {
    return <div className="center-screen">No session available</div>;
  }

  const isAdmin = session.role === 'admin';

  const sections: NavItem[] = isAdmin
    ? [
        { path: '/admin', label: 'Dashboard', icon: 'dashboard' },
        { path: '/admin/inventory', label: 'Inventory', icon: 'inventory' },
        { path: '/admin/sellers', label: 'Sellers', icon: 'users' },
        { path: '/admin/assignments', label: 'Assignments', icon: 'list' },
        { path: '/admin/shipments', label: 'Pending Shipments', icon: 'clock', badge: pendingCount || undefined, badgeColor: 'orange' },
        { path: '/admin/dispatched', label: 'Dispatched', icon: 'plane', badge: dispatchedCount || undefined, badgeColor: 'blue' },
        { path: '/admin/scan', label: 'Scan Wig', icon: 'scan' },
        { path: '/admin/reorder', label: 'Reorder Center', icon: 'refresh' },
        { path: '/admin/requests', label: 'Wig Requests', icon: 'message' },
        { path: '/admin/orders', label: 'Orders', icon: 'orders' },
        { path: '/admin/billing', label: 'Billing', icon: 'billing' },
        { path: '/admin/users', label: 'Users', icon: 'shield' },
      ]
    : [
        { path: '/seller', label: 'My Wigs', icon: 'sparkle' },
        { path: '/seller/incoming', label: 'Incoming', icon: 'inbox' },
        { path: '/seller/request', label: 'Request Stock', icon: 'clipboard' },
        { path: '/seller/recalls', label: 'Return Requests', icon: 'return' },
      ];

  return (
    <div className={`app-shell ${session.role}-theme`}>
      <aside className="sidebar">
        <img className="brand-logo" src={logoUrl} alt="natureal logo" />
        <div className="nav-top-label">MAIN MENU</div>
        <nav>
          {sections.map((item) => (
            <NavLink className="nav-link" key={item.path} to={item.path} end>
              <span className="nav-icon">{ICONS[item.icon]}</span>
              <span className="nav-label">{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className={`nav-badge ${item.badgeColor === 'blue' ? 'nav-badge-blue' : ''}`}>
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="assistant-button">
            <span className="nav-icon">{ICONS.sparkle}</span>
            Ask Lacey
          </button>
          <button className="logout-button" onClick={logout}>
            <span className="nav-icon">{ICONS.signout}</span>
            Sign out
          </button>
        </div>
      </aside>
      <main className="content">
        <header className="topbar">
          <div className="topbar-role">
            <strong>{isAdmin ? 'Admin' : 'Seller'}</strong>
            {session.sellerName ? ` • ${session.sellerName}` : ''}
          </div>
          <button className="topbar-bell" aria-label="Notifications">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span className="topbar-bell-dot" />
          </button>
        </header>
        <section className="page-content">{children}</section>
      </main>
    </div>
  );
}
