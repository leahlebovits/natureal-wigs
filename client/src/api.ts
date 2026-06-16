import { SessionData, Wig, Seller, Assignment, StockGroup, WigRequest, RecallRequest, Payment, SellerBillingSummary, SellerBillingDetail } from './types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

function defaultHeaders(token?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchJson<T>(path: string, options: RequestInit = {}) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error || response.statusText || 'Request failed');
  }
  return body as T;
}

export async function login(email: string, password: string): Promise<SessionData> {
  return fetchJson('/auth/login', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify({ email, password }),
  });
}

export async function logout(token: string) {
  return fetchJson('/auth/logout', {
    method: 'POST',
    headers: defaultHeaders(token),
  });
}

export async function fetchSession(token: string) {
  return fetchJson<SessionData>(`/auth/session/${token}`, {
    headers: defaultHeaders(token),
  });
}

export interface AppUser {
  id: string;
  email: string;
  role: 'admin' | 'seller' | null;
  seller_id: string | null;
  created_at: string;
}

export async function fetchUsers(token: string) {
  return fetchJson<AppUser[]>('/auth/users', { headers: defaultHeaders(token) });
}

export async function createUser(
  token: string,
  payload: { email: string; password: string; role: 'admin' | 'seller'; seller_id?: string }
) {
  return fetchJson<AppUser>('/auth/users', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function deleteUser(token: string, id: string) {
  return fetchJson(`/auth/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: defaultHeaders(token),
  });
}

export async function fetchDashboard(token: string) {
  return fetchJson('/dashboard', {
    headers: defaultHeaders(token),
  });
}

export async function fetchWigs(token: string, status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return fetchJson<Wig[]>(`/wigs${query}`, {
    headers: defaultHeaders(token),
  });
}

export async function fetchSellers(token: string) {
  return fetchJson<Seller[]>('/sellers', {
    headers: defaultHeaders(token),
  });
}

export async function createSeller(token: string, payload: Partial<Seller>) {
  return fetchJson<Seller>('/sellers', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateSeller(token: string, id: string, payload: Partial<Seller>) {
  return fetchJson<Seller>(`/sellers/${id}`, {
    method: 'PATCH',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function fetchSeller(token: string, id: string) {
  return fetchJson<Seller>(`/sellers/${encodeURIComponent(id)}`, {
    headers: defaultHeaders(token),
  });
}

export async function createWig(token: string, payload: Partial<Wig>) {
  return fetchJson<Wig>('/wigs', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function fetchWig(token: string, id: string) {
  return fetchJson<Wig>(`/wigs/id/${encodeURIComponent(id)}`, {
    headers: defaultHeaders(token),
  });
}

export async function updateWig(token: string, id: string, payload: Partial<Wig>) {
  return fetchJson<Wig>(`/wigs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function fetchAssignmentCounts(token: string) {
  return fetchJson<{ pending: number; dispatched: number }>('/assignments/counts', {
    headers: defaultHeaders(token),
  });
}

export async function fetchAssignments(token: string, status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return fetchJson<Assignment[]>(`/assignments${query}`, {
    headers: defaultHeaders(token),
  });
}

export async function updateAssignmentStatus(token: string, id: string, status: string) {
  return fetchJson<Assignment>(`/assignments/${id}`, {
    method: 'PATCH',
    headers: defaultHeaders(token),
    body: JSON.stringify({ status }),
  });
}

export async function fetchStockGroups(token: string) {
  return fetchJson<StockGroup[]>('/stock', {
    headers: defaultHeaders(token),
  });
}


export async function fetchWigRequests(token: string) {
  return fetchJson<WigRequest[]>('/wig-requests', {
    headers: defaultHeaders(token),
  });
}

export async function createWigRequest(token: string, payload: Partial<WigRequest>) {
  return fetchJson<WigRequest>('/wig-requests', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateWigRequest(token: string, id: number, status: string) {
  return fetchJson<WigRequest>(`/wig-requests/${id}`, {
    method: 'PATCH',
    headers: defaultHeaders(token),
    body: JSON.stringify({ status }),
  });
}

export async function fetchRecallRequests(token: string) {
  return fetchJson<RecallRequest[]>('/recall-requests', {
    headers: defaultHeaders(token),
  });
}

export async function createRecallRequest(token: string, payload: Partial<RecallRequest>) {
  return fetchJson<RecallRequest>('/recall-requests', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateRecallRequest(token: string, id: number, status: string) {
  return fetchJson<RecallRequest>(`/recall-requests/${id}`, {
    method: 'PATCH',
    headers: defaultHeaders(token),
    body: JSON.stringify({ status }),
  });
}

export async function checkStock(token: string, params: { style: string; color: string; size: string }) {
  return fetchJson('/wig-requests/check-stock', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(params),
  });
}

export async function scanBarcode(token: string, barcode: string) {
  return fetchJson('/scan', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify({ barcode }),
  });
}

export async function scanReceive(token: string, barcode: string) {
  return fetchJson('/scan/receive', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify({ barcode }),
  });
}

export async function scanAssign(token: string, barcode: string, seller_id: string) {
  return fetchJson('/scan/assign', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify({ barcode, seller_id }),
  });
}

export async function scanReturn(token: string, barcode: string) {
  return fetchJson('/scan/return', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify({ barcode }),
  });
}

export interface OrderItem {
  style: string;
  color: string;
  size: string;
  barcode: string;
}

export interface Order {
  id: string;
  created_at: string;
  updated_at: string;
  status: 'pending' | 'in_process' | 'shipped' | 'received';
  items: OrderItem[];
  total_units: number;
  notes?: string;
}

export async function fetchOrders(token: string) {
  return fetchJson<Order[]>('/orders', { headers: defaultHeaders(token) });
}

export async function createOrder(token: string, payload: { lines: { style: string; color: string; size: string; quantity: number }[]; notes?: string }) {
  return fetchJson<Order>('/orders', {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateOrder(token: string, id: string, updates: { status?: Order['status']; notes?: string }) {
  return fetchJson<Order>(`/orders/${id}`, {
    method: 'PATCH',
    headers: defaultHeaders(token),
    body: JSON.stringify(updates),
  });
}

export async function deleteOrder(token: string, id: string) {
  return fetchJson(`/orders/${id}`, { method: 'DELETE', headers: defaultHeaders(token) });
}

export async function fetchBillingSummary(token: string) {
  return fetchJson<SellerBillingSummary[]>('/billing', { headers: defaultHeaders(token) });
}

export async function fetchSellerBilling(token: string, sellerId: string) {
  return fetchJson<SellerBillingDetail>(`/billing/${encodeURIComponent(sellerId)}`, {
    headers: defaultHeaders(token),
  });
}

export async function recordPayment(
  token: string,
  sellerId: string,
  payload: { amount: number; payment_date: string; notes?: string; wig_ids?: string[] }
) {
  return fetchJson<Payment>(`/billing/${encodeURIComponent(sellerId)}/payments`, {
    method: 'POST',
    headers: defaultHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function deletePayment(token: string, sellerId: string, paymentId: string) {
  return fetchJson(`/billing/${encodeURIComponent(sellerId)}/payments/${encodeURIComponent(paymentId)}`, {
    method: 'DELETE',
    headers: defaultHeaders(token),
  });
}
