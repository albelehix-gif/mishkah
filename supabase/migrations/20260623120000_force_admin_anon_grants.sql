-- Re-apply: open admin tables to anon (accounts disabled, admin gated client-side)
-- and ensure refresh_order_tracking trigger handles both tables.

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO anon;
GRANT ALL ON public.categories TO service_role;
GRANT ALL ON public.products TO service_role;
GRANT ALL ON public.product_images TO service_role;

DROP POLICY IF EXISTS "Anyone can manage categories" ON public.categories;
DROP POLICY IF EXISTS "Anon can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Anon can update categories" ON public.categories;
DROP POLICY IF EXISTS "Anon can delete categories" ON public.categories;
CREATE POLICY "Anon full access categories" ON public.categories FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can manage products" ON public.products;
CREATE POLICY "Anon full access products" ON public.products FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can manage product images" ON public.product_images;
CREATE POLICY "Anon full access product_images" ON public.product_images FOR ALL TO anon USING (true) WITH CHECK (true);

-- Fix refresh_order_tracking trigger to branch on table name
CREATE OR REPLACE FUNCTION public.refresh_order_tracking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_order_id UUID;
BEGIN
  IF TG_TABLE_NAME = 'orders' THEN
    target_order_id := COALESCE(NEW.id, OLD.id);
  ELSE
    target_order_id := COALESCE(NEW.order_id, OLD.order_id);
  END IF;
  IF target_order_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  INSERT INTO public.order_tracking (order_code, status, created_at, updated_at, total, item_count)
  SELECT o.order_code, o.status, o.created_at, o.updated_at, o.total, count(oi.id)::integer
  FROM public.orders o
  LEFT JOIN public.order_items oi ON oi.order_id = o.id
  WHERE o.id = target_order_id
  GROUP BY o.id
  ON CONFLICT (order_code) DO UPDATE SET
    status = EXCLUDED.status,
    updated_at = EXCLUDED.updated_at,
    total = EXCLUDED.total,
    item_count = EXCLUDED.item_count;
  RETURN COALESCE(NEW, OLD);
END;
$$;
