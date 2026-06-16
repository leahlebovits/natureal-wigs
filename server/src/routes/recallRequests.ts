import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase.from('recall_requests').select('*').order('created_at', { ascending: false });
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
    const {
      assignment_id,
      wig_id,
      wig_name,
      wig_color,
      wig_size,
      barcode,
      seller_id,
      seller_name,
    } = req.body;

    const { data, error } = await supabase
      .from('recall_requests')
      .insert([
        {
          assignment_id,
          wig_id,
          wig_name,
          wig_color,
          wig_size,
          barcode,
          seller_id,
          seller_name,
        },
      ])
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

    const { data: recall, error: recallError } = await supabase
      .from('recall_requests')
      .select('*')
      .eq('id', id)
      .single();

    if (recallError || !recall) {
      return res.status(404).json({ error: 'Recall request not found' });
    }

    const { data, error } = await supabase
      .from('recall_requests')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    if (status === 'returned') {
      await supabase
        .from('assignments')
        .update({ status: 'returned' })
        .eq('id', recall.assignment_id);

      await supabase
        .from('wigs')
        .update({ status: 'returned' })
        .eq('id', recall.wig_id);
    }

    return res.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

export default router;
