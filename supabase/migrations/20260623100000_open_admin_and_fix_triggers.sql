-- Fix refresh_order_tracking — branch on which table fired the trigger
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

CREATE OR REPLACE FUNCTION public.validate_and_decrement_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  available INTEGER;
BEGIN
  IF NEW.product_id IS NULL THEN RETURN NEW; END IF;
  SELECT stock INTO available FROM public.products WHERE id = NEW.product_id FOR UPDATE;
  IF available IS NULL THEN
    NEW.product_id := NULL;
    RETURN NEW;
  END IF;
  IF available < NEW.quantity THEN
    RAISE EXCEPTION 'Insufficient stock for "%": only % left', NEW.title, available USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$;

-- Open up admin tables to anon since accounts are disabled (admin is client-gated)
GRANT INSERT, UPDATE, DELETE ON public.products TO anon;
DROP POLICY IF EXISTS "Anyone can manage products" ON public.products;
CREATE POLICY "Anyone can manage products" ON public.products FOR ALL TO anon USING (true) WITH CHECK (true);

GRANT INSERT, UPDATE, DELETE ON public.categories TO anon;
DROP POLICY IF EXISTS "Anyone can manage categories" ON public.categories;
CREATE POLICY "Anyone can manage categories" ON public.categories FOR ALL TO anon USING (true) WITH CHECK (true);

GRANT INSERT, UPDATE, DELETE ON public.product_images TO anon;
DROP POLICY IF EXISTS "Anyone can manage product images" ON public.product_images;
CREATE POLICY "Anyone can manage product images" ON public.product_images FOR ALL TO anon USING (true) WITH CHECK (true);

GRANT SELECT, UPDATE ON public.orders TO anon;
DROP POLICY IF EXISTS "Anon can read all orders" ON public.orders;
CREATE POLICY "Anon can read all orders" ON public.orders FOR SELECT TO anon USING (true);
DROP POLICY IF EXISTS "Anon can update orders" ON public.orders;
CREATE POLICY "Anon can update orders" ON public.orders FOR UPDATE TO anon USING (true) WITH CHECK (true);

GRANT SELECT ON public.order_items TO anon;
DROP POLICY IF EXISTS "Anon can read all order items" ON public.order_items;
CREATE POLICY "Anon can read all order items" ON public.order_items FOR SELECT TO anon USING (true);
