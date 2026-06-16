import { v4 as uuidv4 } from 'uuid';

type Session = {
  token: string;
  role: 'admin' | 'seller';
  sellerId?: string;
  sellerName?: string;
  expiresAt: number;
};

const sessions = new Map<string, Session>();
const SESSION_DURATION_MS = 1000 * 60 * 60 * 4; // 4 hours

export function createSession(role: 'admin' | 'seller', sellerId?: string, sellerName?: string) {
  const token = uuidv4();
  const session: Session = {
    token,
    role,
    sellerId,
    sellerName,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
  sessions.set(token, session);
  return session;
}

export function getSession(token?: string) {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

export function deleteSession(token?: string) {
  if (!token) return;
  sessions.delete(token);
}
