import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();

// GET / — group wigs by (style, color, size) with counts
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { data: wigs, error } = await supabase.from('wigs').select('*');

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    if (!wigs) {
      return res.json([]);
    }

    // Group by style+color+size
    const groupMap = new Map<
      string,
      {
        style: string;
        color: string;
        size: string;
        total: number;
        available: number;
        assigned: number;
        sold: number;
      }
    >();

    for (const wig of wigs) {
      const style = wig.style ?? wig.name ?? (wig as any).wig_style ?? 'Untitled';
      const color = wig.color ?? (wig as any).wig_color ?? 'Unknown';
      const size = wig.size ?? (wig as any).wig_size ?? 'Unknown';
      const rawStatus = String(wig.status ?? '').trim().toLowerCase();
      const status = rawStatus === 'assigned' ? 'assigned' : rawStatus === 'sold' ? 'sold' : 'available';
      const key = `${style}||${color}||${size}`;

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          style,
          color,
          size,
          total: 0,
          available: 0,
          assigned: 0,
          sold: 0,
        });
      }

      const group = groupMap.get(key)!;
      group.total += 1;

      if (status === 'available') group.available += 1;
      else if (status === 'assigned') group.assigned += 1;
      else if (status === 'sold') group.sold += 1;
    }

    const result = Array.from(groupMap.values()).sort((a, b) =>
      a.style.localeCompare(b.style)
    );

    return res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

// GET /:style/:color/:size/sellers — return sellers who have this wig type assigned
router.get('/:style/:color/:size/sellers', async (req: Request, res: Response) => {
  try {
    const { style, color, size } = req.params;

    const { data: assignments, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('wig_style', style)
      .eq('wig_color', color)
      .eq('wig_size', size)
      .eq('status', 'assigned');

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json(assignments ?? []);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});

export default router;
