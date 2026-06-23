
-- ===== ROLES =====
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT, avatar_url TEXT, email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE user_count INTEGER; assigned_role app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)),
    NEW.email, NEW.raw_user_meta_data->>'avatar_url'
  );
  SELECT COUNT(*) INTO user_count FROM public.user_roles;
  IF user_count = 0 THEN assigned_role := 'admin'; ELSE assigned_role := 'user'; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, image_url TEXT,
  description TEXT, name_ar TEXT, description_ar TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon full access categories" ON public.categories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, description TEXT,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  featured BOOLEAN NOT NULL DEFAULT false,
  rating NUMERIC(2,1) DEFAULT 4.5,
  title_ar TEXT, description_ar TEXT, room TEXT, style TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon full access products" ON public.products FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO anon, authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon full access product_images" ON public.product_images FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TYPE public.order_status AS ENUM ('pending','processing','shipped','delivered','cancelled');

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  order_code TEXT UNIQUE,
  status order_status NOT NULL DEFAULT 'pending',
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  full_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT,
  address TEXT NOT NULL, city TEXT NOT NULL, postal_code TEXT NOT NULL, country TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO anon, authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon full access orders" ON public.orders FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER orders_set_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_items TO anon, authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon full access order_items" ON public.order_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.wishlist (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
GRANT SELECT, INSERT, DELETE ON public.wishlist TO authenticated;
GRANT ALL ON public.wishlist TO service_role;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their wishlist" ON public.wishlist FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Order tracking summary table (public read by order_code)
CREATE TABLE public.order_tracking (
  order_code TEXT PRIMARY KEY,
  status order_status NOT NULL,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  item_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.order_tracking TO anon, authenticated;
GRANT ALL ON public.order_tracking TO service_role;
ALTER TABLE public.order_tracking ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read order tracking" ON public.order_tracking FOR SELECT TO anon, authenticated USING (true);

-- Refresh trigger (fixed to branch on table name)
CREATE OR REPLACE FUNCTION public.refresh_order_tracking()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target_order_id UUID;
BEGIN
  IF TG_TABLE_NAME = 'orders' THEN target_order_id := COALESCE(NEW.id, OLD.id);
  ELSE target_order_id := COALESCE(NEW.order_id, OLD.order_id); END IF;
  IF target_order_id IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;
  INSERT INTO public.order_tracking (order_code, status, created_at, updated_at, total, item_count)
  SELECT o.order_code, o.status, o.created_at, o.updated_at, o.total, count(oi.id)::integer
  FROM public.orders o LEFT JOIN public.order_items oi ON oi.order_id = o.id
  WHERE o.id = target_order_id AND o.order_code IS NOT NULL
  GROUP BY o.id
  ON CONFLICT (order_code) DO UPDATE SET
    status = EXCLUDED.status, updated_at = EXCLUDED.updated_at,
    total = EXCLUDED.total, item_count = EXCLUDED.item_count;
  RETURN COALESCE(NEW, OLD);
END; $$;

CREATE TRIGGER refresh_order_tracking_orders AFTER INSERT OR UPDATE OR DELETE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.refresh_order_tracking();
CREATE TRIGGER refresh_order_tracking_items AFTER INSERT OR UPDATE OR DELETE ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.refresh_order_tracking();

-- Stock validation trigger
CREATE OR REPLACE FUNCTION public.validate_and_decrement_stock()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE available INTEGER;
BEGIN
  IF NEW.product_id IS NULL THEN RETURN NEW; END IF;
  SELECT stock INTO available FROM public.products WHERE id = NEW.product_id FOR UPDATE;
  IF available IS NULL THEN NEW.product_id := NULL; RETURN NEW; END IF;
  IF available < NEW.quantity THEN
    RAISE EXCEPTION 'Insufficient stock for "%": only % left', NEW.title, available USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;
  RETURN NEW;
END; $$;

CREATE TRIGGER validate_stock_before_insert BEFORE INSERT ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.validate_and_decrement_stock();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_tracking;

-- ===== SEED CATEGORIES =====
INSERT INTO public.categories (slug, name, name_ar, description, description_ar, image_url) VALUES
('chandeliers','Chandeliers','الثريات','Statement ceiling pieces','قطع سقف مميزة','https://images.unsplash.com/photo-1565374395542-0ce18882c857?w=900'),
('wall-sconces','Wall Sconces','إضاءة الجدران','Wall-mounted ambient light','إضاءة جدارية أنيقة','https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900'),
('led-strips','LED Strips','شرائط ليد','Smart RGB lighting strips','شرائط إضاءة ذكية','https://images.unsplash.com/photo-1558002038-1055907df827?w=900'),
('outdoor','Outdoor Lighting','إضاءة خارجية','Weatherproof exterior lights','إضاءة خارجية مقاومة','https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900'),
('smart','Smart Lighting','إضاءة ذكية','App-controlled smart bulbs','مصابيح ذكية بالتطبيق','https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=900'),
('spotlights','Spotlights','سبوت لايت','Precision accent lighting','إضاءة موجهة دقيقة','https://images.unsplash.com/photo-1592833167001-55d3c20c5b07?w=900'),
('table-lamps','Table Lamps','مصابيح طاولة','Desk and bedside lamps','مصابيح مكتب وطاولة','https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900'),
('floor-lamps','Floor Lamps','مصابيح أرضية','Tall standing fixtures','مصابيح أرضية طويلة','https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=900');
