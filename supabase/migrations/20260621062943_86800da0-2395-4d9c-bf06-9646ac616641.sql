
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS name_ar TEXT;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS description_ar TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS title_ar TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_ar TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS room TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS style TEXT;

DELETE FROM public.order_items;
DELETE FROM public.wishlist;
DELETE FROM public.products;
DELETE FROM public.categories;

INSERT INTO public.categories (slug, name, name_ar, description, description_ar, image_url) VALUES
('chandeliers','Chandeliers','الثريات','Statement ceiling pieces','قطع سقف مميزة','https://images.unsplash.com/photo-1565374395542-0ce18882c857?w=900'),
('wall-sconces','Wall Sconces','إضاءة الجدران','Wall-mounted ambient light','إضاءة جدارية أنيقة','https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900'),
('led-strips','LED Strips','شرائط ليد','Smart RGB lighting strips','شرائط إضاءة ذكية','https://images.unsplash.com/photo-1558002038-1055907df827?w=900'),
('outdoor','Outdoor Lighting','إضاءة خارجية','Weatherproof exterior lights','إضاءة خارجية مقاومة','https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900'),
('smart','Smart Lighting','إضاءة ذكية','App-controlled smart bulbs','مصابيح ذكية بالتطبيق','https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=900'),
('spotlights','Spotlights','سبوت لايت','Precision accent lighting','إضاءة موجهة دقيقة','https://images.unsplash.com/photo-1592833167001-55d3c20c5b07?w=900'),
('table-lamps','Table Lamps','مصابيح طاولة','Desk and bedside lamps','مصابيح مكتب وطاولة','https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900'),
('floor-lamps','Floor Lamps','مصابيح أرضية','Tall standing fixtures','مصابيح أرضية طويلة','https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=900');

WITH cats AS (SELECT id, slug FROM public.categories)
INSERT INTO public.products (category_id, slug, title, title_ar, description, description_ar, price, image_url, stock, featured, room, style)
SELECT c.id, p.slug, p.title, p.title_ar, p.description, p.description_ar, p.price, p.image_url, p.stock, p.featured, p.room, p.style
FROM cats c JOIN (VALUES
  ('chandeliers','crystal-cascade','Crystal Cascade Chandelier','ثريا الكريستال المتدفقة','Hand-cut crystal tiers with brushed brass frame. 12 lights.','ثريا كريستال مقطع يدوياً مع إطار نحاسي مصقول، 12 إضاءة',1899.00,'https://images.unsplash.com/photo-1565374395542-0ce18882c857?w=900',12,true,'living','modern'),
  ('chandeliers','orbit-ring','Orbit Ring Chandelier','ثريا الحلقة المدارية','Triple-ring LED chandelier with diffused glow.','ثريا ليد ثلاثية الحلقات بإضاءة منتشرة',1299.00,'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900',8,true,'dining','contemporary'),
  ('chandeliers','arabesque-gold','Arabesque Gold','ثريا الأرابيسك الذهبية','Hand-forged Arabic-pattern brass chandelier.','ثريا نحاسية بنقش عربي مشغول يدوياً',2450.00,'https://images.unsplash.com/photo-1524634126442-357e0eac3c14?w=900',5,false,'majlis','arabic'),
  ('wall-sconces','linear-glow','Linear Glow Sconce','إضاءة جدارية خطية','Minimalist linear LED with warm 3000K output.','إضاءة جدارية ليد بسيطة 3000 كلفن',189.00,'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900',45,true,'hallway','minimal'),
  ('wall-sconces','dome-brass','Brass Dome Sconce','إضاءة نحاسية مقببة','Hand-spun brass dome with frosted glass.','نحاس مقبب مغزول يدوياً مع زجاج مصنفر',249.00,'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=900',30,false,'bedroom','classic'),
  ('wall-sconces','reading-arm','Articulating Reading Arm','ذراع قراءة قابلة للتحريك','Adjustable wall-mounted reading light.','إضاءة قراءة جدارية قابلة للتعديل',169.00,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900',50,false,'bedroom','industrial'),
  ('led-strips','aurora-rgb','Aurora RGB Strip 5m','شريط أورورا RGB 5م','16M colors, music sync, voice control.','16 مليون لون، تزامن موسيقي، تحكم صوتي',79.00,'https://images.unsplash.com/photo-1558002038-1055907df827?w=900',120,true,'gaming','modern'),
  ('led-strips','cove-warm','Cove Warm White 10m','شريط دافئ 10م','Slim profile cove lighting. 2700K.','إضاءة كوف نحيفة 2700 كلفن',119.00,'https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=900',80,false,'living','minimal'),
  ('led-strips','neon-flex','Neon Flex Rope','حبل النيون المرن','Bendable silicone neon for signage.','نيون سيليكون قابل للثني للديكور',99.00,'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=900',60,false,'gaming','modern'),
  ('outdoor','garden-bollard','Garden Bollard 60cm','عمود حديقة 60سم','IP65 weatherproof aluminum bollard.','عمود ألومنيوم IP65 مقاوم للطقس',149.00,'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900',40,true,'garden','modern'),
  ('outdoor','wall-lantern','Vintage Wall Lantern','فانوس جداري كلاسيكي','Bronze wall lantern with seeded glass.','فانوس جداري برونزي بزجاج محبب',229.00,'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=900',25,false,'entrance','classic'),
  ('outdoor','solar-path','Solar Path Lights x6','إضاءة مسار شمسية ×6','Auto on/off solar garden lights.','إضاءة شمسية تلقائية للحديقة',69.00,'https://images.unsplash.com/photo-1601985705806-5b9a71f6004f?w=900',100,false,'garden','minimal'),
  ('smart','smart-bulb-wifi','Smart WiFi Bulb E27','مصباح ذكي واي فاي E27','Color-changing, Alexa & Google Home.','مصباح ملون متوافق مع أليكسا وجوجل',24.00,'https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=900',300,true,'any','modern'),
  ('smart','smart-panel','Hexagon Smart Panels x6','ألواح ذكية سداسية ×6','Touch-reactive wall light panels.','ألواح جدارية تفاعلية باللمس',299.00,'https://images.unsplash.com/photo-1558002038-1055907df827?w=900',35,true,'gaming','modern'),
  ('smart','motion-sensor','Motion Sensor Strip','شريط بحساس حركة','Stairs/closet auto LED with PIR sensor.','إضاءة تلقائية بحساس حركة',45.00,'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=900',150,false,'stairs','minimal'),
  ('spotlights','track-3head','Triple-Head Track Light','إضاءة موجهة ثلاثية','Adjustable GU10 track spotlight.','إضاءة مسار ثلاثية قابلة للتعديل',139.00,'https://images.unsplash.com/photo-1592833167001-55d3c20c5b07?w=900',45,false,'kitchen','industrial'),
  ('spotlights','recessed-cob','Recessed COB Downlight','إضاءة منخفضة مدمجة','12W slim recessed COB. 6 pack.','إضاءة COB مدمجة 12 واط، 6 قطع',89.00,'https://images.unsplash.com/photo-1592833167001-55d3c20c5b07?w=900',90,false,'any','minimal'),
  ('spotlights','picture-light','Picture Frame Light','إضاءة لوحات فنية','Brass art-illuminating light. Battery + plug.','إضاءة فنون نحاسية بطارية وكهرباء',119.00,'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900',20,false,'living','classic'),
  ('table-lamps','dome-marble','Marble Dome Lamp','مصباح رخامي مقبب','Italian marble base, linen shade.','قاعدة رخام إيطالي مع غطاء كتاني',289.00,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900',18,true,'bedroom','contemporary'),
  ('table-lamps','desk-arc','Arc Architect Desk Lamp','مصباح المهندس المقوس','USB-C, wireless charging base, dimmable.','USB-C، شحن لاسلكي، إضاءة متدرجة',179.00,'https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=900',55,false,'office','industrial'),
  ('table-lamps','bedside-mushroom','Mushroom Bedside Lamp','مصباح طاولة الفطر','Glass mushroom lamp, warm glow.','مصباح زجاجي بشكل الفطر، إضاءة دافئة',99.00,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900',70,false,'bedroom','contemporary'),
  ('floor-lamps','arc-marble','Arc Marble Floor Lamp','مصباح أرضي مقوس رخامي','1.8m arc, marble base, brass arm.','قوس 1.8م، قاعدة رخام، ذراع نحاس',649.00,'https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=900',12,true,'living','contemporary'),
  ('floor-lamps','tripod-linen','Tripod Linen Floor Lamp','مصباح أرضي ثلاثي الأرجل','Walnut tripod base, drum linen shade.','قاعدة جوز ثلاثية مع غطاء كتاني',329.00,'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=900',22,false,'living','classic'),
  ('floor-lamps','torchiere-led','LED Torchiere 1.9m','مشعل ليد 1.9م','Up-light dimmable LED column.','عمود ليد متدرج للإضاءة العلوية',249.00,'https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=900',30,false,'office','minimal')
) AS p(cat_slug, slug, title, title_ar, description, description_ar, price, image_url, stock, featured, room, style)
ON c.slug = p.cat_slug;
