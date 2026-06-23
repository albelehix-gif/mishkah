CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TYPE public.order_status AS ENUM ('pending','processing','shipped','delivered','cancelled');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  email TEXT,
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

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
  assigned_role public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  );
  SELECT COUNT(*) INTO user_count FROM public.user_roles;
  assigned_role := CASE WHEN user_count = 0 THEN 'admin'::public.app_role ELSE 'user'::public.app_role END;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image_url TEXT,
  description TEXT,
  name_ar TEXT,
  description_ar TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage categories" ON public.categories FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  featured BOOLEAN NOT NULL DEFAULT false,
  rating NUMERIC(2,1) DEFAULT 4.5,
  title_ar TEXT,
  description_ar TEXT,
  room TEXT,
  style TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view products" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage products" ON public.products FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_images TO anon, authenticated;
GRANT ALL ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view product images" ON public.product_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage product images" ON public.product_images FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  user_id UUID,
  status public.order_status NOT NULL DEFAULT 'pending',
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT INSERT ON public.orders TO anon;
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can create orders" ON public.orders FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Users view own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own orders" ON public.orders FOR INSERT TO authenticated WITH CHECK (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Admins view all orders" ON public.orders FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update orders" ON public.orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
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
GRANT INSERT ON public.order_items TO anon;
GRANT SELECT, INSERT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors insert order items" ON public.order_items FOR INSERT TO anon WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id));
CREATE POLICY "Users view own order items" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));
CREATE POLICY "Users insert own order items" ON public.order_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id IS NULL OR o.user_id = auth.uid())));
CREATE POLICY "Admins view all order items" ON public.order_items FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.wishlist (
  user_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
GRANT SELECT, INSERT, DELETE ON public.wishlist TO authenticated;
GRANT ALL ON public.wishlist TO service_role;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their wishlist" ON public.wishlist FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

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
  IF available IS NULL THEN RAISE EXCEPTION 'Product % not found', NEW.product_id; END IF;
  IF available < NEW.quantity THEN
    RAISE EXCEPTION 'Insufficient stock for "%": only % left', NEW.title, available USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.validate_and_decrement_stock() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER order_items_decrement_stock BEFORE INSERT ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.validate_and_decrement_stock();

CREATE OR REPLACE FUNCTION public.restore_stock_on_order_cancel()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status <> 'cancelled' THEN
    UPDATE public.products p SET stock = p.stock + oi.quantity FROM public.order_items oi WHERE oi.order_id = NEW.id AND oi.product_id = p.id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.restore_stock_on_order_cancel() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER orders_restore_stock_on_cancel AFTER UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.restore_stock_on_order_cancel();

CREATE OR REPLACE FUNCTION public.track_order_public(_order_code TEXT)
RETURNS TABLE(order_code TEXT, status public.order_status, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ, total NUMERIC, item_count BIGINT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.order_code, o.status, o.created_at, o.updated_at, o.total, count(oi.id) AS item_count
  FROM public.orders o
  LEFT JOIN public.order_items oi ON oi.order_id = o.id
  WHERE o.order_code = upper(trim(_order_code))
  GROUP BY o.id
$$;
GRANT EXECUTE ON FUNCTION public.track_order_public(TEXT) TO anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.order_items REPLICA IDENTITY FULL;
ALTER TABLE public.products REPLICA IDENTITY FULL;

INSERT INTO public.categories (slug, name, name_ar, description, description_ar, image_url) VALUES
('chandeliers','Chandeliers','الثريات','Statement ceiling pieces','قطع سقف مميزة','https://images.unsplash.com/photo-1565374395542-0ce18882c857?w=900'),
('wall-sconces','Wall Sconces','إضاءة الجدران','Wall-mounted ambient light','إضاءة جدارية أنيقة','https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900'),
('led-strips','LED Strips','شرائط ليد','Smart RGB lighting strips','شرائط إضاءة ذكية','https://images.unsplash.com/photo-1558002038-1055907df827?w=900'),
('outdoor','Outdoor Lighting','إضاءة خارجية','Weatherproof exterior lights','إضاءة خارجية مقاومة','https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900'),
('smart','Smart Lighting','إضاءة ذكية','App-controlled smart bulbs','مصابيح ذكية بالتطبيق','https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=900'),
('spotlights','Spotlights','سبوت لايت','Precision accent lighting','إضاءة موجهة دقيقة','https://images.unsplash.com/photo-1592833167001-55d3c20c5b07?w=900'),
('table-lamps','Table Lamps','مصابيح طاولة','Desk and bedside lamps','مصابيح مكتب وطاولة','https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900'),
('floor-lamps','Floor Lamps','مصابيح أرضية','Tall standing fixtures','مصابيح أرضية طويلة','https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=900');

WITH cats AS (SELECT id, slug FROM public.categories), inserted AS (
INSERT INTO public.products (category_id, slug, title, title_ar, description, description_ar, price, image_url, stock, featured, room, style)
SELECT c.id, p.slug, p.title, p.title_ar, p.description, p.description_ar, p.price, p.image_url, p.stock, p.featured, p.room, p.style
FROM cats c JOIN (VALUES
  ('chandeliers','crystal-cascade','Crystal Cascade Chandelier','ثريا الكريستال المتدفقة','Hand-cut crystal tiers with brushed brass frame. 12 lights.','ثريا كريستال مقطع يدوياً مع إطار نحاسي مصقول، 12 إضاءة',1899.00,'https://images.unsplash.com/photo-1565374395542-0ce18882c857?w=900',12,true,'living','modern'),
  ('chandeliers','orbit-ring','Orbit Ring Chandelier','ثريا الحلقة المدارية','Triple-ring LED chandelier with diffused glow.','ثريا ليد ثلاثية الحلقات بإضاءة منتشرة',1299.00,'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900',8,true,'dining','contemporary'),
  ('wall-sconces','linear-glow','Linear Glow Sconce','إضاءة جدارية خطية','Minimalist linear LED with warm 3000K output.','إضاءة جدارية ليد بسيطة 3000 كلفن',189.00,'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900',45,true,'hallway','minimal'),
  ('led-strips','aurora-rgb','Aurora RGB Strip 5m','شريط أورورا RGB 5م','16M colors, music sync, voice control.','16 مليون لون، تزامن موسيقي، تحكم صوتي',79.00,'https://images.unsplash.com/photo-1558002038-1055907df827?w=900',120,true,'gaming','modern'),
  ('outdoor','garden-bollard','Garden Bollard 60cm','عمود حديقة 60سم','IP65 weatherproof aluminum bollard.','عمود ألومنيوم IP65 مقاوم للطقس',149.00,'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900',40,true,'garden','modern'),
  ('smart','smart-bulb-wifi','Smart WiFi Bulb E27','مصباح ذكي واي فاي E27','Color-changing, Alexa & Google Home.','مصباح ملون متوافق مع أليكسا وجوجل',24.00,'https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=900',300,true,'any','modern'),
  ('spotlights','track-3head','Triple-Head Track Light','إضاءة موجهة ثلاثية','Adjustable GU10 track spotlight.','إضاءة مسار ثلاثية قابلة للتعديل',139.00,'https://images.unsplash.com/photo-1592833167001-55d3c20c5b07?w=900',45,false,'kitchen','industrial'),
  ('table-lamps','dome-marble','Marble Dome Lamp','مصباح رخامي مقبب','Italian marble base, linen shade.','قاعدة رخام إيطالي مع غطاء كتاني',289.00,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900',18,true,'bedroom','contemporary'),
  ('floor-lamps','arc-marble','Arc Marble Floor Lamp','مصباح أرضي مقوس رخامي','1.8m arc, marble base, brass arm.','قوس 1.8م، قاعدة رخام، ذراع نحاس',649.00,'https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=900',12,true,'living','contemporary')
) AS p(cat_slug, slug, title, title_ar, description, description_ar, price, image_url, stock, featured, room, style)
ON c.slug = p.cat_slug
RETURNING id, image_url, title)
INSERT INTO public.product_images (product_id, image_url, alt_text, sort_order)
SELECT id, image_url, title, 0 FROM inserted WHERE image_url IS NOT NULL;