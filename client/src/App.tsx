import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminInventoryPage from './pages/AdminInventoryPage';
import AdminWigEditPage from './pages/AdminWigEditPage';
import AdminSellersPage from './pages/AdminSellersPage';
import AdminSellerEditPage from './pages/AdminSellerEditPage';
import AdminAssignmentsPage from './pages/AdminAssignmentsPage';
import AdminScanPage from './pages/AdminScanPage';
import AdminShipmentsPage from './pages/AdminShipmentsPage';
import AdminReorderPage from './pages/AdminReorderPage';
import AdminRequestsPage from './pages/AdminRequestsPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import AdminBillingPage from './pages/AdminBillingPage';
import AdminBillingDetailPage from './pages/AdminBillingDetailPage';
import AdminUsersPage from './pages/AdminUsersPage';
import SellerHomePage from './pages/SellerHomePage';
import SellerIncomingPage from './pages/SellerIncomingPage';
import SellerRequestPage from './pages/SellerRequestPage';
import SellerReturnsPage from './pages/SellerReturnsPage';
import NavShell from './components/NavShell';
import NotFoundPage from './pages/NotFoundPage';

function RequireAuth({ children }: { children: JSX.Element }) {
  const { session, loading } = useAuth();

  if (loading) return null;
  if (!session) return <Navigate to="/login" replace />;
  return children;
}

function RequireAdmin({ children }: { children: JSX.Element }) {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (!session || session.role !== 'admin') return <Navigate to="/login" replace />;
  return children;
}

function RequireSeller({ children }: { children: JSX.Element }) {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (!session || session.role !== 'seller') return <Navigate to="/login" replace />;
  return children;
}

function AdminRoutes() {
  return (
    <NavShell>
      <Routes>
        <Route path="" element={<AdminDashboardPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="inventory/new" element={<AdminWigEditPage />} />
        <Route path="inventory/:id/edit" element={<AdminWigEditPage />} />
        <Route path="sellers" element={<AdminSellersPage />} />
        <Route path="sellers/new" element={<AdminSellerEditPage />} />
        <Route path="sellers/:id/edit" element={<AdminSellerEditPage />} />
        <Route path="assignments" element={<AdminAssignmentsPage />} />
        <Route path="scan" element={<AdminScanPage />} />
        <Route path="shipments" element={<AdminShipmentsPage key="pending" />} />
        <Route path="dispatched" element={<AdminShipmentsPage key="dispatched" defaultStatus="dispatched" />} />
        <Route path="reorder" element={<AdminReorderPage />} />
        <Route path="requests" element={<AdminRequestsPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="billing" element={<AdminBillingPage />} />
        <Route path="billing/:sellerId" element={<AdminBillingDetailPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </NavShell>
  );
}

function SellerRoutes() {
  return (
    <NavShell>
      <Routes>
        <Route path="" element={<SellerHomePage />} />
        <Route path="incoming" element={<SellerIncomingPage />} />
        <Route path="request" element={<SellerRequestPage />} />
        <Route path="recalls" element={<SellerReturnsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </NavShell>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/admin/*"
        element={
          <RequireAuth>
            <RequireAdmin>
              <AdminRoutes />
            </RequireAdmin>
          </RequireAuth>
        }
      />
      <Route
        path="/seller/*"
        element={
          <RequireAuth>
            <RequireSeller>
              <SellerRoutes />
            </RequireSeller>
          </RequireAuth>
        }
      />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
