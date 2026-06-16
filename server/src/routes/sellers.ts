import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

function normalizeSellerRecord(record: Record<string, any>) {
  const firstName = record.first_name ?? '';
  const lastName = record.last_name ?? '';
  const contactName = [firstName, lastName].filter(Boolean).join(' ');
  return {
    id: record.id,
    name: record.company || contactName,
    company: record.company || undefined,
    phone: record.phone_1 || undefined,
    phone_2: record.phone_2 || undefined,
    email: record.email,
    work_address: record.work_address,
    home_address: record.home_address,
  };
}

function splitSellerName(name: string) {
  const parts = name.trim().split(/\s+/);
  return {
    first_name: parts.shift() || null,
    last_name: parts.join(' ') || null,
  };
}

// GET / — list all sellers
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('sellers')
      .select('id, company, first_name, last_name, phone_1, phone_2, email, work_address, home_address')
      .order('company', { ascending: true, nullsFirst: false })
      .order('first_name', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json((data ?? []).map(normalizeSellerRecord));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// GET /:id — get seller by id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('sellers')
      .select('id, company, first_name, last_name, phone_1, phone_2, email, work_address, home_address')
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Seller not found' });
    }

    return res.json(normalizeSellerRecord(data));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// POST / — create seller
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, company, phone, phone_2, email, work_address, home_address } = req.body;
    const nameParts = splitSellerName(name || '');

    const { data, error } = await supabase
      .from('sellers')
      .insert([
        {
          ...nameParts,
          company: company || null,
          phone_1: phone || null,
          phone_2: phone_2 || null,
          email,
          work_address,
          home_address,
        },
      ])
      .select('id, company, first_name, last_name, phone_1, phone_2, email, work_address, home_address')
      .single();

    if (error || !data) {
      return res.status(400).json({ error: error?.message || 'Unable to create seller' });
    }

    return res.status(201).json(normalizeSellerRecord(data));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// PATCH /:id — update seller
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates: Record<string, any> = {};
    const { name, company, phone, phone_2, email, work_address, home_address } = req.body;

    if (name !== undefined) Object.assign(updates, splitSellerName(name));
    if (company !== undefined) updates.company = company || null;
    if (phone !== undefined) updates.phone_1 = phone || null;
    if (phone_2 !== undefined) updates.phone_2 = phone_2 || null;
    if (email !== undefined) updates.email = email;
    if (work_address !== undefined) updates.work_address = work_address;
    if (home_address !== undefined) updates.home_address = home_address;

    const { data, error } = await supabase
      .from('sellers')
      .update(updates)
      .eq('id', id)
      .select('id, company, first_name, last_name, phone_1, phone_2, email, work_address, home_address')
      .single();

    if (error || !data) {
      return res.status(400).json({ error: error?.message || 'Unable to update seller' });
    }

    return res.json(normalizeSellerRecord(data));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// DELETE /:id — delete seller
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabase.from('sellers').delete().eq('id', id);

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.status(204).send();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

export default router;
