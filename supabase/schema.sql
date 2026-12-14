-- ============================================================================
-- DinePulse Restaurant POS Platform — Complete Single-Execution Supabase SQL
-- Paste this ENTIRE file into Supabase Dashboard → SQL Editor → Run (1 execution)
-- Includes: Tables, Indexes, RLS Policies, Realtime, and Full Initial Seed Data
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. BRAND OUTLETS (Super Admin + Multi-Tenancy Root)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.brand_outlets (
  id TEXT PRIMARY KEY DEFAULT ('bo-' || replace(uuid_generate_v4()::text, '-', '')),
  brand_name TEXT NOT NULL,
  outlet_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  workspace_key TEXT,
  custom_domain TEXT DEFAULT '',
  owner_email TEXT,
  theme TEXT NOT NULL DEFAULT 'crimson',
  tagline TEXT,
  hero_image TEXT,
  website_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  city TEXT NOT NULL,
  outlet_type TEXT NOT NULL DEFAULT 'Fine Dine',
  plan TEXT NOT NULL DEFAULT 'Growth Suite' CHECK (plan IN ('Core POS', 'Growth Suite', 'Enterprise')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trial', 'suspended')),
  renewal_date TEXT NOT NULL DEFAULT '15 Nov 2027',
  annual_fee NUMERIC(10, 2) NOT NULL DEFAULT 18000,
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'due', 'overdue')),
  addons TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  onboarding_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. MENU CATEGORIES & ITEMS (Owner Portal → POS / Captain / QR / Storefront / Kiosk)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menu_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'UtensilsCrossed',
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.menu_items (
  id TEXT PRIMARY KEY DEFAULT ('item-' || replace(uuid_generate_v4()::text, '-', '')),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  category_id TEXT NOT NULL,
  sku TEXT,
  barcode TEXT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(10, 2) NOT NULL,
  channel_prices JSONB NOT NULL DEFAULT '{}'::jsonb,
  veg_type TEXT NOT NULL DEFAULT 'veg' CHECK (veg_type IN ('veg', 'non-veg', 'egg')),
  image TEXT NOT NULL DEFAULT '',
  station TEXT NOT NULL DEFAULT 'Main Kitchen' CHECK (station IN ('Main Kitchen', 'Tandoor', 'Bar & Beverages', 'Desserts')),
  variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  prep_time_mins INT NOT NULL DEFAULT 12,
  recipe_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. DINING TABLES & FLOOR PLAN (Owner → POS / Captain / QR Ordering)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dining_tables (
  id TEXT PRIMARY KEY DEFAULT ('t-' || replace(uuid_generate_v4()::text, '-', '')),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  table_number TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'Main Hall',
  seats INT NOT NULL DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'occupied', 'kot_sent', 'bill_requested')),
  active_order_id TEXT,
  waiter_name TEXT,
  waiter_call_pending BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. ORDERS & ORDER ITEMS (POS / Captain / KDS / Token TV / QR / Storefront / Kiosk)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY DEFAULT ('ord-' || replace(uuid_generate_v4()::text, '-', '')),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  outlet_slug TEXT,
  order_number TEXT NOT NULL,
  token_number INT NOT NULL,
  order_type TEXT NOT NULL CHECK (order_type IN ('dine-in', 'takeaway', 'delivery')),
  channel TEXT NOT NULL CHECK (channel IN ('POS', 'Captain', 'QR', 'Storefront', 'Kiosk', 'Swiggy', 'Zomato')),
  table_id TEXT,
  table_number TEXT,
  customer_name TEXT DEFAULT 'Walk-in Guest',
  customer_phone TEXT,
  customer_email TEXT,
  delivery_address TEXT,
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  discount_label TEXT,
  cgst NUMERIC(10, 2) NOT NULL DEFAULT 0,
  sgst NUMERIC(10, 2) NOT NULL DEFAULT 0,
  packaging_charge NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_mode TEXT NOT NULL DEFAULT 'Unpaid' CHECK (payment_mode IN ('Cash', 'UPI', 'Card', 'Split', 'Unpaid')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('paid', 'pending')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'preparing', 'ready', 'served', 'out_for_delivery', 'completed', 'cancelled')),
  kot_status TEXT NOT NULL DEFAULT 'pending' CHECK (kot_status IN ('pending', 'preparing', 'ready', 'bumped')),
  rider_otp TEXT,
  rider_checked_in BOOLEAN NOT NULL DEFAULT FALSE,
  offline_queued BOOLEAN NOT NULL DEFAULT FALSE,
  created_at_ms BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id TEXT PRIMARY KEY DEFAULT ('oi-' || replace(uuid_generate_v4()::text, '-', '')),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id TEXT,
  name TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  veg_type TEXT NOT NULL DEFAULT 'veg',
  station TEXT NOT NULL DEFAULT 'Main Kitchen',
  variant_name TEXT,
  addon_names TEXT[] DEFAULT ARRAY[]::TEXT[],
  notes TEXT,
  prepared BOOLEAN NOT NULL DEFAULT FALSE
);

-- ----------------------------------------------------------------------------
-- 5. INVENTORY, WASTAGE, STAFF, CUSTOMERS & COUPONS (Owner Back Office)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id TEXT PRIMARY KEY DEFAULT ('inv-' || replace(uuid_generate_v4()::text, '-', '')),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  current_stock NUMERIC(10, 2) NOT NULL DEFAULT 0,
  min_threshold NUMERIC(10, 2) NOT NULL DEFAULT 5,
  cost_per_unit NUMERIC(10, 2) NOT NULL DEFAULT 0,
  vendor_name TEXT,
  last_updated TEXT NOT NULL DEFAULT 'Just now',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wastage_logs (
  id TEXT PRIMARY KEY DEFAULT ('wst-' || replace(uuid_generate_v4()::text, '-', '')),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  item_name TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL,
  unit TEXT NOT NULL,
  reason TEXT NOT NULL,
  cost_impact NUMERIC(10, 2) NOT NULL DEFAULT 0,
  date_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.staff_members (
  id TEXT PRIMARY KEY DEFAULT ('st-' || replace(uuid_generate_v4()::text, '-', '')),
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Store Manager', 'Cashier', 'Captain', 'Head Chef')),
  outlet TEXT NOT NULL DEFAULT 'Koramangala',
  phone TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  permissions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customers (
  id TEXT PRIMARY KEY DEFAULT ('cus-' || replace(uuid_generate_v4()::text, '-', '')),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  outlet_slug TEXT DEFAULT 'spice-route',
  source TEXT DEFAULT 'POS' CHECK (source IN ('POS', 'QR', 'Storefront')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  visits INT NOT NULL DEFAULT 1,
  total_spent NUMERIC(12, 2) NOT NULL DEFAULT 0,
  loyalty_points INT NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'Silver' CHECK (tier IN ('Silver', 'Gold', 'Platinum')),
  last_visit TEXT NOT NULL DEFAULT 'Just now',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id TEXT PRIMARY KEY DEFAULT ('cp-' || replace(uuid_generate_v4()::text, '-', '')),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  code TEXT NOT NULL,
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  value NUMERIC(10, 2) NOT NULL,
  min_order NUMERIC(10, 2) NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  usage_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. DEMO LEADS, SUPPORT TICKETS, AUDIT LOGS & ALERTS (Company & Super Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.demo_leads (
  id TEXT PRIMARY KEY DEFAULT ('ld-' || replace(uuid_generate_v4()::text, '-', '')),
  name TEXT NOT NULL,
  restaurant_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  city TEXT DEFAULT '',
  outlet_count TEXT DEFAULT '1 Outlet',
  outlet_type TEXT DEFAULT 'Fine Dine',
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Demo Scheduled', 'Onboarding', 'Converted')),
  created_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id TEXT PRIMARY KEY,
  outlet_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY DEFAULT ('al-' || replace(uuid_generate_v4()::text, '-', '')),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  timestamp_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.owner_alerts (
  id TEXT PRIMARY KEY DEFAULT ('oa-' || replace(uuid_generate_v4()::text, '-', '')),
  alert_type TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT NOT NULL,
  time_label TEXT NOT NULL DEFAULT 'Just now',
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. STOREFRONT CUSTOMER ACCOUNTS & TABLE RESERVATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.storefront_accounts (
  id TEXT PRIMARY KEY DEFAULT ('sf-' || replace(uuid_generate_v4()::text, '-', '')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  password TEXT NOT NULL,
  address TEXT DEFAULT '',
  outlet_slug TEXT DEFAULT 'spice-route',
  created_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.table_reservations (
  id TEXT PRIMARY KEY DEFAULT ('RES-' || upper(substr(replace(uuid_generate_v4()::text, '-', ''), 1, 6))),
  outlet_id TEXT NOT NULL DEFAULT 'bo-1',
  outlet_slug TEXT NOT NULL DEFAULT 'spice-route',
  guest_name TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  guest_email TEXT,
  party_size INT NOT NULL DEFAULT 2,
  reservation_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  seating_preference TEXT NOT NULL DEFAULT 'Any',
  special_requests TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'seated', 'cancelled')),
  created_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. PERFORMANCE INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_brand_outlets_slug ON public.brand_outlets(slug);
CREATE INDEX IF NOT EXISTS idx_menu_items_outlet ON public.menu_items(outlet_id);
CREATE INDEX IF NOT EXISTS idx_tables_outlet ON public.dining_tables(outlet_id);
CREATE INDEX IF NOT EXISTS idx_orders_outlet_created ON public.orders(outlet_id, created_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_orders_kot_status ON public.orders(outlet_id, kot_status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_inventory_outlet ON public.inventory_items(outlet_id);
CREATE INDEX IF NOT EXISTS idx_customers_outlet ON public.customers(outlet_id);
CREATE INDEX IF NOT EXISTS idx_reservations_outlet ON public.table_reservations(outlet_id);

-- ----------------------------------------------------------------------------
-- 9. ROW-LEVEL SECURITY (RLS) POLICIES FOR ANON REST CLIENT
-- Note: For production multi-tenant auth, replace USING (true) with JWT tenant claims.
-- ----------------------------------------------------------------------------
ALTER TABLE public.brand_outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dining_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wastage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.owner_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storefront_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_reservations ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'brand_outlets', 'menu_categories', 'menu_items', 'dining_tables',
    'orders', 'order_items', 'inventory_items', 'wastage_logs',
    'staff_members', 'customers', 'coupons', 'demo_leads',
    'support_tickets', 'audit_logs', 'owner_alerts',
    'storefront_accounts', 'table_reservations'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Allow all access" ON public.%I', tbl);
    EXECUTE format('CREATE POLICY "Allow all access" ON public.%I FOR ALL USING (true) WITH CHECK (true)', tbl);
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 10. SUPABASE REALTIME PUBLICATION (Idempotent)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  rt_tbl TEXT;
BEGIN
  FOREACH rt_tbl IN ARRAY ARRAY['orders', 'order_items', 'dining_tables', 'owner_alerts', 'table_reservations']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = rt_tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', rt_tbl);
    END IF;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 11. INITIAL SEED DATA (Idempotent — Safe to run multiple times)
-- ----------------------------------------------------------------------------

-- Brand Outlets
INSERT INTO public.brand_outlets (id, brand_name, outlet_name, slug, workspace_key, custom_domain, theme, tagline, hero_image, city, outlet_type, plan, status, renewal_date, annual_fee, payment_status, addons, onboarding_steps)
VALUES
  ('bo-1', 'Spice Route Hospitality', 'Koramangala Flagship', 'spice-route', 'spiceroute-hq', 'order.spiceroutekitchen.in', 'crimson', 'Heirloom North Indian Tandoor & Slow-Cooked Curries', 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=80', 'Bengaluru', 'Fine Dine', 'Enterprise', 'active', '15 Nov 2027', 28000, 'paid', ARRAY['KDS', 'Token Display', 'Captain App', 'QR Ordering', 'Online Storefront', 'Self-Order Kiosk', 'Swiggy/Zomato Sync', 'Inventory Pro'], '[{"label":"Menu & Variants Uploaded","done":true},{"label":"GST & Invoice Profile Verified","done":true},{"label":"ESC/POS Thermal Printers Tested","done":true},{"label":"Staff & Captain Training Done","done":true}]'::jsonb),
  ('bo-2', 'Chai & Toast Co.', 'Bandra West Cafe', 'chai-and-toast', 'chaiandtoast-hq', '', 'amber', 'Small-Batch Chai, Artisan Sourdough & Specialty Coffee', 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80', 'Mumbai', 'Cafe & Bakery', 'Growth Suite', 'active', '22 Dec 2026', 18000, 'due', ARRAY['KDS', 'Token Display', 'Captain App', 'QR Ordering', 'Online Storefront', 'Swiggy/Zomato Sync', 'Inventory Pro'], '[{"label":"Menu & Variants Uploaded","done":true},{"label":"GST & Invoice Profile Verified","done":true},{"label":"ESC/POS Thermal Printers Tested","done":true},{"label":"Staff & Captain Training Done","done":false}]'::jsonb),
  ('bo-3', 'Madras Filter House', 'Adyar Express QSR', 'madras-filter-house', 'madrasfilter-hq', '', 'emerald', 'Authentic Ghee Podi Dosas & Kumbakonam Degree Coffee', 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80', 'Chennai', 'QSR & Fast Food', 'Core POS', 'trial', '28 Dec 2026', 10000, 'paid', ARRAY[]::TEXT[], '[{"label":"Menu & Variants Uploaded","done":true},{"label":"GST & Invoice Profile Verified","done":true},{"label":"ESC/POS Thermal Printers Tested","done":false},{"label":"Staff & Captain Training Done","done":false}]'::jsonb),
  ('bo-4', 'Biryani Syndicate', 'Jubilee Hills Cloud Kitchen', 'biryani-syndicate', 'biryanisyndicate-hq', 'biryanisyndicate.in', 'indigo', 'Royal Hyderabadi Dum Biryanis & Kebabs Delivered Hot', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80', 'Hyderabad', 'Cloud Kitchen', 'Growth Suite', 'suspended', '01 Dec 2026', 18000, 'overdue', ARRAY['KDS', 'Swiggy/Zomato Sync', 'Online Storefront'], '[{"label":"Menu & Variants Uploaded","done":true},{"label":"GST & Invoice Profile Verified","done":true},{"label":"ESC/POS Thermal Printers Tested","done":true},{"label":"Staff & Captain Training Done","done":true}]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Menu Categories
INSERT INTO public.menu_categories (id, name, icon, sort_order)
VALUES
  ('cat-starters', 'Starters & Tandoor', 'Flame', 1),
  ('cat-mains', 'Signature Curries', 'UtensilsCrossed', 2),
  ('cat-biryani', 'Biryani & Rice', 'Soup', 3),
  ('cat-breads', 'Artisan Breads', 'Croissant', 4),
  ('cat-burgers', 'QSR Bowls & Wraps', 'Sandwich', 5),
  ('cat-beverages', 'Craft Beverages', 'Coffee', 6),
  ('cat-desserts', 'Desserts', 'IceCream', 7)
ON CONFLICT (id) DO NOTHING;

-- Menu Items (All 4 Tenants)
INSERT INTO public.menu_items (id, outlet_id, category_id, name, description, price, channel_prices, veg_type, image, station, variants, addons, available, bestseller, prep_time_mins, recipe_summary)
VALUES
  ('item-1', 'bo-1', 'cat-starters', 'Smoked Paneer Tikka', 'Char-grilled cottage cheese marinated in Kashmiri chilli, hung curd, and roasted ajwain.', 320, '{"dineIn":320,"takeaway":320,"swiggy":360,"zomato":360}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80', 'Tandoor', '[{"id":"v-reg","name":"Regular (6 pcs)","priceDelta":0},{"id":"v-lrg","name":"Platter (10 pcs)","priceDelta":160}]'::jsonb, '[{"id":"a-mint","name":"Extra Mint Chutney","price":30},{"id":"a-cheese","name":"Melted Cheese Dip","price":60}]'::jsonb, true, true, 14, '220g Malai Paneer, 40g Hung Curd, 15g Tandoori Masala'),
  ('item-2', 'bo-1', 'cat-starters', 'Murgh Malai Kebab', 'Tender boneless chicken morsels glazed with cream, cardamom, and green chilli.', 380, '{"dineIn":380,"takeaway":380,"swiggy":425,"zomato":425}'::jsonb, 'non-veg', 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80', 'Tandoor', '[{"id":"v-reg","name":"6 Pieces","priceDelta":0},{"id":"v-lrg","name":"10 Pieces","priceDelta":190}]'::jsonb, '[{"id":"a-rumali","name":"Side Rumali Roti","price":55}]'::jsonb, true, true, 16, '240g Chicken Tikka Cut, 45ml Fresh Cream, 10g Butter'),
  ('item-3', 'bo-1', 'cat-starters', 'Crispy Lotus Stem Honey Chilli', 'Wok-tossed crunchy lotus stem finished with toasted sesame and scallions.', 295, '{"dineIn":295,"takeaway":295,"swiggy":335,"zomato":335}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-std","name":"Standard","priceDelta":0}]'::jsonb, '[{"id":"a-sesame","name":"Extra Chilli Oil","price":35}]'::jsonb, true, false, 10, '180g Lotus Stem, 20ml Honey, 15ml Chilli Garlic Sauce'),
  ('item-4', 'bo-1', 'cat-mains', 'Old Delhi Butter Chicken', 'Tandoor-roasted chicken simmered in a velvety heirloom tomato and fenugreek makhani gravy.', 440, '{"dineIn":440,"takeaway":440,"swiggy":495,"zomato":495}'::jsonb, 'non-veg', 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-half","name":"Regular Bowl","priceDelta":0},{"id":"v-full","name":"Family Handi","priceDelta":240}]'::jsonb, '[{"id":"a-butter","name":"Extra White Butter","price":45},{"id":"a-naan","name":"Pair with Garlic Naan","price":85}]'::jsonb, true, true, 15, '250g Tandoori Chicken, 180ml Makhani Base, 30g Butter'),
  ('item-5', 'bo-1', 'cat-mains', 'Dal Bukhara 24-Hour', 'Slow-simmered black urad lentils finished overnight over charcoal with cream and butter.', 340, '{"dineIn":340,"takeaway":340,"swiggy":385,"zomato":385}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-reg","name":"Regular","priceDelta":0},{"id":"v-lrg","name":"Large Handi","priceDelta":150}]'::jsonb, '[{"id":"a-cream","name":"Extra Cream Swirl","price":35}]'::jsonb, true, true, 8, '200g Cooked Black Urad, 35g Butter, 30ml Cream'),
  ('item-6', 'bo-1', 'cat-biryani', 'Hyderabadi Dum Chicken Biryani', 'Aged basmati layered with saffron, caramelized onions, and spiced chicken cooked under dum.', 390, '{"dineIn":390,"takeaway":390,"swiggy":440,"zomato":440}'::jsonb, 'non-veg', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-reg","name":"Single Handi","priceDelta":0},{"id":"v-jumbo","name":"Jumbo (Serves 2-3)","priceDelta":280}]'::jsonb, '[{"id":"a-egg","name":"Add Boiled Egg","price":35},{"id":"a-salan","name":"Extra Mirchi Ka Salan","price":40}]'::jsonb, true, true, 12, '180g Basmati Rice, 220g Marinated Chicken, 1g Saffron'),
  ('item-7', 'bo-1', 'cat-biryani', 'Subz Zafrani Dum Biryani', 'Seasonal vegetables and paneer slow-cooked with rose water, mint, and long-grain basmati.', 320, '{"dineIn":320,"takeaway":320,"swiggy":360,"zomato":360}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-reg","name":"Single Handi","priceDelta":0}]'::jsonb, '[{"id":"a-raita","name":"Burani Raita","price":45}]'::jsonb, true, false, 11, '180g Basmati Rice, 150g Mixed Veg, 50g Paneer'),
  ('item-8', 'bo-1', 'cat-breads', 'Burnt Garlic Butter Naan', 'Crisp clay-oven leavened flatbread brushed with roasted garlic and cultured butter.', 85, '{"dineIn":85,"takeaway":85,"swiggy":99,"zomato":99}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80', 'Tandoor', '[{"id":"v-1","name":"1 Piece","priceDelta":0}]'::jsonb, '[{"id":"a-cheese","name":"Stuffed Cheese","price":50}]'::jsonb, true, false, 6, '90g Refined Flour Dough, 12g Butter, 8g Garlic'),
  ('item-9', 'bo-1', 'cat-burgers', 'Peri-Peri Paneer Kathi Roll', 'Flaky Malabar paratha wrapped around smoky peri-peri paneer, pickled onions, and mint mayo.', 220, '{"dineIn":220,"takeaway":220,"swiggy":255,"zomato":255}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-reg","name":"Regular Roll","priceDelta":0},{"id":"v-combo","name":"Meal Combo (+ Fries & Drink)","priceDelta":120}]'::jsonb, '[{"id":"a-cheese","name":"Extra Cheese Slice","price":40}]'::jsonb, true, true, 8, '1 Paratha, 120g Paneer, 25g Peri-Peri Mayo'),
  ('item-10', 'bo-1', 'cat-burgers', 'Double Smash Chicken Burger', 'Crispy smashed chicken patties, aged cheddar, house gherkins, and chipotle glaze in brioche.', 275, '{"dineIn":275,"takeaway":275,"swiggy":315,"zomato":315}'::jsonb, 'non-veg', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-single","name":"Burger Only","priceDelta":0},{"id":"v-combo","name":"Combo (+ Fries & Iced Tea)","priceDelta":135}]'::jsonb, '[{"id":"a-jalapeno","name":"Jalapenos & Extra Cheese","price":50}]'::jsonb, true, false, 9, '1 Brioche Bun, 160g Chicken Patty, 2 Cheese Slices'),
  ('item-11', 'bo-1', 'cat-beverages', 'Artisanal Cold Brew Tonic', '18-hour Chikmagalur single-origin cold brew poured over botanical tonic and orange peel.', 185, '{"dineIn":185,"takeaway":185,"swiggy":210,"zomato":210}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80', 'Bar & Beverages', '[{"id":"v-reg","name":"Regular (300ml)","priceDelta":0},{"id":"v-lrg","name":"Large (450ml)","priceDelta":55}]'::jsonb, '[{"id":"a-espresso","name":"Extra Espresso Shot","price":50}]'::jsonb, true, false, 4, '120ml Cold Brew Concentrate, 150ml Tonic Water'),
  ('item-12', 'bo-1', 'cat-beverages', 'Kesar Mango Lassi', 'Ratnagiri Alphonso mango churned with thick house-set yogurt and crushed pistachios.', 165, '{"dineIn":165,"takeaway":165,"swiggy":190,"zomato":190}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=600&q=80', 'Bar & Beverages', '[{"id":"v-reg","name":"Tall Glass","priceDelta":0}]'::jsonb, '[]'::jsonb, true, false, 4, '120g Curd, 80g Alphonso Pulp, 5g Pistachio'),
  ('item-13', 'bo-1', 'cat-desserts', 'Warm Gulab Jamun Cheesecake', 'Baked cardamom New York cheesecake crowned with warm saffron syrup gulab jamun.', 245, '{"dineIn":245,"takeaway":245,"swiggy":275,"zomato":275}'::jsonb, 'egg', 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=600&q=80', 'Desserts', '[{"id":"v-slice","name":"1 Slice","priceDelta":0}]'::jsonb, '[{"id":"a-icecream","name":"Vanilla Bean Scoop","price":65}]'::jsonb, true, true, 5, '140g Cheesecake Slice, 1 Gulab Jamun, 10ml Syrup'),
  ('ct-1', 'bo-2', 'cat-starters', 'Avocado & Burrata Sourdough Toast', 'Artisan country sourdough topped with smashed Hass avocado, creamy burrata, and chilli oil.', 345, '{"dineIn":345,"takeaway":345,"swiggy":385,"zomato":385}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-std","name":"2 Slices","priceDelta":0}]'::jsonb, '[{"id":"a-egg","name":"Add Poached Egg","price":55}]'::jsonb, true, true, 8, NULL),
  ('ct-2', 'bo-2', 'cat-beverages', 'Bandra Masala Cutting Chai', 'Slow-brewed Assam CTC with crushed ginger, green cardamom, and fresh lemongrass.', 110, '{"dineIn":110,"takeaway":110,"swiggy":130,"zomato":130}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=600&q=80', 'Bar & Beverages', '[{"id":"v-cup","name":"Single Cup","priceDelta":0},{"id":"v-flask","name":"Flask (Serves 4)","priceDelta":240}]'::jsonb, '[{"id":"a-bun","name":"Pair with Bun Maska","price":75}]'::jsonb, true, true, 5, NULL),
  ('ct-3', 'bo-2', 'cat-breads', 'Truffle Mushroom Butter Croissant', 'Flaky French-butter croissant stuffed with roasted cremini mushrooms and truffle cream.', 290, '{"dineIn":290,"takeaway":290,"swiggy":325,"zomato":325}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-1","name":"Single","priceDelta":0}]'::jsonb, '[{"id":"a-cheese","name":"Aged Cheddar Melt","price":50}]'::jsonb, true, false, 7, NULL),
  ('ct-4', 'bo-2', 'cat-beverages', 'Vietnamese Iced Latte', 'Double-shot dark roast espresso layered over chilled condensed milk and ice.', 215, '{"dineIn":215,"takeaway":215,"swiggy":245,"zomato":245}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80', 'Bar & Beverages', '[{"id":"v-reg","name":"Tall Glass","priceDelta":0}]'::jsonb, '[{"id":"a-oat","name":"Switch to Oat Milk","price":60}]'::jsonb, true, true, 4, NULL),
  ('mf-1', 'bo-3', 'cat-mains', 'Ghee Podi Masala Dosa', 'Crisp fermented crepe roasted in pure cow ghee, dusted with gun-powder podi and potato masala.', 165, '{"dineIn":165,"takeaway":165,"swiggy":195,"zomato":195}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-std","name":"Single Dosa","priceDelta":0}]'::jsonb, '[{"id":"a-ghee","name":"Extra Cow Ghee","price":35}]'::jsonb, true, true, 8, NULL),
  ('mf-2', 'bo-3', 'cat-beverages', 'Kumbakonam Degree Filter Coffee', 'Fresh brass-filter decoction frothed with farm-fresh boiled milk in traditional davara tumbler.', 85, '{"dineIn":85,"takeaway":85,"swiggy":105,"zomato":105}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80', 'Bar & Beverages', '[{"id":"v-cup","name":"Single Tumbler","priceDelta":0},{"id":"v-flask","name":"Mini Flask (3 Cups)","priceDelta":150}]'::jsonb, '[]'::jsonb, true, true, 4, NULL),
  ('mf-3', 'bo-3', 'cat-starters', 'Crispy Medu Vada & Sambar Trio', 'Golden urad dal lentil doughnuts served with piping hot tiffin sambar and 3 chutneys.', 120, '{"dineIn":120,"takeaway":120,"swiggy":145,"zomato":145}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-3","name":"3 Pieces","priceDelta":0}]'::jsonb, '[]'::jsonb, true, false, 6, NULL),
  ('bs-1', 'bo-4', 'cat-biryani', 'Nizam Royal Mutton Dum Biryani', 'Slow-cooked tender goat cuts layered with saffron basmati, fried birista, and royal Hyderabadi spices.', 480, '{"dineIn":480,"takeaway":480,"swiggy":535,"zomato":535}'::jsonb, 'non-veg', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-single","name":"Single Handi","priceDelta":0},{"id":"v-bucket","name":"Family Bucket (Serves 4)","priceDelta":690}]'::jsonb, '[{"id":"a-salan","name":"Extra Mirchi Ka Salan","price":45}]'::jsonb, true, true, 14, NULL),
  ('bs-2', 'bo-4', 'cat-starters', 'Hyderabadi Chicken 65 Starter', 'Crisp curry-leaf tossed spicy chicken bites tempered with green chillies and garlic.', 330, '{"dineIn":330,"takeaway":330,"swiggy":375,"zomato":375}'::jsonb, 'non-veg', 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=600&q=80', 'Main Kitchen', '[{"id":"v-reg","name":"Regular Bowl","priceDelta":0}]'::jsonb, '[]'::jsonb, true, true, 10, NULL),
  ('bs-3', 'bo-4', 'cat-desserts', 'Shahi Double Ka Meetha', 'Saffron milk-soaked fried brioche topped with thickened rabri and roasted pistachios.', 195, '{"dineIn":195,"takeaway":195,"swiggy":225,"zomato":225}'::jsonb, 'veg', 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=600&q=80', 'Desserts', '[{"id":"v-1","name":"1 Bowl","priceDelta":0}]'::jsonb, '[]'::jsonb, true, false, 5, NULL)
ON CONFLICT (id) DO NOTHING;

-- Dining Tables
INSERT INTO public.dining_tables (id, outlet_id, table_number, section, seats, status, active_order_id, waiter_name, waiter_call_pending)
VALUES
  ('t-1', 'bo-1', 'T-01', 'Main Hall', 4, 'occupied', 'ord-101', 'Rohan K.', false),
  ('t-2', 'bo-1', 'T-02', 'Main Hall', 2, 'free', NULL, NULL, false),
  ('t-3', 'bo-1', 'T-03', 'Main Hall', 4, 'kot_sent', 'ord-102', 'Meera S.', false),
  ('t-4', 'bo-1', 'T-04', 'Main Hall', 6, 'free', NULL, NULL, false),
  ('t-5', 'bo-1', 'T-05', 'AC Lounge', 4, 'bill_requested', 'ord-103', 'Rohan K.', false),
  ('t-6', 'bo-1', 'T-06', 'AC Lounge', 2, 'free', NULL, NULL, false),
  ('t-7', 'bo-1', 'T-07', 'AC Lounge', 6, 'free', NULL, NULL, false),
  ('t-8', 'bo-1', 'T-08', 'Rooftop Patio', 4, 'free', NULL, NULL, false),
  ('t-9', 'bo-1', 'T-09', 'Rooftop Patio', 4, 'free', NULL, NULL, false),
  ('t-10', 'bo-1', 'T-10', 'Rooftop Patio', 8, 'free', NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

-- Initial Orders
INSERT INTO public.orders (id, outlet_id, outlet_slug, order_number, token_number, order_type, channel, table_id, table_number, customer_name, customer_phone, delivery_address, subtotal, discount_amount, discount_label, cgst, sgst, packaging_charge, total, payment_mode, payment_status, status, kot_status, rider_otp, rider_checked_in)
VALUES
  ('ord-101', 'bo-1', 'spice-route', 'DP-2026-101', 101, 'dine-in', 'Captain', 't-1', 'T-01', 'Ananya Sharma', '9845011223', NULL, 1015, 0, NULL, 25.38, 25.38, 0, 1066, 'Unpaid', 'pending', 'preparing', 'preparing', NULL, false),
  ('ord-102', 'bo-1', 'spice-route', 'DP-2026-102', 102, 'dine-in', 'QR', 't-3', 'T-03', 'Karthik Nair', '9900188776', NULL, 1150, 0, NULL, 28.75, 28.75, 0, 1208, 'Unpaid', 'pending', 'new', 'pending', NULL, false),
  ('ord-103', 'bo-1', 'spice-route', 'DP-2026-103', 103, 'dine-in', 'POS', 't-5', 'T-05', 'Vikram Deshmukh', '9741233445', NULL, 830, 83, 'WELCOME10 (10%)', 18.68, 18.68, 0, 784, 'Unpaid', 'pending', 'ready', 'ready', NULL, false),
  ('ord-104', 'bo-1', 'spice-route', 'SWG-88412', 104, 'delivery', 'Swiggy', NULL, NULL, 'Priya Menon', '9886055432', '4th Block, Koramangala, Bengaluru', 700, 0, NULL, 17.5, 17.5, 30, 765, 'UPI', 'paid', 'ready', 'ready', '4829', false),
  ('ord-105', 'bo-1', 'spice-route', 'ZMT-55219', 105, 'delivery', 'Zomato', NULL, NULL, 'Arjun Rao', '9611244556', '12th Main, Indiranagar, Bengaluru', 630, 0, NULL, 15.75, 15.75, 25, 687, 'Card', 'paid', 'preparing', 'preparing', '7315', false),
  ('ord-106', 'bo-1', 'spice-route', 'KSK-106', 106, 'takeaway', 'Kiosk', NULL, NULL, 'Walk-in Guest', NULL, NULL, 480, 0, NULL, 12, 12, 15, 519, 'UPI', 'paid', 'ready', 'ready', NULL, false)
ON CONFLICT (id) DO NOTHING;

-- Initial Order Items
INSERT INTO public.order_items (id, order_id, menu_item_id, name, price, quantity, veg_type, station, notes, prepared)
VALUES
  ('oi-1', 'ord-101', 'item-1', 'Smoked Paneer Tikka', 320, 1, 'veg', 'Tandoor', 'Less spicy', false),
  ('oi-2', 'ord-101', 'item-4', 'Old Delhi Butter Chicken', 440, 1, 'non-veg', 'Main Kitchen', NULL, false),
  ('oi-3', 'ord-101', 'item-8', 'Burnt Garlic Butter Naan', 85, 3, 'veg', 'Tandoor', NULL, false),
  ('oi-4', 'ord-102', 'item-6', 'Hyderabadi Dum Chicken Biryani', 390, 2, 'non-veg', 'Main Kitchen', NULL, false),
  ('oi-5', 'ord-102', 'item-11', 'Artisanal Cold Brew Tonic', 185, 2, 'veg', 'Bar & Beverages', NULL, false),
  ('oi-6', 'ord-103', 'item-5', 'Dal Bukhara 24-Hour', 340, 1, 'veg', 'Main Kitchen', NULL, true),
  ('oi-7', 'ord-103', 'item-13', 'Warm Gulab Jamun Cheesecake', 245, 2, 'egg', 'Desserts', NULL, true),
  ('oi-8', 'ord-104', 'item-9', 'Peri-Peri Paneer Kathi Roll', 255, 2, 'veg', 'Main Kitchen', NULL, true),
  ('oi-9', 'ord-104', 'item-12', 'Kesar Mango Lassi', 190, 1, 'veg', 'Bar & Beverages', NULL, true),
  ('oi-10', 'ord-105', 'item-10', 'Double Smash Chicken Burger', 315, 2, 'non-veg', 'Main Kitchen', NULL, false),
  ('oi-11', 'ord-106', 'item-3', 'Crispy Lotus Stem Honey Chilli', 295, 1, 'veg', 'Main Kitchen', NULL, true),
  ('oi-12', 'ord-106', 'item-11', 'Artisanal Cold Brew Tonic', 185, 1, 'veg', 'Bar & Beverages', NULL, true)
ON CONFLICT (id) DO NOTHING;

-- Inventory Items
INSERT INTO public.inventory_items (id, outlet_id, name, category, unit, current_stock, min_threshold, cost_per_unit, vendor_name, last_updated)
VALUES
  ('inv-1', 'bo-1', 'Malai Paneer (Fresh)', 'Dairy', 'kg', 3.5, 5, 380, 'Nandini Dairy Farms', 'Today, 09:30 AM'),
  ('inv-2', 'bo-1', 'Chicken Boneless Tikka Cut', 'Poultry', 'kg', 14.0, 8, 310, 'Suguna Fresh Meats', 'Today, 08:15 AM'),
  ('inv-3', 'bo-1', 'Aged Basmati Rice (1121)', 'Grains', 'kg', 42.0, 15, 135, 'Metro Cash & Carry', 'Yesterday'),
  ('inv-4', 'bo-1', 'Amul Cultured Butter', 'Dairy', 'kg', 2.0, 4, 560, 'Amul Distributors BLR', 'Today, 10:00 AM'),
  ('inv-5', 'bo-1', 'Kashmiri Red Chilli Powder', 'Spices', 'kg', 4.8, 2, 640, 'Everest Wholesale', '2 days ago'),
  ('inv-6', 'bo-1', 'Chikmagalur Roast Coffee Beans', 'Beverages', 'kg', 1.4, 3, 920, 'Third Wave Roasters', 'Today, 11:20 AM')
ON CONFLICT (id) DO NOTHING;

-- Wastage Logs
INSERT INTO public.wastage_logs (id, outlet_id, item_name, quantity, unit, reason, cost_impact, date_label)
VALUES
  ('wst-1', 'bo-1', 'Malai Paneer (Fresh)', 0.6, 'kg', 'Expired batch', 228, 'Today, 11:00 AM'),
  ('wst-2', 'bo-1', 'Brioche Burger Buns', 4, 'pcs', 'Damaged during transit', 140, 'Yesterday, 06:45 PM')
ON CONFLICT (id) DO NOTHING;

-- Staff Members
INSERT INTO public.staff_members (id, name, role, outlet, phone, active, permissions)
VALUES
  ('st-1', 'Siddharth Verma', 'Owner', 'All Outlets', '+91 98450 22110', true, ARRAY['Full Access', 'Reports', 'Menu', 'Billing', 'Inventory']),
  ('st-2', 'Kavita Krishnan', 'Store Manager', 'Koramangala', '+91 98451 33221', true, ARRAY['Menu', 'Reports', 'Discounts', 'Day Close', 'Inventory']),
  ('st-3', 'Deepak Yadav', 'Cashier', 'Koramangala', '+91 97402 44332', true, ARRAY['POS Billing', 'KOT', 'Reprint Bill']),
  ('st-4', 'Rohan Kulkarni', 'Captain', 'Koramangala', '+91 99012 55443', true, ARRAY['Captain App', 'Table Orders', 'Bill Request']),
  ('st-5', 'Chef Harpreet Singh', 'Head Chef', 'Koramangala', '+91 96321 66554', true, ARRAY['KDS', 'Mark Ready', 'Inventory Wastage'])
ON CONFLICT (id) DO NOTHING;

-- Customers
INSERT INTO public.customers (id, outlet_id, outlet_slug, source, name, phone, email, visits, total_spent, loyalty_points, tier, last_visit)
VALUES
  ('cus-1', 'bo-1', 'spice-route', 'POS', 'Ananya Sharma', '+91 98450 11223', 'ananya.s@gmail.com', 18, 24850, 1240, 'Platinum', 'Today'),
  ('cus-2', 'bo-1', 'spice-route', 'POS', 'Karthik Nair', '+91 99001 88776', 'karthik.nair@outlook.com', 11, 14200, 710, 'Gold', 'Today'),
  ('cus-3', 'bo-1', 'spice-route', 'POS', 'Priya Menon', '+91 98860 55432', 'priyamenon@gmail.com', 7, 8450, 420, 'Silver', '2 days ago'),
  ('cus-4', 'bo-1', 'spice-route', 'POS', 'Vikram Deshmukh', '+91 97412 33445', 'vikram.d@company.in', 14, 19600, 980, 'Gold', 'Today')
ON CONFLICT (id) DO NOTHING;

-- Coupons
INSERT INTO public.coupons (id, outlet_id, code, description, discount_type, value, min_order, active, usage_count)
VALUES
  ('cp-1', 'bo-1', 'WELCOME10', '10% off on orders above ₹500', 'percent', 10, 500, true, 148),
  ('cp-2', 'bo-1', 'FLAT150', 'Flat ₹150 off on orders above ₹1000', 'flat', 150, 1000, true, 84),
  ('cp-3', 'bo-1', 'DIRECT20', '20% off on direct Online Storefront orders', 'percent', 20, 600, true, 62)
ON CONFLICT (id) DO NOTHING;

-- Demo Leads
INSERT INTO public.demo_leads (id, name, restaurant_name, phone, email, city, outlet_count, outlet_type, status, created_label)
VALUES
  ('ld-1', 'Rajeshwar Rao', 'Deccan Darbar', '+91 98480 77665', 'rajesh@deccandarbar.in', 'Hyderabad', '4-10 Outlets', 'Fine Dine', 'Demo Scheduled', 'Today, 02:15 PM'),
  ('ld-2', 'Neha Malhotra', 'Crust & Crumb Artisanal', '+91 98111 44552', 'neha@crustandcrumb.co', 'Delhi NCR', '2-3 Outlets', 'Cafe & Bakery', 'New', 'Today, 11:40 AM'),
  ('ld-3', 'Senthil Kumar', 'Kovai Tiffin Express', '+91 94430 99881', 'senthil@kovaitiffin.in', 'Chennai', '1 Outlet', 'QSR & Fast Food', 'Onboarding', 'Yesterday')
ON CONFLICT (id) DO NOTHING;

-- Support Tickets
INSERT INTO public.support_tickets (id, outlet_name, subject, category, priority, status, created_label, messages)
VALUES
  ('TKT-4091', 'Spice Route — Koramangala', 'Tandoor station thermal printer paper-cut delay', 'Printer & Hardware', 'High', 'In Progress', 'Today, 12:30 PM', '[{"sender":"Kavita Krishnan (Outlet)","text":"Epson TM-T82 printer at Tandoor station takes 4 seconds before cutting KOT slip.","time":"12:30 PM"},{"sender":"DinePulse Support","text":"We''ve pushed an ESC/POS buffer flush config to your outlet. Please test a sample KOT.","time":"12:48 PM"}]'::jsonb),
  ('TKT-4088', 'Chai & Toast Co. — Bandra', 'Enable Zomato menu auto-sync for seasonal items', 'Swiggy/Zomato Sync', 'Medium', 'Open', 'Yesterday, 05:10 PM', '[{"sender":"Bandra Store Admin","text":"Need our winter hot chocolate items pushed to Zomato with +12% channel markup.","time":"Yesterday, 05:10 PM"}]'::jsonb),
  ('TKT-4075', 'Madras Filter House — Adyar', 'Add 5% GST invoice footer with FSSAI number', 'Billing & POS', 'Low', 'Resolved', '08 Dec 2026', '[{"sender":"Senthil (Outlet)","text":"Please update FSSAI license number on 80mm thermal bill footer.","time":"08 Dec, 10:15 AM"},{"sender":"DinePulse Support","text":"Updated FSSAI & GSTIN footer across all POS terminals.","time":"08 Dec, 11:02 AM"}]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Audit Logs
INSERT INTO public.audit_logs (id, actor, action, target, timestamp_label)
VALUES
  ('al-1', 'Super Admin (Dev)', 'Activated Add-on: Self-Order Kiosk', 'Chai & Toast Co. — Bandra', 'Today, 03:45 PM'),
  ('al-2', 'Billing Engine', 'Auto-Suspended Outlet (Invoice Overdue)', 'Biryani Syndicate — Jubilee Hills', 'Today, 09:00 AM'),
  ('al-3', 'Sales Team', 'Scheduled Product Demo', 'Deccan Darbar (Hyderabad)', 'Yesterday, 04:20 PM')
ON CONFLICT (id) DO NOTHING;

-- Owner Alerts
INSERT INTO public.owner_alerts (id, alert_type, title, detail, time_label, severity)
VALUES
  ('oa-1', 'low_stock', 'Low Stock: Malai Paneer', '3.5 kg left (Min threshold: 5 kg) at Koramangala', '12 mins ago', 'critical'),
  ('oa-2', 'low_stock', 'Low Stock: Cold Brew Beans', '1.4 kg remaining (Min threshold: 3 kg)', '38 mins ago', 'warning'),
  ('oa-3', 'high_discount', 'High Discount Applied (15%)', 'Bill #DP-2026-094 discounted ₹420 by Store Manager', '1 hr ago', 'warning'),
  ('oa-4', 'cancelled_bill', 'Cancelled KOT #089', '1x Crispy Lotus Stem voided (Customer changed order)', '2 hrs ago', 'info')
ON CONFLICT (id) DO NOTHING;

-- Storefront Customer Accounts
INSERT INTO public.storefront_accounts (id, name, phone, email, password, address, outlet_slug, created_label)
VALUES
  ('sf-1', 'Ananya Sharma', '+91 98450 11223', 'ananya.s@gmail.com', 'demo123', '42, 80 Feet Road, Koramangala 4th Block, Bengaluru', 'spice-route', 'Seed Account'),
  ('sf-2', 'Karthik Nair', '+91 99001 88776', 'karthik.nair@outlook.com', 'demo123', '18, 12th Main Road, Indiranagar, Bengaluru', 'spice-route', 'Seed Account')
ON CONFLICT (id) DO NOTHING;

-- Table Reservations
INSERT INTO public.table_reservations (id, outlet_id, outlet_slug, guest_name, guest_phone, guest_email, party_size, reservation_date, time_slot, seating_preference, special_requests, status, created_label)
VALUES
  ('res-1', 'bo-1', 'spice-route', 'Meera Krishnan', '+91 98450 66778', 'meera.k@gmail.com', 4, 'Today', '8:00 PM', 'Rooftop Patio', 'Anniversary dinner — window table if available', 'confirmed', '25 mins ago'),
  ('res-2', 'bo-1', 'spice-route', 'Siddharth Menon', '+91 99002 44551', NULL, 6, 'Today', '8:30 PM', 'AC Lounge', 'High chair needed for toddler', 'pending', '8 mins ago')
ON CONFLICT (id) DO NOTHING;
