CREATE TABLE public.order_tracking (
  order_code TEXT PRIMARY KEY,
  status public.order_status NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  item_count INTEGER NOT NULL DEFAULT 0
);
GRANT SELECT ON public.order_tracking TO anon, authenticated;
GRANT ALL ON public.order_tracking TO service_role;
ALTER TABLE public.order_tracking ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can track with an order code" ON public.order_tracking FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.refresh_order_tracking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_order_id UUID;
BEGIN
  target_order_id := COALESCE(NEW.order_id, OLD.order_id, NEW.id, OLD.id);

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
REVOKE EXECUTE ON FUNCTION public.refresh_order_tracking() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER orders_refresh_tracking_after_insert_update
AFTER INSERT OR UPDATE OF status, total ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.refresh_order_tracking();

CREATE TRIGGER order_items_refresh_tracking_after_insert_delete
AFTER INSERT OR DELETE ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.refresh_order_tracking();

INSERT INTO public.order_tracking (order_code, status, created_at, updated_at, total, item_count)
SELECT o.order_code, o.status, o.created_at, o.updated_at, o.total, count(oi.id)::integer
FROM public.orders o
LEFT JOIN public.order_items oi ON oi.order_id = o.id
GROUP BY o.id
ON CONFLICT (order_code) DO UPDATE SET
  status = EXCLUDED.status,
  updated_at = EXCLUDED.updated_at,
  total = EXCLUDED.total,
  item_count = EXCLUDED.item_count;

DROP POLICY IF EXISTS "Visitors can create orders" ON public.orders;
CREATE POLICY "Visitors can create valid orders" ON public.orders
FOR INSERT TO anon
WITH CHECK (
  user_id IS NULL
  AND length(trim(full_name)) BETWEEN 2 AND 120
  AND email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  AND length(trim(address)) BETWEEN 5 AND 240
  AND length(trim(city)) BETWEEN 2 AND 120
  AND length(trim(country)) BETWEEN 2 AND 120
  AND length(trim(postal_code)) BETWEEN 1 AND 40
  AND total >= 0
);

DROP POLICY IF EXISTS "Visitors insert order items" ON public.order_items;
CREATE POLICY "Visitors insert valid order items" ON public.order_items
FOR INSERT TO anon
WITH CHECK (
  quantity BETWEEN 1 AND 999
  AND unit_price >= 0
  AND length(trim(title)) BETWEEN 1 AND 180
  AND EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id IS NULL)
);

DROP FUNCTION IF EXISTS public.track_order_public(TEXT);
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;