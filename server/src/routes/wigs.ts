import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

function generateBarcode(): string {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

function normalizeWigRecord(record: Record<string, any>) {
  return {
    ...record,
    style: record.style ?? record.name,
  };
}

// GET / — list all wigs, optional ?status= filter
router.get('/', async (req: Request, res: Response) => {
  try {
    let queryBuilder = supabase.from('wigs').select('*');

    if (req.query.status) {
      queryBuilder = queryBuilder.eq('status', req.query.status as string);
    }

    const { data, error } = await queryBuilder.order('id', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json((data ?? []).map(normalizeWigRecord));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// GET /id/:id — find wig by internal ID
router.get('/id/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('wigs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Wig not found' });
    }

    return res.json(normalizeWigRecord(data));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// GET /:barcode — find wig by barcode
router.get('/:barcode', async (req: Request, res: Response) => {
  try {
    const { barcode } = req.params;

    const { data, error } = await supabase
      .from('wigs')
      .select('*')
      .eq('barcode', barcode)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Wig not found' });
    }

    return res.json(normalizeWigRecord(data));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// POST / — create wig
router.post('/', async (req: Request, res: Response) => {
  try {
    const { style, color, size, price, status, barcode: providedBarcode } = req.body;

    const barcode = providedBarcode || generateBarcode();

    const { data, error } = await supabase
      .from('wigs')
      .insert([
        {
          name: style,
          color,
          size,
          barcode,
          price,
          status: status || 'available',
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.status(201).json(normalizeWigRecord(data));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// PATCH /:id — update wig fields
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates: Record<string, any> = { ...req.body };

    if (req.body.style !== undefined) {
      updates.name = req.body.style;
      delete updates.style;
    }

    const { data, error } = await supabase
      .from('wigs')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json(normalizeWigRecord(data));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// DELETE /:id — delete wig
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabase.from('wigs').delete().eq('id', id);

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
