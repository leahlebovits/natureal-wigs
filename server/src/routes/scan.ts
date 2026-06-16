import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

// POST / — look up a barcode, return context-aware result
router.post('/', async (req: Request, res: Response) => {
  try {
    const { barcode } = req.body;
    if (!barcode) return res.status(400).json({ error: 'Missing barcode' });

    // 1. Check wigs table
    const { data: wig } = await supabase
      .from('wigs')
      .select('*')
      .eq('barcode', barcode)
      .single();

    if (wig) {
      // Get current active assignment if any
      const { data: assignments } = await supabase
        .from('assignments')
        .select('id, status, seller_id, seller_name, created_at, updated_at')
        .eq('wig_id', wig.id)
        .in('status', ['pending', 'dispatched', 'assigned'])
        .order('created_at', { ascending: false })
        .limit(1);

      const assignment = assignments && assignments.length > 0 ? assignments[0] : null;
      return res.json({
        type: 'wig',
        wig: { ...wig, style: wig.style ?? wig.name },
        assignment,
      });
    }

    // 2. Check orders table via database function (efficient JSONB search)
    const { data: orderRows } = await supabase
      .rpc('find_order_by_item_barcode', { p_barcode: String(barcode) });

    if (orderRows && orderRows.length > 0) {
      const order = orderRows[0];
      const items = Array.isArray(order.items) ? order.items : [];
      const matchedItem = items.find((i: any) => String(i.barcode) === String(barcode));
      if (matchedItem) {
        return res.json({
          type: 'order_barcode',
          order_id: order.id,
          order_status: order.status,
          style: matchedItem.style ?? '',
          color: matchedItem.color ?? '',
          size: matchedItem.size ?? '',
          barcode,
        });
      }
    }

    return res.json({ type: 'unknown', barcode });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// POST /receive — scan in an order barcode, create wig in inventory
router.post('/receive', async (req: Request, res: Response) => {
  try {
    const { barcode } = req.body;
    if (!barcode) return res.status(400).json({ error: 'Missing barcode' });

    // Check it isn't already in inventory
    const { data: existing } = await supabase.from('wigs').select('id').eq('barcode', barcode).single();
    if (existing) return res.status(409).json({ error: 'Barcode already in inventory' });

    // Find the order item via database function
    const { data: orderRows } = await supabase
      .rpc('find_order_by_item_barcode', { p_barcode: String(barcode) });

    const order = orderRows?.[0];
    const item = order
      ? (Array.isArray(order.items) ? order.items : []).find((i: any) => String(i.barcode) === String(barcode))
      : null;

    if (!item) {
      return res.status(404).json({ error: 'Barcode not found in any order' });
    }

    const { data: wig, error } = await supabase
      .from('wigs')
      .insert([{
        name: item.style,
        color: item.color,
        size: item.size,
        barcode,
        status: 'available',
        price: 0,
      }])
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    return res.status(201).json({
      type: 'received',
      wig: { ...wig, style: wig.name },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// POST /assign — assign a wig to a seller by barcode
router.post('/assign', async (req: Request, res: Response) => {
  try {
    const { barcode, seller_id } = req.body;
    if (!barcode || !seller_id) return res.status(400).json({ error: 'Missing barcode or seller_id' });

    const { data: wig } = await supabase.from('wigs').select('*').eq('barcode', barcode).single();
    if (!wig) return res.status(404).json({ error: 'Wig not found in inventory' });
    if (wig.status === 'assigned') return res.status(409).json({ error: 'Wig is already assigned to a seller' });

    const { data: seller } = await supabase
      .from('sellers')
      .select('id, first_name, last_name')
      .eq('id', seller_id)
      .single();
    if (!seller) return res.status(404).json({ error: 'Seller not found' });

    const seller_name = [seller.first_name, seller.last_name].filter(Boolean).join(' ');
    const wig_style = wig.style ?? wig.name;

    const { data: assignment, error: assignError } = await supabase
      .from('assignments')
      .insert([{
        wig_id: wig.id,
        seller_id,
        status: 'assigned',
        assigned_at: new Date().toISOString(),
      }])
      .select()
      .single();

    if (assignError) return res.status(400).json({ error: assignError.message });

    await supabase.from('wigs').update({ status: 'assigned' }).eq('id', wig.id);

    return res.json({ type: 'assigned', assignment });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// POST /return — return a wig back to inventory from a seller
router.post('/return', async (req: Request, res: Response) => {
  try {
    const { barcode } = req.body;
    if (!barcode) return res.status(400).json({ error: 'Missing barcode' });

    const { data: wig } = await supabase.from('wigs').select('*').eq('barcode', barcode).single();
    if (!wig) return res.status(404).json({ error: 'Wig not found' });

    if (wig.status !== 'assigned' && wig.status !== 'dispatched') {
      return res.status(400).json({ error: `Wig is not currently assigned (status: ${wig.status})` });
    }

    // Update assignment if one exists — don't fail if there isn't one
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id, seller_name')
      .eq('wig_id', wig.id)
      .in('status', ['pending', 'dispatched', 'assigned'])
      .order('created_at', { ascending: false })
      .limit(1);

    const assignment = assignments?.[0] ?? null;
    if (assignment) {
      await supabase.from('assignments').update({ status: 'returned' }).eq('id', assignment.id);
    }

    await supabase.from('wigs').update({ status: 'returned' }).eq('id', wig.id);

    return res.json({
      type: 'returned',
      barcode,
      wig_style: wig.style ?? wig.name,
      seller_name: assignment?.seller_name ?? '',
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

export default router;
