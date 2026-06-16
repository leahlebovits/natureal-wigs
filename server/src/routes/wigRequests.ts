import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase.from('wig_requests').select('*').order('created_at', { ascending: false });
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.json(data ?? []);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { seller_id, seller_name, style, color, size, quantity, notes } = req.body;
    const { data, error } = await supabase
      .from('wig_requests')
      .insert([{ seller_id, seller_name, style, color, size, quantity, notes }])
      .select()
      .single();
    if (error) {
      return res.status(400).json({ error: error.message });
    }
    return res.status(201).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const { data, error } = await supabase
      .from('wig_requests')
      .update({ status })
      .eq('id', id)
      .select()
      .single();
    if (error) {
      return res.status(400).json({ error: error.message });
    }
    return res.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

router.post('/check-stock', async (req: Request, res: Response) => {
  try {
    const { style, color, size } = req.body;
    const available = await supabase
      .from('wigs')
      .select('*')
      .eq('style', style)
      .eq('color', color)
      .eq('size', size)
      .eq('status', 'available');

    const assigned = await supabase
      .from('assignments')
      .select('*')
      .eq('wig_style', style)
      .eq('wig_color', color)
      .eq('wig_size', size)
      .eq('status', 'assigned');

    return res.json({ available: available.data ?? [], assigned: assigned.data ?? [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

export default router;
