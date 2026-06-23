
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
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ===== PROFILES =====
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

-- Auto-create profile + assign role on signup (first user => admin)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
  assigned_role app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  );

  SELECT COUNT(*) INTO user_count FROM public.user_roles;
  IF user_count = 0 THEN
    assigned_role := 'admin';
  ELSE
    assigned_role := 'user';
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at helper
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

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== CATEGORIES =====
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view categories"
  ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ===== PRODUCTS =====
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view products"
  ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER products_set_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== ORDERS =====
CREATE TYPE public.order_status AS ENUM ('pending','processing','shipped','delivered','cancelled');

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status order_status NOT NULL DEFAULT 'pending',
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
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own orders"
  ON public.orders FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Users create own orders"
  ON public.orders FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins view all orders"
  ON public.orders FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER orders_set_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== ORDER ITEMS =====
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
GRANT SELECT, INSERT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own order items"
  ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));
CREATE POLICY "Users insert own order items"
  ON public.order_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));
CREATE POLICY "Admins view all order items"
  ON public.order_items FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ===== WISHLIST =====
CREATE TABLE public.wishlist (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
GRANT SELECT, INSERT, DELETE ON public.wishlist TO authenticated;
GRANT ALL ON public.wishlist TO service_role;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their wishlist"
  ON public.wishlist FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ===== SEED CATEGORIES & PRODUCTS =====
INSERT INTO public.categories (name, slug, image_url) VALUES
  ('Audio', 'audio', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'),
  ('Computing', 'computing', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800'),
  ('Peripherals', 'peripherals', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800'),
  ('Mobile', 'mobile', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800'),
  ('Cameras', 'cameras', 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800'),
  ('Storage', 'storage', 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=800');

WITH cat AS (SELECT id, slug FROM public.categories)
INSERT INTO public.products (title, slug, description, price, stock, image_url, category_id, featured, rating) VALUES
  ('Quantum Audio G3', 'quantum-audio-g3', 'Lossless wireless headphones with carbon-fiber architecture and 40h battery life.', 299.00, 42, 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800', (SELECT id FROM cat WHERE slug='audio'), true, 4.8),
  ('Cinema Lens XL', 'cinema-lens-xl', 'Professional 50mm prime lens crafted for full-frame sensors.', 1299.00, 12, 'https://images.unsplash.com/photo-1606986628253-49b30be60ba8?w=800', (SELECT id FROM cat WHERE slug='cameras'), true, 4.9),
  ('TerraDrive 4TB', 'terradrive-4tb', 'Brushed aluminum external SSD with USB-C 20Gbps transfer speeds.', 349.00, 60, 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=800', (SELECT id FROM cat WHERE slug='storage'), true, 4.7),
  ('Ghost Pointer', 'ghost-pointer', 'Wireless precision mouse with magnetic charging dock.', 89.00, 200, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800', (SELECT id FROM cat WHERE slug='peripherals'), true, 4.6),
  ('Nexus Phone X', 'nexus-phone-x', 'Modular next-gen smartphone with swappable camera modules.', 899.00, 35, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800', (SELECT id FROM cat WHERE slug='mobile'), true, 4.5),
  ('Apex Switch-75', 'apex-switch-75', 'Hot-swappable mechanical keyboard, 75% layout, gasket mount.', 245.00, 80, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800', (SELECT id FROM cat WHERE slug='peripherals'), false, 4.7),
  ('Halo Studio Monitor', 'halo-studio-monitor', 'Reference-grade studio monitor speakers, 6" woofer.', 749.00, 18, 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800', (SELECT id FROM cat WHERE slug='audio'), false, 4.6),
  ('Vector Laptop Pro 14', 'vector-laptop-pro-14', '14-inch ultrabook with carbon shell and OLED display.', 1899.00, 22, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800', (SELECT id FROM cat WHERE slug='computing'), true, 4.8),
  ('Flux Smartwatch', 'flux-smartwatch', 'Titanium smartwatch with AMOLED display and ECG sensor.', 449.00, 90, 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800', (SELECT id FROM cat WHERE slug='mobile'), false, 4.4),
  ('Orbit Webcam 4K', 'orbit-webcam-4k', 'AI-tracking 4K webcam with hardware privacy shutter.', 219.00, 75, 'https://images.unsplash.com/photo-1623949556303-b0d17d198863?w=800', (SELECT id FROM cat WHERE slug='cameras'), false, 4.5),
  ('Pulse Buds Pro', 'pulse-buds-pro', 'Active noise cancelling earbuds with spatial audio.', 199.00, 150, 'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=800', (SELECT id FROM cat WHERE slug='audio'), false, 4.6),
  ('Mesa Mini Desktop', 'mesa-mini-desktop', 'Compact desktop, 32GB RAM, 1TB NVMe, ray-traced graphics.', 1599.00, 14, 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=800', (SELECT id FROM cat WHERE slug='computing'), false, 4.7);
