import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data: wigs, error: wigsError } = await supabase
      .from('wigs')
      .select('status, price');

    if (wigsError) {
      return res.status(500).json({ error: wigsError.message });
    }

    const allWigs = wigs ?? [];
    const total_wigs = allWigs.length;
    const available_wigs = allWigs.filter((w) => w.status === 'available').length;
    const assigned_wigs = allWigs.filter((w) => w.status === 'assigned').length;
    const sold_wigs = allWigs.filter((w) => w.status === 'sold').length;
    const returned_wigs = allWigs.filter((w) => w.status === 'returned').length;

    const total_revenue = allWigs
      .filter((w) => w.status === 'sold')
      .reduce((sum, w) => sum + (w.price || 0), 0);

    const inventory_cost = allWigs
      .filter((w) => w.status !== 'sold')
      .reduce((sum, w) => sum + (w.price || 0), 0);

    const total_profit = total_revenue - inventory_cost;

    const [sellersResult, pendingResult, dispatchedResult] = await Promise.all([
      supabase.from('sellers').select('*', { count: 'exact', head: true }),
      supabase.from('assignments').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('assignments').select('*', { count: 'exact', head: true }).eq('status', 'dispatched'),
    ]);

    if (sellersResult.error) return res.status(500).json({ error: sellersResult.error.message });
    if (pendingResult.error) return res.status(500).json({ error: pendingResult.error.message });
    if (dispatchedResult.error) return res.status(500).json({ error: dispatchedResult.error.message });

    return res.json({
      total_wigs,
      available_wigs,
      assigned_wigs,
      sold_wigs,
      returned_wigs,
      total_sellers: sellersResult.count ?? 0,
      pending_shipments: pendingResult.count ?? 0,
      dispatched_count: dispatchedResult.count ?? 0,
      total_revenue,
      inventory_cost,
      total_profit,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

export default router;
