import { Request, Response, NextFunction } from 'express';
import { supabaseAuth, supabase } from './supabase';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'admin' | 'seller';
    sellerId?: string;
  };
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data.user) {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, seller_id')
    .eq('id', data.user.id)
    .single();

  if (!profile) {
    return res.status(403).json({ error: 'No profile found for this account.' });
  }

  req.user = {
    id: data.user.id,
    role: profile.role,
    sellerId: profile.seller_id ?? undefined,
  };

  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}
