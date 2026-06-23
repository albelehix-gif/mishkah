-- ============================================================
-- Stock validation & auto-decrement on order_items
-- + restore on delete (cancellation)
-- + realtime publication for orders/order_items
-- ============================================================

-- BEFORE INSERT trigger: lock product row, validate stock, decrement.
CREATE OR REPLACE FUNCTION public.validate_and_decrement_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  available INTEGER;
BEGIN
  IF NEW.product_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Lock the product row to prevent race conditions
  SELECT stock INTO available
  FROM public.products
  WHERE id = NEW.product_id
  FOR UPDATE;

  IF available IS NULL THEN
    RAISE EXCEPTION 'Product % not found', NEW.product_id;
  END IF;

  IF available < NEW.quantity THEN
    RAISE EXCEPTION 'Insufficient stock for "%": only % left', NEW.title, available
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.products
  SET stock = stock - NEW.quantity
  WHERE id = NEW.product_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS order_items_decrement_stock ON public.order_items;
CREATE TRIGGER order_items_decrement_stock
  BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.validate_and_decrement_stock();

-- AFTER DELETE trigger: restore stock (used when an order is cancelled & items removed)
CREATE OR REPLACE FUNCTION public.restore_stock_on_item_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.product_id IS NOT NULL THEN
    UPDATE public.products
    SET stock = stock + OLD.quantity
    WHERE id = OLD.product_id;
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS order_items_restore_stock ON public.order_items;
CREATE TRIGGER order_items_restore_stock
  AFTER DELETE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.restore_stock_on_item_delete();

-- When an order moves to 'cancelled', restore its items' stock (idempotent: relies on items still present).
CREATE OR REPLACE FUNCTION public.restore_stock_on_order_cancel()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status <> 'cancelled' THEN
    UPDATE public.products p
    SET stock = p.stock + oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND oi.product_id = p.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_restore_stock_on_cancel ON public.orders;
CREATE TRIGGER orders_restore_stock_on_cancel
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.restore_stock_on_order_cancel();

REVOKE EXECUTE ON FUNCTION public.validate_and_decrement_stock() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restore_stock_on_item_delete() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restore_stock_on_order_cancel() FROM PUBLIC, anon, authenticated;

-- Realtime: stream orders + items to subscribed admins
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;

ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.order_items REPLICA IDENTITY FULL;
ALTER TABLE public.products REPLICA IDENTITY FULL;
