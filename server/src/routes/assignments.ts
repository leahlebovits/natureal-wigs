import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

function relevantTimestamp(a: any): number {
  const ts = a.sold_at ?? a.returned_at ?? a.dispatched_at ?? a.assigned_at;
  return ts ? new Date(ts).getTime() : 0;
}

async function enrichAssignments(assignments: any[]) {
  if (assignments.length === 0) return assignments;

  const wigIds = [...new Set(assignments.map((a) => a.wig_id).filter(Boolean))];
  const sellerIds = [...new Set(assignments.map((a) => a.seller_id).filter(Boolean))];

  const [wigsResult, sellersResult] = await Promise.all([
    wigIds.length > 0 ? supabase.from('wigs').select('id, name, color, size, barcode').in('id', wigIds) : { data: [], error: null },
    sellerIds.length > 0 ? supabase.from('sellers').select('id, first_name, last_name').in('id', sellerIds) : { data: [], error: null },
  ]);

  if (wigsResult.error) throw wigsResult.error;
  if (sellersResult.error) throw sellersResult.error;

  const wigMap = new Map((wigsResult.data ?? []).map((w: any) => [w.id, w]));
  const sellerMap = new Map((sellersResult.data ?? []).map((s: any) => [s.id, s]));

  return assignments.map((a) => {
    const wig = wigMap.get(a.wig_id) as any;
    const seller = sellerMap.get(a.seller_id) as any;
    return {
      ...a,
      wig_style: wig?.name ?? null,
      wig_color: wig?.color ?? null,
      wig_size: wig?.size ?? null,
      barcode: wig?.barcode ?? null,
      seller_name: seller ? [seller.first_name, seller.last_name].filter(Boolean).join(' ') : null,
    };
  });
}

// GET / — list all assignments, optional ?status= filter
router.get('/', async (req: Request, res: Response) => {
  try {
    let queryBuilder = supabase.from('assignments').select('*');
    if (req.query.status) {
      queryBuilder = queryBuilder.eq('status', req.query.status as string);
    }
    const { data, error } = await queryBuilder;
    if (error) return res.status(500).json({ error: error.message });

    const sorted = (data ?? []).sort((a, b) => relevantTimestamp(b) - relevantTimestamp(a));
    return res.json(await enrichAssignments(sorted));
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// GET /counts — lightweight badge counts for the sidebar
router.get('/counts', async (_req: Request, res: Response) => {
  try {
    const [pendingResult, dispatchedResult] = await Promise.all([
      supabase.from('assignments').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('assignments').select('*', { count: 'exact', head: true }).eq('status', 'dispatched'),
    ]);
    if (pendingResult.error) return res.status(500).json({ error: pendingResult.error.message });
    if (dispatchedResult.error) return res.status(500).json({ error: dispatchedResult.error.message });
    return res.json({ pending: pendingResult.count ?? 0, dispatched: dispatchedResult.count ?? 0 });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// GET /seller/:sellerId — get assignments for a specific seller
router.get('/seller/:sellerId', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('seller_id', req.params.sellerId);
    if (error) return res.status(500).json({ error: error.message });
    const sorted = (data ?? []).sort((a, b) => relevantTimestamp(b) - relevantTimestamp(a));
    return res.json(await enrichAssignments(sorted));
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// POST / — create assignment
router.post('/', async (req: Request, res: Response) => {
  try {
    const { wig_id, seller_id } = req.body;
    const { data: assignment, error: assignError } = await supabase
      .from('assignments')
      .insert([{ wig_id, seller_id, status: 'pending', assigned_at: new Date().toISOString() }])
      .select()
      .single();
    if (assignError) return res.status(400).json({ error: assignError.message });

    await supabase.from('wigs').update({ status: 'assigned' }).eq('id', wig_id);
    return res.status(201).json(assignment);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

// PATCH /:id — update assignment status with side effects
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const { data: current, error: fetchError } = await supabase
      .from('assignments').select('*').eq('id', id).single();
    if (fetchError || !current) return res.status(404).json({ error: 'Assignment not found' });

    const timestampField: Record<string, string> = {
      dispatched: 'dispatched_at',
      assigned:   'assigned_at',
      sold:       'sold_at',
      returned:   'returned_at',
    };
    const tsUpdate = timestampField[status] ? { [timestampField[status]]: new Date().toISOString() } : {};

    const { data: updated, error: updateError } = await supabase
      .from('assignments')
      .update({ status, ...tsUpdate })
      .eq('id', id)
      .select()
      .single();
    if (updateError) return res.status(400).json({ error: updateError.message });

    if (status === 'sold') {
      await supabase.from('wigs').update({ status: 'sold' }).eq('id', current.wig_id);
    } else if (status === 'returned') {
      await supabase.from('wigs').update({ status: 'available' }).eq('id', current.wig_id);
    }

    return res.json(updated);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' });
  }
});

export default router;
