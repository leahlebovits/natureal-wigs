import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

async function generateUniqueBarcode(used: Set<string>): Promise<string> {
  let barcode: string;
  do {
    barcode = Math.floor(10000000 + Math.random() * 90000000).toString();
  } while (used.has(barcode));
  used.add(barcode);
  return barcode;
}

// GET / — list all orders newest first
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    return res.json(data ?? []);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// GET /:id — get single order
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Order not found' });
    return res.json(data);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// POST / — create order, generate one barcode per unit
router.post('/', async (req: Request, res: Response) => {
  try {
    // lines: [{ style, color, size, quantity }]
    const { lines, notes } = req.body as {
      lines: { style: string; color: string; size: string; quantity: number }[];
      notes?: string;
    };

    if (!lines || lines.length === 0) {
      return res.status(400).json({ error: 'No items in order' });
    }

    // Collect barcodes already in wigs and existing orders to avoid collisions
    const used = new Set<string>();
    const [wigsResult, ordersResult] = await Promise.all([
      supabase.from('wigs').select('barcode'),
      supabase.from('orders').select('items'),
    ]);
    (wigsResult.data ?? []).forEach((w: any) => { if (w.barcode) used.add(w.barcode); });
    (ordersResult.data ?? []).forEach((o: any) => {
      (o.items ?? []).forEach((item: any) => { if (item.barcode) used.add(item.barcode); });
    });

    // Expand lines → one flat entry per unit, each with its own barcode
    const items: { style: string; color: string; size: string; barcode: string }[] = [];
    for (const line of lines) {
      for (let i = 0; i < line.quantity; i++) {
        items.push({
          style: line.style,
          color: line.color,
          size: line.size,
          barcode: await generateUniqueBarcode(used),
        });
      }
    }

    const { data, error } = await supabase
      .from('orders')
      .insert([{ items, total_units: items.length, notes: notes ?? null, status: 'pending' }])
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json(data);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// PATCH /:id — update status or notes
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { status, notes } = req.body;
    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (status !== undefined) updates.status = status;
    if (notes !== undefined) updates.notes = notes;

    const { data, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    return res.json(data);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// DELETE /:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { error } = await supabase.from('orders').delete().eq('id', req.params.id);
    if (error) return res.status(400).json({ error: error.message });
    return res.status(204).send();
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

export default router;
