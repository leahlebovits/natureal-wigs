import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

// GET / — all sellers with balance summary
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data: sellers, error: sellersError } = await supabase
      .from('sellers')
      .select('id, first_name, last_name')
      .order('first_name');

    if (sellersError) return res.status(500).json({ error: sellersError.message });

    const results = await Promise.all(
      (sellers ?? []).map(async (seller: any) => {
        const { data: assignments } = await supabase
          .from('assignments')
          .select('wig_id')
          .eq('seller_id', seller.id)
          .neq('status', 'returned');

        const wigIds = (assignments ?? []).map((a: any) => a.wig_id).filter(Boolean);
        let totalBilled = 0;
        if (wigIds.length > 0) {
          const { data: wigs } = await supabase
            .from('wigs')
            .select('id, price')
            .in('id', wigIds);
          const priceMap = new Map((wigs ?? []).map((w: any) => [w.id, Number(w.price) || 0]));
          totalBilled = (assignments ?? []).reduce(
            (sum: number, a: any) => sum + (priceMap.get(a.wig_id) ?? 0),
            0
          );
        }

        const { data: payments } = await supabase
          .from('payments')
          .select('amount')
          .eq('seller_id', seller.id);
        const totalPaid = (payments ?? []).reduce(
          (sum: number, p: any) => sum + (Number(p.amount) || 0),
          0
        );

        return {
          seller_id: seller.id,
          seller_name: [seller.first_name, seller.last_name].filter(Boolean).join(' '),
          wig_count: (assignments ?? []).length,
          total_billed: totalBilled,
          total_paid: totalPaid,
          outstanding: totalBilled - totalPaid,
        };
      })
    );

    return res.json(results);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// GET /:sellerId — detailed billing for one seller
router.get('/:sellerId', async (req: Request, res: Response) => {
  try {
    const { sellerId } = req.params;

    const sellerResult = await supabase
      .from('sellers')
      .select('id, first_name, last_name, phone_1, email')
      .eq('id', sellerId)
      .single();

    if (sellerResult.error || !sellerResult.data) {
      return res.status(404).json({ error: 'Seller not found' });
    }

    const assignmentsResult = await supabase
      .from('assignments')
      .select('*')
      .eq('seller_id', sellerId)
      .neq('status', 'returned');

    if (assignmentsResult.error) {
      console.error('[billing] assignments query error:', assignmentsResult.error);
      return res.status(500).json({ error: assignmentsResult.error.message });
    }

    const assignments = assignmentsResult.data ?? [];
    const wigIds = assignments.map((a: any) => a.wig_id).filter(Boolean);

    let wigMap = new Map<string, { price: number; name: string; color: string; size: string; barcode: string }>();
    if (wigIds.length > 0) {
      const wigsResult = await supabase
        .from('wigs')
        .select('id, price, name, color, size, barcode')
        .in('id', wigIds);
      if (!wigsResult.error) {
        wigMap = new Map(
          (wigsResult.data ?? []).map((w: any) => [
            w.id,
            { price: Number(w.price) || 0, name: w.name ?? '', color: w.color ?? '', size: w.size ?? '', barcode: w.barcode ?? '' },
          ])
        );
      }
    }

    const lineItems = assignments.map((a: any) => {
      const wig = wigMap.get(a.wig_id);
      return {
        ...a,
        wig_style: a.wig_style || wig?.name || '',
        wig_color: a.wig_color || wig?.color || '',
        wig_size:  a.wig_size  || wig?.size  || '',
        barcode:   a.barcode   || wig?.barcode || '',
        price: wig?.price ?? 0,
      };
    });

    const totalBilled = lineItems.reduce((sum: number, a: any) => sum + a.price, 0);

    const paymentsResult = await supabase
      .from('payments')
      .select('*')
      .eq('seller_id', sellerId)
      .order('payment_date', { ascending: false });

    const payments = paymentsResult.data ?? [];
    const totalPaid = payments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);

    return res.json({
      seller: sellerResult.data,
      line_items: lineItems,
      payments,
      total_billed: totalBilled,
      total_paid: totalPaid,
      outstanding: totalBilled - totalPaid,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// POST /:sellerId/payments — record a payment
router.post('/:sellerId/payments', async (req: Request, res: Response) => {
  try {
    const { sellerId } = req.params;
    const { amount, payment_date, notes, wig_ids } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }

    const today = new Date().toISOString().slice(0, 10);

    const { data, error } = await supabase
      .from('payments')
      .insert([{
        seller_id: sellerId,
        amount: Number(amount),
        payment_date: payment_date || today,
        notes: notes || null,
        wig_ids: wig_ids && wig_ids.length > 0 ? wig_ids : null,
      }])
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    if (wig_ids && wig_ids.length > 0) {
      await supabase.from('wigs').update({ status: 'sold' }).in('id', wig_ids);
      await supabase.from('assignments')
        .update({ status: 'sold' })
        .eq('seller_id', sellerId)
        .in('wig_id', wig_ids);
    }

    return res.status(201).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// DELETE /:sellerId/payments/:paymentId — void a payment
router.delete('/:sellerId/payments/:paymentId', async (req: Request, res: Response) => {
  try {
    const { paymentId } = req.params;
    const { error } = await supabase.from('payments').delete().eq('id', paymentId);
    if (error) return res.status(400).json({ error: error.message });
    return res.status(204).send();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

export default router;
