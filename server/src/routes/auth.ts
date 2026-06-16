import { Router, Request, Response } from 'express';
import { supabase, supabaseAuth } from '../lib/supabase';

const router = Router();

async function buildSessionResponse(userId: string, token: string) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, seller_id')
    .eq('id', userId)
    .single();

  if (!profile) return null;

  let sellerName: string | undefined;
  if (profile.role === 'seller' && profile.seller_id) {
    const { data: seller } = await supabase
      .from('sellers')
      .select('first_name, last_name')
      .eq('id', profile.seller_id)
      .single();
    if (seller) {
      sellerName = [seller.first_name, seller.last_name].filter(Boolean).join(' ');
    }
  }

  return {
    token,
    role: profile.role as 'admin' | 'seller',
    sellerId: profile.seller_id ?? undefined,
    sellerName,
  };
}

// POST /login — sign in with email + password
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const session = await buildSessionResponse(data.user.id, data.session.access_token);
    if (!session) {
      return res.status(403).json({ error: 'No profile found for this account' });
    }

    return res.json(session);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// POST /logout — JWT is stateless; client discards the token
router.post('/logout', (_req: Request, res: Response) => {
  return res.json({ success: true });
});

// GET /users — list all users with their profiles
router.get('/users', async (_req: Request, res: Response) => {
  try {
    const { data: { users }, error } = await supabase.auth.admin.listUsers();
    if (error) return res.status(500).json({ error: error.message });

    const { data: profiles } = await supabase.from('profiles').select('id, role, seller_id');
    const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));

    const result = users.map((u) => {
      const profile = profileMap.get(u.id);
      return {
        id: u.id,
        email: u.email,
        role: profile?.role ?? null,
        seller_id: profile?.seller_id ?? null,
        created_at: u.created_at,
      };
    });

    return res.json(result);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// POST /users — create a new auth user + profile
router.post('/users', async (req: Request, res: Response) => {
  try {
    const { email, password, role, seller_id } = req.body;
    if (!email || !password || !role) {
      return res.status(400).json({ error: 'Email, password, and role are required' });
    }
    if (!['admin', 'seller'].includes(role)) {
      return res.status(400).json({ error: 'Role must be admin or seller' });
    }

    const { data: { user }, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (createError || !user) {
      return res.status(400).json({ error: createError?.message ?? 'Failed to create user' });
    }

    const { error: profileError } = await supabase.from('profiles').insert({
      id: user.id,
      role,
      seller_id: seller_id || null,
    });

    if (profileError) {
      await supabase.auth.admin.deleteUser(user.id);
      return res.status(500).json({ error: profileError.message });
    }

    return res.status(201).json({ id: user.id, email: user.email, role, seller_id: seller_id || null });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// DELETE /users/:id — remove user and their profile
router.delete('/users/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await supabase.from('profiles').delete().eq('id', id);
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) return res.status(400).json({ error: error.message });
    return res.status(204).send();
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// GET /session/:token — verify a stored token and return session info
router.get('/session/:token', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAuth.auth.getUser(req.params.token);
    if (error || !data.user) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = await buildSessionResponse(data.user.id, req.params.token);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    return res.json(session);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

export default router;
