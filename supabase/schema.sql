-- Production schema and upgrade from the previous DinePulse schema. No sample customers.
BEGIN;
-- ----------------------------------------------------------------------------
-- 1. BRAND OUTLETS (Super Admin + Multi-Tenancy Root)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.brand_outlets (
  id TEXT PRIMARY KEY DEFAULT ('bo-' || replace(gen_random_uuid()::text, '-', '')),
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
  id TEXT PRIMARY KEY DEFAULT ('item-' || replace(gen_random_uuid()::text, '-', '')),
  outlet_id TEXT NOT NULL,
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
  id TEXT PRIMARY KEY DEFAULT ('t-' || replace(gen_random_uuid()::text, '-', '')),
  outlet_id TEXT NOT NULL,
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
  id TEXT PRIMARY KEY DEFAULT ('ord-' || replace(gen_random_uuid()::text, '-', '')),
  outlet_id TEXT NOT NULL,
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
  id TEXT PRIMARY KEY DEFAULT ('oi-' || replace(gen_random_uuid()::text, '-', '')),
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
  id TEXT PRIMARY KEY DEFAULT ('inv-' || replace(gen_random_uuid()::text, '-', '')),
  outlet_id TEXT NOT NULL,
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
  id TEXT PRIMARY KEY DEFAULT ('wst-' || replace(gen_random_uuid()::text, '-', '')),
  outlet_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL,
  unit TEXT NOT NULL,
  reason TEXT NOT NULL,
  cost_impact NUMERIC(10, 2) NOT NULL DEFAULT 0,
  date_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.staff_members (
  id TEXT PRIMARY KEY DEFAULT ('st-' || replace(gen_random_uuid()::text, '-', '')),
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Store Manager', 'Cashier', 'Captain', 'Head Chef')),
  outlet TEXT NOT NULL DEFAULT 'Koramangala',
  phone TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  permissions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customers (
  id TEXT PRIMARY KEY DEFAULT ('cus-' || replace(gen_random_uuid()::text, '-', '')),
  outlet_id TEXT NOT NULL,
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
  id TEXT PRIMARY KEY DEFAULT ('cp-' || replace(gen_random_uuid()::text, '-', '')),
  outlet_id TEXT NOT NULL,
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
  id TEXT PRIMARY KEY DEFAULT ('ld-' || replace(gen_random_uuid()::text, '-', '')),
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
  id TEXT PRIMARY KEY DEFAULT ('al-' || replace(gen_random_uuid()::text, '-', '')),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  timestamp_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.owner_alerts (
  id TEXT PRIMARY KEY DEFAULT ('oa-' || replace(gen_random_uuid()::text, '-', '')),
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
  id TEXT PRIMARY KEY DEFAULT ('sf-' || replace(gen_random_uuid()::text, '-', '')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  password_hash TEXT,
  address TEXT DEFAULT '',
  outlet_slug TEXT DEFAULT 'spice-route',
  created_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.table_reservations (
  id TEXT PRIMARY KEY DEFAULT ('RES-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  outlet_id TEXT NOT NULL,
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
-- ----------------------------------------------------------------------------
-- 12. SUPER ADMIN ACCOUNTS, PLATFORM SETTINGS & ANNOUNCEMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_admins (
  id TEXT PRIMARY KEY DEFAULT ('adm-' || replace(gen_random_uuid()::text, '-', '')),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Founder / Super Admin' CHECK (role IN ('Founder / Super Admin', 'Platform Ops', 'Billing Admin', 'Support Lead')),
  workspace_key TEXT NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_label TEXT NOT NULL DEFAULT 'Never',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  default_gst TEXT NOT NULL DEFAULT '5% GST (2.5% CGST + 2.5% SGST)',
  grace_days INT NOT NULL DEFAULT 7,
  auto_suspend BOOLEAN NOT NULL DEFAULT TRUE,
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.platform_announcements (
  id TEXT PRIMARY KEY DEFAULT ('ann-' || replace(gen_random_uuid()::text, '-', '')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'All Outlets' CHECK (audience IN ('All Outlets', 'Growth Suite & Enterprise', 'Enterprise Only')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_label TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_outlets
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_ends_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('super_admin', 'owner', 'staff')),
  outlet_id TEXT REFERENCES public.brand_outlets(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_outlet ON public.user_profiles(outlet_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles(role);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
-- Ensure every operational table carries an outlet_id column
ALTER TABLE public.staff_members
  ADD COLUMN IF NOT EXISTS outlet_id TEXT;
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS outlet_id TEXT;
ALTER TABLE public.owner_alerts
  ADD COLUMN IF NOT EXISTS outlet_id TEXT;

CREATE INDEX IF NOT EXISTS idx_staff_outlet ON public.staff_members(outlet_id);
CREATE INDEX IF NOT EXISTS idx_tickets_outlet ON public.support_tickets(outlet_id);
CREATE INDEX IF NOT EXISTS idx_alerts_outlet ON public.owner_alerts(outlet_id);
CREATE INDEX IF NOT EXISTS idx_wastage_outlet ON public.wastage_logs(outlet_id);
CREATE INDEX IF NOT EXISTS idx_coupons_outlet ON public.coupons(outlet_id);
CREATE INDEX IF NOT EXISTS idx_storefront_accounts_slug ON public.storefront_accounts(outlet_slug);

CREATE OR REPLACE FUNCTION public.auth_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role FROM public.user_profiles
  WHERE id = auth.uid() AND active = TRUE
  LIMIT 1;
$$;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS staff_role text
  CHECK (staff_role IN ('Cashier','Captain','Head Chef','Store Manager','Kiosk','Display'));
ALTER TABLE public.brand_outlets
  ADD COLUMN IF NOT EXISTS billing_cycle text NOT NULL DEFAULT 'annual' CHECK(billing_cycle in ('annual','monthly')),
  ADD COLUMN IF NOT EXISTS gstin text,
  ADD COLUMN IF NOT EXISTS fssai text,
  ADD COLUMN IF NOT EXISTS gst_rate numeric(5,2) NOT NULL DEFAULT 5 CHECK(gst_rate BETWEEN 0 AND 100);
ALTER TABLE public.storefront_accounts
  ADD COLUMN IF NOT EXISTS password_hash text,
  ADD COLUMN IF NOT EXISTS outlet_id text REFERENCES public.brand_outlets,
  ADD COLUMN IF NOT EXISTS session_hash text,
  ADD COLUMN IF NOT EXISTS session_until timestamptz;
-- Existing plaintext credentials must be retired. Accounts without hashes require re-enrollment.
UPDATE public.storefront_accounts a SET outlet_id=b.id FROM public.brand_outlets b WHERE a.outlet_slug=b.slug AND a.outlet_id IS NULL;
ALTER TABLE public.storefront_accounts DROP COLUMN IF EXISTS password;
CREATE UNIQUE INDEX IF NOT EXISTS unique_customer_phone ON public.storefront_accounts(outlet_id,phone) WHERE password_hash IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS unique_customer_email ON public.storefront_accounts(outlet_id,lower(email)) WHERE password_hash IS NOT NULL AND email<>'';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS account_id text REFERENCES public.storefront_accounts,
  ADD COLUMN IF NOT EXISTS gateway_reference text UNIQUE,
  ADD COLUMN IF NOT EXISTS tracking_hash text,
  ADD COLUMN IF NOT EXISTS request_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS order_retry ON public.orders(outlet_id,request_id);
ALTER TABLE public.table_reservations ADD COLUMN IF NOT EXISTS account_id text REFERENCES public.storefront_accounts;
CREATE TABLE IF NOT EXISTS public.billing_events (
  reference text PRIMARY KEY, outlet_id text NOT NULL REFERENCES public.brand_outlets,
  amount_paise integer NOT NULL CHECK(amount_paise>0), cycle text NOT NULL,
  paid_at timestamptz NOT NULL DEFAULT now(), valid_until timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS public.request_limits (
  key text PRIMARY KEY, hits integer NOT NULL, expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS public.order_counters (
  outlet_id text PRIMARY KEY REFERENCES public.brand_outlets, last_token integer NOT NULL
);
CREATE OR REPLACE FUNCTION public.auth_user_outlet_id() RETURNS text LANGUAGE sql
STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT p.outlet_id FROM public.user_profiles p JOIN public.brand_outlets b ON b.id=p.outlet_id
  WHERE p.id=auth.uid() AND p.active AND (p.role='owner' OR (p.role='staff' AND p.staff_role IS NOT NULL))
  AND ((b.status='trial' AND b.trial_ends_at>now()) OR (b.status='active' AND b.subscription_ends_at>now()))
$$;
CREATE OR REPLACE FUNCTION public.operator_role() RETURNS text LANGUAGE sql
STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN role='staff' THEN staff_role ELSE role END FROM public.user_profiles
 WHERE id=auth.uid() AND active
$$;
CREATE OR REPLACE FUNCTION public.session_verified() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT auth.uid() IS NOT NULL AND
 (coalesce(auth.jwt()->>'aal','aal1')='aal2' OR NOT EXISTS(SELECT FROM auth.mfa_factors WHERE user_id=auth.uid() AND status='verified'))
$$;
REVOKE EXECUTE ON FUNCTION public.session_verified() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.session_verified() TO authenticated;
-- Remove all policies previously shipped on the application tables. No public table grants.
DO $$
DECLARE t text; pol text;
BEGIN
 FOR t IN SELECT unnest(ARRAY['brand_outlets','menu_categories','menu_items','dining_tables',
  'orders','order_items','inventory_items','wastage_logs','staff_members','customers','coupons','demo_leads',
  'support_tickets','audit_logs','owner_alerts','storefront_accounts','table_reservations',
  'platform_admins','platform_settings','platform_announcements','user_profiles','billing_events','request_limits','order_counters'])
 LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  FOR pol IN SELECT policyname FROM pg_policies WHERE tablename=t AND schemaname='public' AND
   policyname IN ('Allow all access','Tenant isolated access','Public read','Public write','Users read own profile','Super admins manage profiles','admin','tenant','viewer','worker','self','assurance')
  LOOP EXECUTE format('DROP POLICY %I ON public.%I',pol,t); END LOOP;
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated',t);
  EXECUTE format('GRANT ALL ON public.%I TO service_role',t);
  IF t IN ('storefront_accounts','request_limits','order_counters') THEN CONTINUE; END IF;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON public.%I TO authenticated',t);
  EXECUTE format('CREATE POLICY assurance ON public.%I AS RESTRICTIVE TO authenticated USING (public.session_verified()) WITH CHECK (public.session_verified())',t);
  EXECUTE format('CREATE POLICY admin ON public.%I TO authenticated USING (public.auth_user_role() = ''super_admin'')',t);
  IF t IN ('menu_items','dining_tables','orders','inventory_items','wastage_logs','staff_members','customers','coupons','support_tickets','owner_alerts','table_reservations','billing_events') THEN
   EXECUTE format('ALTER TABLE public.%I ALTER COLUMN outlet_id DROP DEFAULT',t);
   IF t='billing_events' THEN
    EXECUTE format('CREATE POLICY tenant ON public.%I FOR SELECT TO authenticated USING (outlet_id=public.auth_user_outlet_id() AND public.operator_role()=''owner'')',t);
   ELSE
    EXECUTE format('CREATE POLICY tenant ON public.%I TO authenticated USING (outlet_id=public.auth_user_outlet_id() AND public.operator_role()=''owner'')',t);
   END IF;
  END IF;
 END LOOP;
END $$;
CREATE POLICY self ON public.user_profiles FOR SELECT TO authenticated USING (id=auth.uid());
CREATE POLICY viewer ON public.brand_outlets FOR SELECT TO authenticated USING (id=public.auth_user_outlet_id());
CREATE POLICY tenant ON public.brand_outlets FOR UPDATE TO authenticated USING
 (id=public.auth_user_outlet_id() AND public.operator_role()='owner');
-- Row policies alone cannot protect billing columns on the owner's own row.
CREATE OR REPLACE FUNCTION public.guard_outlet() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE editable text[]:=ARRAY['theme','slug','website_config','hero_image','tagline','gstin','fssai','gst_rate'];
BEGIN
 IF current_user='authenticated' AND public.auth_user_role() IS DISTINCT FROM 'super_admin' THEN
  IF OLD.plan='Enterprise' THEN editable:=editable||ARRAY['custom_domain']; END IF;
  IF (to_jsonb(NEW)-editable) IS DISTINCT FROM (to_jsonb(OLD)-editable) THEN RAISE EXCEPTION 'Protected outlet fields'; END IF;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_outlet ON public.brand_outlets;
CREATE TRIGGER protect_outlet BEFORE UPDATE ON public.brand_outlets FOR EACH ROW EXECUTE FUNCTION public.guard_outlet();
CREATE POLICY worker ON public.owner_alerts FOR INSERT TO authenticated WITH CHECK (outlet_id=public.auth_user_outlet_id() AND public.operator_role() IN ('Cashier','Store Manager','Captain'));
CREATE POLICY viewer ON public.menu_categories FOR SELECT TO authenticated USING(public.auth_user_outlet_id() IS NOT NULL);
CREATE POLICY viewer ON public.menu_items FOR SELECT TO authenticated USING(outlet_id=public.auth_user_outlet_id());
CREATE POLICY viewer ON public.platform_announcements FOR SELECT TO authenticated USING(active AND public.auth_user_outlet_id() IS NOT NULL);
CREATE POLICY viewer ON public.coupons FOR SELECT TO authenticated USING(outlet_id=public.auth_user_outlet_id() AND public.operator_role() IN ('Cashier','Store Manager'));
CREATE POLICY worker ON public.dining_tables TO authenticated USING(outlet_id=public.auth_user_outlet_id() AND public.operator_role() IN ('Cashier','Captain','Store Manager'));
CREATE POLICY viewer ON public.orders FOR SELECT TO authenticated USING(outlet_id=public.auth_user_outlet_id() AND public.operator_role() IN ('Cashier','Captain','Head Chef','Store Manager'));
CREATE POLICY worker ON public.orders FOR UPDATE TO authenticated USING(outlet_id=public.auth_user_outlet_id() AND public.operator_role() IN ('Cashier','Captain','Head Chef','Store Manager'));
CREATE POLICY tenant ON public.order_items TO authenticated USING (EXISTS(SELECT FROM public.orders o WHERE o.id=order_id AND o.outlet_id=public.auth_user_outlet_id()));
CREATE OR REPLACE FUNCTION public.guard_kitchen() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE editable text[]:=ARRAY['kot_status','status'];
BEGIN
 IF current_user='authenticated' AND public.operator_role()='Head Chef' THEN
  IF NEW.status NOT IN ('new','preparing','ready','served','completed','out_for_delivery') THEN RAISE EXCEPTION 'Protected order fields'; END IF;
  IF (to_jsonb(NEW)-editable) IS DISTINCT FROM (to_jsonb(OLD)-editable) THEN RAISE EXCEPTION 'Protected order fields'; END IF;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_payment ON public.orders;
CREATE TRIGGER protect_payment BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.guard_kitchen();

CREATE OR REPLACE FUNCTION public.consume_limit(bucket text, maximum integer, seconds integer) RETURNS boolean
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE n integer;
BEGIN
 DELETE FROM public.request_limits WHERE expires_at < now();
 INSERT INTO public.request_limits VALUES(bucket,1,now()+seconds*interval '1 second')
 ON CONFLICT(key) DO UPDATE SET hits=public.request_limits.hits+1 RETURNING hits INTO n;
 RETURN n<=maximum;
END $$;
-- One transaction for the ticket, line items, table assignment and CRM. Only the server can submit.
CREATE OR REPLACE FUNCTION public.place_ticket(ticket jsonb, lines jsonb) RETURNS public.orders
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE o public.orders; prior public.orders; n integer;
BEGIN
 o:=jsonb_populate_record(NULL::public.orders,ticket);
 PERFORM 1 FROM public.brand_outlets WHERE id=o.outlet_id AND
 ((status='trial' AND trial_ends_at>now()) OR (status='active' AND subscription_ends_at>now())) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Inactive outlet'; END IF;
 SELECT * INTO prior FROM public.orders WHERE outlet_id=o.outlet_id AND request_id=o.request_id;
 IF FOUND THEN RETURN prior; END IF;
 INSERT INTO public.order_counters VALUES(o.outlet_id,(SELECT coalesce(max(token_number),0)+1 FROM public.orders WHERE outlet_id=o.outlet_id))
 ON CONFLICT(outlet_id) DO UPDATE SET last_token=public.order_counters.last_token+1 RETURNING last_token INTO n;
 o.id:=gen_random_uuid(); o.token_number:=n;
 o.order_number:='RK-'||extract(year from now() AT TIME ZONE 'Asia/Kolkata')||'-'||n;
 o.created_at:=now(); o.created_at_ms:=floor(extract(epoch from now())*1000);
 o.rider_checked_in:=false; o.offline_queued:=false; o.kot_status:=coalesce(o.kot_status,'pending');
 IF o.table_id IS NOT NULL THEN
  UPDATE public.dining_tables SET status='kot_sent',active_order_id=o.id WHERE id=o.table_id AND outlet_id=o.outlet_id AND active_order_id IS NULL AND o.status<>'completed';
  IF o.status<>'completed' AND NOT FOUND THEN RAISE EXCEPTION 'Table unavailable'; END IF;
 END IF;
 INSERT INTO public.orders SELECT o.*;
 IF jsonb_array_length(lines)=0 THEN RAISE EXCEPTION 'Empty ticket'; END IF;
 INSERT INTO public.order_items(order_id,menu_item_id,name,price,quantity,veg_type,station,variant_name,addon_names,notes)
 SELECT o.id,i.menu_item_id,i.name,i.price,i.quantity,i.veg_type,i.station,i.variant_name,i.addon_names,i.notes FROM jsonb_populate_recordset(NULL::public.order_items,lines) i;
 RETURN o;
END $$;
-- Record a visit once, when payment is confirmed. Unpaid tickets do not earn points.
CREATE OR REPLACE FUNCTION public.credit_visit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE customer text;
BEGIN
 IF NEW.payment_status<>'paid' OR (TG_OP='UPDATE' AND OLD.payment_status='paid') OR
    coalesce(length(NEW.customer_phone),0)<8 THEN RETURN NEW; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.outlet_id||':'||NEW.customer_phone,0));
 SELECT id INTO customer FROM public.customers WHERE outlet_id=NEW.outlet_id AND phone=NEW.customer_phone LIMIT 1;
 INSERT INTO public.customers(id,outlet_id,outlet_slug,source,name,phone,email,visits,total_spent,loyalty_points,tier)
 VALUES(coalesce(customer,gen_random_uuid()::text),NEW.outlet_id,NEW.outlet_slug,CASE WHEN NEW.channel IN ('QR','Storefront') THEN NEW.channel ELSE 'POS' END,
   NEW.customer_name,NEW.customer_phone,NEW.customer_email,1,NEW.total,0,
   'Silver')
 ON CONFLICT(id) DO UPDATE SET visits=public.customers.visits+1,total_spent=public.customers.total_spent+excluded.total_spent,

   updated_at=now();
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS credit_visit ON public.orders;
CREATE TRIGGER credit_visit AFTER INSERT OR UPDATE OF payment_status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.credit_visit();
CREATE OR REPLACE FUNCTION public.record_renewal(outlet text, payment_ref text, amount integer, cycle_name text)
RETURNS timestamptz LANGUAGE plpgsql SET search_path='' AS $$
DECLARE expiry timestamptz; b public.brand_outlets;
BEGIN
 SELECT * INTO STRICT b FROM public.brand_outlets WHERE id=outlet FOR UPDATE;
 IF b.status='suspended' OR cycle_name NOT IN ('monthly','annual') OR length(payment_ref)<5 THEN RAISE EXCEPTION 'Invalid renewal'; END IF;
 expiry:=greatest(now(),b.subscription_ends_at,b.trial_ends_at)+CASE WHEN cycle_name='annual' THEN interval '1 year' ELSE interval '1 month' END;
 INSERT INTO public.billing_events VALUES(payment_ref,outlet,amount,cycle_name,now(),expiry) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN
  SELECT valid_until INTO STRICT expiry FROM public.billing_events WHERE reference=payment_ref AND outlet_id=outlet AND amount_paise=amount AND cycle=cycle_name;
  RETURN expiry;
 END IF;
 UPDATE public.brand_outlets SET status='active',payment_status='paid',billing_cycle=cycle_name,subscription_ends_at=expiry,renewal_date=to_char(expiry,'DD Mon YYYY') WHERE id=outlet;
 RETURN expiry;
END $$;
REVOKE EXECUTE ON FUNCTION public.place_ticket(jsonb,jsonb), public.consume_limit(text,integer,integer),public.record_renewal(text,text,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.place_ticket(jsonb,jsonb), public.consume_limit(text,integer,integer),public.record_renewal(text,text,integer,text) TO service_role;
DO $$ DECLARE t text;
BEGIN
 IF EXISTS(SELECT FROM pg_publication WHERE pubname='supabase_realtime') THEN
 FOREACH t IN ARRAY ARRAY['orders','order_items','dining_tables','menu_items','table_reservations','owner_alerts'] LOOP
 IF NOT EXISTS (SELECT FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename=t)
 THEN EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I',t); END IF;
 END LOOP;
 END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.owner_outlets(user_id uuid REFERENCES public.user_profiles ON DELETE CASCADE,outlet_id text REFERENCES public.brand_outlets ON DELETE CASCADE,PRIMARY KEY(user_id,outlet_id));
ALTER TABLE public.owner_outlets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.owner_outlets FROM PUBLIC,authenticated,anon;
GRANT ALL ON public.owner_outlets TO service_role;
INSERT INTO public.owner_outlets SELECT id,outlet_id FROM public.user_profiles WHERE role='owner' AND outlet_id IS NOT NULL ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION public.activate_restaurant(lead_id text,owner_id uuid,package text,fee integer,modules text[],web_slug text,branch text DEFAULT 'Main Branch')
RETURNS public.brand_outlets LANGUAGE plpgsql SET search_path='' AS $$
DECLARE l public.demo_leads; b public.brand_outlets; expiry timestamptz:=now()+interval '30 days';
BEGIN
 SELECT * INTO STRICT l FROM public.demo_leads WHERE id=lead_id AND status<>'Converted' FOR UPDATE;
 INSERT INTO public.brand_outlets(brand_name,outlet_name,slug,owner_email,city,outlet_type,plan,status,renewal_date,trial_ends_at,annual_fee,payment_status,addons,billing_cycle,website_config,onboarding_steps)
 VALUES(l.restaurant_name,branch,web_slug,l.email,l.city,l.outlet_type,package,'trial',to_char(expiry,'DD Mon YYYY'),expiry,fee,'due',modules,
 CASE WHEN l.outlet_count LIKE '% · monthly' THEN 'monthly' ELSE 'annual' END,
 jsonb_build_object('published',false,'template','street-bistro','contactPhone',l.phone,'contactEmail',l.email),
 '[{"label":"Publish menu","done":false},{"label":"Verify invoice profile","done":false},{"label":"Test printer","done":false},{"label":"Train staff","done":false}]') RETURNING * INTO b;
 INSERT INTO public.user_profiles(id,email,full_name,role,outlet_id) VALUES(owner_id,l.email,l.name,'owner',b.id) ON CONFLICT(id) DO NOTHING;
 IF NOT EXISTS(SELECT FROM public.user_profiles WHERE id=owner_id AND role='owner' AND email=l.email AND active) THEN RAISE EXCEPTION 'Invalid owner'; END IF;
 INSERT INTO public.owner_outlets SELECT owner_id,outlet_id FROM public.user_profiles WHERE id=owner_id AND outlet_id IS NOT NULL ON CONFLICT DO NOTHING;
 INSERT INTO public.owner_outlets VALUES(owner_id,b.id) ON CONFLICT DO NOTHING;
 INSERT INTO public.staff_members(outlet_id,name,role,outlet,phone,permissions) VALUES(b.id,l.name,'Owner',b.outlet_name,l.phone,ARRAY['POS Billing','Menu','Reports']);
 INSERT INTO public.menu_items(outlet_id,category_id,name,price,channel_prices,available,image)
 VALUES(b.id,'cat-starters','Sample dish',250,'{"takeaway":250,"dineIn":250,"swiggy":250,"zomato":250}',false,'/themes/bistro.jpg');
 INSERT INTO public.dining_tables(outlet_id,table_number) SELECT b.id,'T-0'||n FROM generate_series(1,4) n;
 UPDATE public.demo_leads SET status='Converted' WHERE id=l.id;
 INSERT INTO public.audit_logs(id,actor,action,target,timestamp_label) VALUES(gen_random_uuid(),'Provisioning','Created restaurant trial',b.id,'Just now');
 RETURN b;
END $$;
REVOKE EXECUTE ON FUNCTION public.activate_restaurant(text,uuid,text,integer,text[],text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.activate_restaurant(text,uuid,text,integer,text[],text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.settle_ticket(ticket_id text,mode text,discount numeric,expected_subtotal numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.orders; tax numeric;
BEGIN
 IF NOT public.session_verified() OR public.operator_role() NOT IN ('owner','Store Manager','Cashier','Captain') OR mode NOT IN ('Cash','Card','UPI','Split') THEN RAISE EXCEPTION 'Unauthorized'; END IF;
 IF mode='Split' AND current_setting('app.split_ticket',true) IS DISTINCT FROM ticket_id THEN RAISE EXCEPTION 'Use split settlement with tender amounts'; END IF;
 SELECT * INTO STRICT o FROM public.orders WHERE outlet_id=public.auth_user_outlet_id() AND id=ticket_id AND subtotal=expected_subtotal AND payment_status='pending' AND status<>'cancelled' FOR UPDATE;
 IF discount IS NULL OR discount<0 OR discount>o.subtotal OR (public.operator_role()='Captain' AND discount<>o.discount_amount) THEN RAISE EXCEPTION 'Invalid discount'; END IF;
 SELECT round((o.subtotal-discount)*gst_rate/200,2) INTO STRICT tax FROM public.brand_outlets WHERE id=o.outlet_id;
 UPDATE public.orders SET payment_mode=mode,payment_status='paid',cgst=tax,sgst=tax,discount_amount=discount,total=round(o.subtotal-discount+2*tax+o.packaging_charge),
 status=CASE WHEN o.order_type='dine-in' THEN 'completed' ELSE o.status END WHERE id=ticket_id RETURNING * INTO o;
 RETURN jsonb_build_object('paymentMode',mode,'paymentStatus','paid','cgst',tax,'sgst',tax,'status',o.status,'total',o.total,'discountAmount',discount);
END $$;
REVOKE EXECUTE ON FUNCTION public.settle_ticket(text,text,numeric,numeric) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.settle_ticket(text,text,numeric,numeric) TO authenticated;
CREATE OR REPLACE FUNCTION public.release_paid_table() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF ((NEW.payment_status='paid' AND OLD.payment_status='pending') OR NEW.status='cancelled') AND NEW.table_id IS NOT NULL THEN
  UPDATE public.dining_tables SET status='free',active_order_id=NULL,waiter_call_pending=false WHERE id=NEW.table_id AND outlet_id=NEW.outlet_id AND active_order_id=NEW.id;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS release_table ON public.orders;
CREATE TRIGGER release_table AFTER UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.release_paid_table();
REVOKE UPDATE ON public.orders FROM authenticated;
GRANT UPDATE(status,kot_status) ON public.orders TO authenticated;
REVOKE INSERT,DELETE ON public.orders FROM authenticated;
REVOKE INSERT,UPDATE,DELETE ON public.order_items FROM authenticated;
GRANT UPDATE(prepared) ON public.order_items TO authenticated;

-- A bill may only change through a priced server request or a merge of two unpaid tables.
CREATE OR REPLACE FUNCTION public.change_bill(restaurant text, destination text, expected numeric, lines jsonb, source_ticket text)
RETURNS public.orders LANGUAGE plpgsql SET search_path='' AS $$
DECLARE dest public.orders; src public.orders; rate numeric; tax numeric;
BEGIN
 SELECT gst_rate INTO STRICT rate FROM public.brand_outlets WHERE id=restaurant AND
   ((status='trial' AND trial_ends_at>now()) OR (status='active' AND subscription_ends_at>now())) FOR UPDATE;
 SELECT * INTO STRICT dest FROM public.orders WHERE outlet_id=restaurant AND id=destination AND subtotal=expected
   AND payment_status='pending' AND order_type='dine-in' AND status NOT IN ('completed','cancelled') FOR UPDATE;
 IF source_ticket IS NOT NULL THEN
   SELECT * INTO STRICT src FROM public.orders WHERE outlet_id=restaurant AND id=source_ticket AND id<>destination
     AND payment_status='pending' AND order_type='dine-in' AND status NOT IN ('completed','cancelled') FOR UPDATE;
   UPDATE public.order_items SET order_id=destination WHERE order_id=src.id;
   dest.discount_amount:=dest.discount_amount+src.discount_amount;
   UPDATE public.orders SET status='cancelled',kot_status='bumped',subtotal=0,total=0,discount_amount=0,cgst=0,sgst=0 WHERE id=src.id;
 ELSE
   IF coalesce(jsonb_array_length(lines),0)=0 THEN RAISE EXCEPTION 'Empty ticket'; END IF;
   INSERT INTO public.order_items(order_id,menu_item_id,name,price,quantity,veg_type,station,variant_name,addon_names,notes)
     SELECT dest.id,i.menu_item_id,i.name,i.price,i.quantity,i.veg_type,i.station,i.variant_name,i.addon_names,i.notes
     FROM jsonb_populate_recordset(NULL::public.order_items,lines) i;
 END IF;
 SELECT sum(price*quantity) INTO dest.subtotal FROM public.order_items WHERE order_id=destination;
 tax:=round((dest.subtotal-dest.discount_amount)*rate/200,2);
 UPDATE public.orders SET subtotal=dest.subtotal,discount_amount=dest.discount_amount,cgst=tax,sgst=tax,
    total=round(dest.subtotal-dest.discount_amount+2*tax+dest.packaging_charge),status='preparing',kot_status='pending'
    WHERE id=destination RETURNING * INTO dest;
 UPDATE public.dining_tables SET status='kot_sent' WHERE id=dest.table_id AND outlet_id=restaurant AND active_order_id=destination;
 IF NOT FOUND THEN RAISE EXCEPTION 'Table unavailable'; END IF;
 RETURN dest;
END $$;
REVOKE EXECUTE ON FUNCTION public.change_bill(text,text,numeric,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.change_bill(text,text,numeric,jsonb,text) TO service_role;
CREATE TABLE IF NOT EXISTS public.newsletter_requests(email text PRIMARY KEY, requested_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.newsletter_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.newsletter_requests FROM PUBLIC,authenticated,anon;
GRANT ALL ON public.newsletter_requests TO service_role;
-- Lobby devices see the queue without guest details, billing amounts or dispatch codes.
CREATE OR REPLACE FUNCTION public.display_queue()
RETURNS TABLE(id text,token_number integer,channel text,table_number text,kot_status text,status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT o.id,o.token_number,o.channel,o.table_number,o.kot_status,o.status
 FROM public.orders o JOIN public.brand_outlets b ON o.outlet_id=b.id
 WHERE public.session_verified() AND public.operator_role() IN ('Display','Store Manager','owner')
   AND b.id=public.auth_user_outlet_id() AND (b.plan IN ('Growth Suite','Enterprise') OR 'Token Display'=ANY(b.addons))
   AND o.status NOT IN ('cancelled','completed','served','out_for_delivery') AND o.kot_status<>'bumped'
 ORDER BY o.created_at DESC LIMIT 200
$$;
REVOKE EXECUTE ON FUNCTION public.display_queue() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.display_queue() TO authenticated;

CREATE OR REPLACE FUNCTION public.check_table_change() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.active_order_id IS NOT NULL OR OLD.status<>'free' THEN RAISE EXCEPTION 'Finish the open table before deleting it'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' AND (OLD.active_order_id IS NOT NULL OR OLD.status<>'free') AND
    (NEW.table_number,NEW.seats,NEW.section) IS DISTINCT FROM (OLD.table_number,OLD.seats,OLD.section) THEN
   RAISE EXCEPTION 'Finish the open table before editing it';
 END IF;
 IF NEW.seats<1 OR NEW.seats>100 OR length(trim(NEW.table_number))=0 THEN RAISE EXCEPTION 'Check table name and seats'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.outlet_id,0));
 IF (TG_OP='INSERT' OR NEW.table_number IS DISTINCT FROM OLD.table_number) AND EXISTS(
 SELECT FROM public.dining_tables WHERE outlet_id=NEW.outlet_id AND lower(trim(table_number))=lower(trim(NEW.table_number)) AND id<>NEW.id) THEN
 RAISE EXCEPTION 'Table number already exists'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS check_table_change ON public.dining_tables;
CREATE TRIGGER check_table_change BEFORE INSERT OR UPDATE OR DELETE ON public.dining_tables FOR EACH ROW EXECUTE FUNCTION public.check_table_change();

ALTER TABLE public.staff_members ADD COLUMN IF NOT EXISTS auth_user_id uuid REFERENCES public.user_profiles;
CREATE OR REPLACE FUNCTION public.sync_staff_access() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_TABLE_NAME='staff_members' THEN
  UPDATE public.user_profiles SET active=NEW.active WHERE (id::text=NEW.id OR id=NEW.auth_user_id) AND outlet_id=NEW.outlet_id AND role='staff' AND active IS DISTINCT FROM NEW.active;
 ELSE
  UPDATE public.staff_members SET active=NEW.active WHERE (id=NEW.id::text OR auth_user_id=NEW.id) AND outlet_id=NEW.outlet_id AND active IS DISTINCT FROM NEW.active;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sync_staff_access ON public.staff_members;
CREATE TRIGGER sync_staff_access AFTER UPDATE OF active ON public.staff_members FOR EACH ROW EXECUTE FUNCTION public.sync_staff_access();
DROP TRIGGER IF EXISTS sync_staff_access ON public.user_profiles;
CREATE TRIGGER sync_staff_access AFTER UPDATE OF active ON public.user_profiles FOR EACH ROW EXECUTE FUNCTION public.sync_staff_access();
-- Operational records are append-only. Corrections remain traceable.
CREATE TABLE IF NOT EXISTS public.order_tenders(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),outlet_id text NOT NULL REFERENCES public.brand_outlets,
 order_id text NOT NULL REFERENCES public.orders,mode text NOT NULL CHECK(mode IN ('Cash','Card','UPI')),
 amount numeric(12,2) NOT NULL CHECK(amount>0),posted_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.order_refunds(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),outlet_id text NOT NULL REFERENCES public.brand_outlets,
 order_id text NOT NULL REFERENCES public.orders,amount numeric(12,2) NOT NULL CHECK(amount>0),
 mode text NOT NULL CHECK(mode IN ('Cash','Card','UPI')),reference text NOT NULL,reason text NOT NULL,
 actor uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(outlet_id,reference)
);
CREATE TABLE IF NOT EXISTS public.day_closings(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),outlet_id text NOT NULL REFERENCES public.brand_outlets,
 business_date date NOT NULL,actor uuid NOT NULL,closed_at timestamptz NOT NULL DEFAULT now(),
 expected_cash numeric NOT NULL,counted_cash numeric NOT NULL,variance numeric NOT NULL,
 gross numeric NOT NULL,refunds numeric NOT NULL,notes text NOT NULL DEFAULT '',UNIQUE(outlet_id,business_date)
);
CREATE TABLE IF NOT EXISTS public.suppliers(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),outlet_id text NOT NULL REFERENCES public.brand_outlets,
 name text NOT NULL,phone text NOT NULL DEFAULT '',email text NOT NULL DEFAULT '',active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS public.purchase_orders(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),outlet_id text NOT NULL REFERENCES public.brand_outlets,
 supplier_id uuid NOT NULL REFERENCES public.suppliers,reference text NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','received','cancelled')),
 lines jsonb NOT NULL,amount numeric NOT NULL CHECK(amount>=0),created_at timestamptz NOT NULL DEFAULT now(),
 received_at timestamptz,UNIQUE(outlet_id,reference)
);
CREATE TABLE IF NOT EXISTS public.menu_recipes(
 outlet_id text NOT NULL REFERENCES public.brand_outlets,menu_item_id text NOT NULL REFERENCES public.menu_items,
 inventory_item_id text NOT NULL REFERENCES public.inventory_items,quantity numeric NOT NULL CHECK(quantity>0),
 PRIMARY KEY(menu_item_id,inventory_item_id)
);
CREATE TABLE IF NOT EXISTS public.stock_movements(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),outlet_id text NOT NULL REFERENCES public.brand_outlets,
 inventory_item_id text NOT NULL REFERENCES public.inventory_items,quantity numeric NOT NULL,
 source text NOT NULL,reference text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(inventory_item_id,source,reference)
);
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['order_tenders','order_refunds','day_closings','suppliers','purchase_orders','menu_recipes','stock_movements'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC,anon,authenticated',t);
 EXECUTE format('GRANT ALL ON public.%I TO service_role',t);
 EXECUTE format('GRANT SELECT ON public.%I TO authenticated',t);
 EXECUTE format('DROP POLICY IF EXISTS tenant ON public.%I',t);
 EXECUTE format('CREATE POLICY tenant ON public.%I FOR SELECT TO authenticated USING(public.session_verified() AND outlet_id=public.auth_user_outlet_id() AND public.operator_role() IN (''owner'',''Cashier'',''Store Manager''))',t);
 END LOOP;
END $$;
GRANT INSERT,UPDATE ON public.suppliers,public.menu_recipes TO authenticated;
GRANT DELETE ON public.menu_recipes TO authenticated;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['suppliers','menu_recipes'] LOOP
 EXECUTE format('DROP POLICY IF EXISTS owner_write ON public.%I',t);
 EXECUTE format('CREATE POLICY owner_write ON public.%I TO authenticated USING(public.session_verified() AND outlet_id=public.auth_user_outlet_id() AND public.operator_role()=''owner'') WITH CHECK(public.session_verified() AND outlet_id=public.auth_user_outlet_id() AND public.operator_role()=''owner'')',t);
 END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.guard_operational_scope() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF public.operator_role() IS DISTINCT FROM 'owner' OR NOT public.session_verified() THEN RAISE EXCEPTION 'Owner access required'; END IF;
 IF TG_TABLE_NAME='menu_recipes' THEN
 IF (NOT EXISTS(SELECT FROM public.menu_items WHERE id=NEW.menu_item_id AND outlet_id=NEW.outlet_id) OR
 NOT EXISTS(SELECT FROM public.inventory_items WHERE id=NEW.inventory_item_id AND outlet_id=NEW.outlet_id)) THEN RAISE EXCEPTION 'Invalid ingredient or dish'; END IF;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_operational_scope ON public.menu_recipes;
CREATE TRIGGER guard_operational_scope BEFORE INSERT OR UPDATE ON public.menu_recipes FOR EACH ROW EXECUTE FUNCTION public.guard_operational_scope();
DROP TRIGGER IF EXISTS guard_operational_scope ON public.suppliers;
CREATE TRIGGER guard_operational_scope BEFORE INSERT OR UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.guard_operational_scope();

CREATE OR REPLACE FUNCTION public.capture_tender() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.payment_status='paid' AND (TG_OP='INSERT' OR OLD.payment_status IS DISTINCT FROM 'paid') AND NEW.payment_mode IN ('Cash','Card','UPI') AND NEW.total>0 THEN
 INSERT INTO public.order_tenders(outlet_id,order_id,mode,amount) VALUES(NEW.outlet_id,NEW.id,NEW.payment_mode,NEW.total);
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS capture_tender ON public.orders;
CREATE TRIGGER capture_tender AFTER INSERT OR UPDATE OF payment_status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.capture_tender();
CREATE OR REPLACE FUNCTION public.settle_split(ticket text,expected numeric,discount_value numeric,tenders jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.orders; tax numeric; payable numeric; result jsonb;
BEGIN
 IF NOT public.session_verified() OR public.operator_role() NOT IN ('owner','Cashier','Store Manager') THEN RAISE EXCEPTION 'Unauthorized'; END IF;
 PERFORM 1 FROM public.brand_outlets WHERE id=public.auth_user_outlet_id() FOR UPDATE;
 SELECT * INTO STRICT o FROM public.orders WHERE id=ticket AND outlet_id=public.auth_user_outlet_id() AND subtotal=expected AND payment_status='pending' FOR UPDATE;
 SELECT round((o.subtotal-discount_value)*gst_rate/200,2) INTO tax FROM public.brand_outlets WHERE id=o.outlet_id;
 payable:=round(o.subtotal-discount_value+2*tax+o.packaging_charge);
 IF jsonb_typeof(tenders)<>'array' OR jsonb_array_length(tenders)<2 OR jsonb_array_length(tenders)>20 OR
 EXISTS(SELECT FROM jsonb_to_recordset(tenders) AS x(mode text,amount numeric) WHERE mode IS NULL OR mode NOT IN ('Cash','Card','UPI') OR amount IS NULL OR amount<=0 OR amount<>round(amount,2)) OR
 (SELECT sum(amount) FROM jsonb_to_recordset(tenders) AS x(mode text,amount numeric)) IS DISTINCT FROM payable THEN RAISE EXCEPTION 'Tender amounts must match the complete bill'; END IF;
 PERFORM pg_catalog.set_config('app.split_ticket',ticket,true);
 result:=public.settle_ticket(ticket,'Split',discount_value,expected);
 PERFORM pg_catalog.set_config('app.split_ticket','',true);
 INSERT INTO public.order_tenders(outlet_id,order_id,mode,amount) SELECT o.outlet_id,o.id,x.mode,x.amount FROM jsonb_to_recordset(tenders) AS x(mode text,amount numeric);
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.record_refund(ticket text,refund_amount numeric,refund_mode text,payment_reference text,why text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.orders; prior public.order_refunds; result uuid;
BEGIN
 IF NOT public.session_verified() OR public.operator_role() IS DISTINCT FROM 'owner' THEN RAISE EXCEPTION 'Owner access required'; END IF;
 PERFORM 1 FROM public.brand_outlets WHERE id=public.auth_user_outlet_id() FOR UPDATE;
 SELECT * INTO STRICT o FROM public.orders WHERE id=ticket AND outlet_id=public.auth_user_outlet_id() AND payment_status='paid' FOR UPDATE;
 SELECT * INTO prior FROM public.order_refunds WHERE outlet_id=o.outlet_id AND reference=payment_reference;
 IF FOUND THEN
 IF (prior.order_id,prior.amount,prior.mode,prior.reason) IS DISTINCT FROM (ticket,refund_amount,refund_mode,why) THEN RAISE EXCEPTION 'Reference already used'; END IF;
 RETURN prior.id; END IF;
 IF refund_amount IS NULL OR refund_amount<=0 OR refund_amount<>round(refund_amount,2) OR refund_mode NOT IN ('Cash','Card','UPI') OR length(trim(why))<3 OR length(trim(payment_reference))<3 OR
 refund_amount+coalesce((SELECT sum(amount) FROM public.order_refunds WHERE order_id=ticket),0)>o.total THEN RAISE EXCEPTION 'Check refund details and remaining balance'; END IF;
 INSERT INTO public.order_refunds(outlet_id,order_id,amount,mode,reference,reason,actor) VALUES(o.outlet_id,ticket,refund_amount,refund_mode,payment_reference,why,auth.uid()) RETURNING id INTO result;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.close_business_day(day date,cash_count numeric,note text)
RETURNS public.day_closings LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE outlet text:=public.auth_user_outlet_id(); expected numeric; sales numeric; refunds_total numeric; result public.day_closings;
BEGIN
 IF NOT public.session_verified() OR public.operator_role() IS DISTINCT FROM 'owner' OR outlet IS NULL THEN RAISE EXCEPTION 'Owner access required'; END IF;
 PERFORM 1 FROM public.brand_outlets WHERE id=outlet FOR UPDATE;
 IF EXISTS(SELECT FROM public.orders o WHERE o.outlet_id=outlet AND o.payment_status='paid' AND o.payment_mode='Split' AND NOT EXISTS(SELECT FROM public.order_tenders t WHERE t.order_id=o.id) AND (o.created_at AT TIME ZONE 'Asia/Kolkata')::date=day) THEN RAISE EXCEPTION 'Historical split payments need reconciliation before closing'; END IF;
 IF day IS NULL OR day>(now() AT TIME ZONE 'Asia/Kolkata')::date OR cash_count IS NULL OR cash_count<0 THEN RAISE EXCEPTION 'Check business date and counted cash'; END IF;
 IF EXISTS(SELECT FROM public.orders WHERE outlet_id=outlet AND payment_status='pending' AND status<>'cancelled' AND (created_at AT TIME ZONE 'Asia/Kolkata')::date<=day) THEN RAISE EXCEPTION 'Settle or cancel pending orders before closing'; END IF;
 SELECT coalesce(sum(amount),0),coalesce(sum(amount) FILTER(WHERE mode='Cash'),0) INTO sales,expected FROM public.order_tenders WHERE outlet_id=outlet AND (posted_at AT TIME ZONE 'Asia/Kolkata')::date=day;
 SELECT coalesce(sum(amount),0) INTO refunds_total FROM public.order_refunds WHERE outlet_id=outlet AND (created_at AT TIME ZONE 'Asia/Kolkata')::date=day;
 expected:=expected-coalesce((SELECT sum(amount) FROM public.order_refunds WHERE outlet_id=outlet AND mode='Cash' AND (created_at AT TIME ZONE 'Asia/Kolkata')::date=day),0);
 INSERT INTO public.day_closings(outlet_id,business_date,actor,expected_cash,counted_cash,variance,gross,refunds,notes)
 VALUES(outlet,day,auth.uid(),expected,cash_count,cash_count-expected,sales,refunds_total,coalesce(note,'')) RETURNING * INTO result;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.receive_purchase(supplier uuid,invoice text,purchase_lines jsonb,receive_now boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE outlet text:=public.auth_user_outlet_id(); line record; result uuid; prior public.purchase_orders;
BEGIN
 IF NOT public.session_verified() OR public.operator_role() IS DISTINCT FROM 'owner' THEN RAISE EXCEPTION 'Owner access required'; END IF;
 PERFORM 1 FROM public.brand_outlets WHERE id=outlet FOR UPDATE;
 IF NOT EXISTS(SELECT FROM public.brand_outlets WHERE id=outlet AND (plan IN ('Growth Suite','Enterprise') OR 'Inventory Pro'=ANY(addons))) THEN RAISE EXCEPTION 'Inventory plan required'; END IF;
 IF NOT EXISTS(SELECT FROM public.suppliers WHERE id=supplier AND outlet_id=outlet AND active) OR length(trim(invoice))<3 OR jsonb_typeof(purchase_lines)<>'array' OR jsonb_array_length(purchase_lines)=0 THEN RAISE EXCEPTION 'Check supplier and purchase details'; END IF;
 SELECT * INTO prior FROM public.purchase_orders WHERE outlet_id=outlet AND reference=invoice FOR UPDATE;
 IF FOUND THEN
 IF prior.supplier_id<>supplier OR prior.lines<>purchase_lines THEN RAISE EXCEPTION 'Invoice already used'; END IF;
 IF prior.status='received' OR NOT receive_now THEN RETURN prior.id; END IF;
 result:=prior.id;
 END IF;
 FOR line IN SELECT * FROM jsonb_to_recordset(purchase_lines) AS x(item text,quantity numeric,cost numeric) LOOP
 IF line.quantity IS NULL OR line.quantity<=0 OR line.cost IS NULL OR line.cost<0 OR NOT EXISTS(SELECT FROM public.inventory_items WHERE id=line.item AND outlet_id=outlet) THEN RAISE EXCEPTION 'Invalid purchase line'; END IF;
 END LOOP;
 IF result IS NULL THEN
 INSERT INTO public.purchase_orders(outlet_id,supplier_id,reference,lines,amount) VALUES(outlet,supplier,invoice,purchase_lines,(SELECT sum(quantity*cost) FROM jsonb_to_recordset(purchase_lines) AS x(quantity numeric,cost numeric))) RETURNING id INTO result;
 END IF;
 IF receive_now THEN
 FOR line IN SELECT * FROM jsonb_to_recordset(purchase_lines) AS x(item text,quantity numeric,cost numeric) LOOP
 UPDATE public.inventory_items SET current_stock=current_stock+line.quantity,cost_per_unit=line.cost,updated_at=now() WHERE id=line.item AND outlet_id=outlet;
 INSERT INTO public.stock_movements(outlet_id,inventory_item_id,quantity,source,reference) VALUES(outlet,line.item,line.quantity,'purchase',result::text||':'||gen_random_uuid());
 END LOOP;
 UPDATE public.purchase_orders SET status='received',received_at=now() WHERE id=result;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.settle_split(text,numeric,numeric,jsonb),public.record_refund(text,numeric,text,text,text),public.close_business_day(date,numeric,text),public.receive_purchase(uuid,text,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.settle_split(text,numeric,numeric,jsonb),public.record_refund(text,numeric,text,text,text),public.close_business_day(date,numeric,text),public.receive_purchase(uuid,text,jsonb,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.apply_recipe() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.orders; r record; needed numeric;
BEGIN
 SELECT * INTO STRICT o FROM public.orders WHERE id=NEW.order_id;
 PERFORM 1 FROM public.brand_outlets WHERE id=o.outlet_id FOR UPDATE;
 IF o.status='cancelled' THEN RAISE EXCEPTION 'Cannot add ingredients to a cancelled ticket'; END IF;
 FOR r IN SELECT m.inventory_item_id,m.quantity FROM public.menu_recipes m WHERE m.menu_item_id=NEW.menu_item_id AND m.outlet_id=o.outlet_id ORDER BY m.inventory_item_id LOOP
 needed:=r.quantity*NEW.quantity;
 UPDATE public.inventory_items SET current_stock=current_stock-needed,updated_at=now() WHERE id=r.inventory_item_id AND outlet_id=o.outlet_id AND current_stock>=needed;
 IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient ingredient stock. Update the recipe or receive stock'; END IF;
 INSERT INTO public.stock_movements(outlet_id,inventory_item_id,quantity,source,reference) VALUES(o.outlet_id,r.inventory_item_id,-needed,'recipe',NEW.id);
 END LOOP;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS apply_recipe ON public.order_items;
CREATE TRIGGER apply_recipe AFTER INSERT ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.apply_recipe();
CREATE OR REPLACE FUNCTION public.restore_recipe() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r record;
BEGIN
 IF NEW.status='cancelled' AND OLD.status<>'cancelled' THEN
 FOR r IN SELECT s.* FROM public.stock_movements s JOIN public.order_items i ON i.id=s.reference WHERE i.order_id=NEW.id AND s.source='recipe' ORDER BY s.inventory_item_id LOOP
 INSERT INTO public.stock_movements(outlet_id,inventory_item_id,quantity,source,reference) VALUES(NEW.outlet_id,r.inventory_item_id,-r.quantity,'cancel',r.reference) ON CONFLICT DO NOTHING;
 IF FOUND THEN UPDATE public.inventory_items SET current_stock=current_stock-r.quantity,updated_at=now() WHERE id=r.inventory_item_id AND outlet_id=NEW.outlet_id; END IF;
 END LOOP;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS restore_recipe ON public.orders;
CREATE TRIGGER restore_recipe AFTER UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.restore_recipe();

-- Existing confirmed payments populate the ledger once, retaining their original timestamp.
INSERT INTO public.order_tenders(outlet_id,order_id,mode,amount,posted_at)
 SELECT o.outlet_id,o.id,o.payment_mode,o.total,o.created_at FROM public.orders o
 WHERE o.payment_status='paid' AND o.total>0 AND o.payment_mode IN ('Cash','Card','UPI')
 AND NOT EXISTS(SELECT FROM public.order_tenders t WHERE t.order_id=o.id);

-- Serialize overlapping bookings and assign actual tables for a two-hour seating.
ALTER TABLE public.table_reservations ADD COLUMN IF NOT EXISTS starts_at timestamptz, ADD COLUMN IF NOT EXISTS assigned_table_id text;
CREATE OR REPLACE FUNCTION public.book_seating() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE start_time timestamptz; picked text;
BEGIN
 IF NEW.status='cancelled' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND (NEW.reservation_date,NEW.time_slot,NEW.party_size,NEW.seating_preference,NEW.status) IS NOT DISTINCT FROM
 (OLD.reservation_date,OLD.time_slot,OLD.party_size,OLD.seating_preference,OLD.status) THEN RETURN NEW; END IF;
 IF NEW.reservation_date !~ '^\d{4}-\d{2}-\d{2}$' OR NEW.time_slot !~ '^([1-9]|1[0-2]):[0-5][0-9] (AM|PM)$' OR NEW.party_size<1 THEN RAISE EXCEPTION 'Check reservation date, time and party size'; END IF;
 start_time:=(NEW.reservation_date::date+to_timestamp(NEW.time_slot,'HH12:MI AM')::time) AT TIME ZONE 'Asia/Kolkata';
 IF start_time<now() AND TG_OP='INSERT' THEN RAISE EXCEPTION 'Choose a future time'; END IF;
 PERFORM 1 FROM public.brand_outlets WHERE id=NEW.outlet_id FOR UPDATE;
 SELECT t.id INTO picked FROM public.dining_tables t WHERE t.outlet_id=NEW.outlet_id AND t.seats>=NEW.party_size
 AND (NEW.seating_preference='Any' OR t.section=NEW.seating_preference)
 AND NOT EXISTS(SELECT FROM public.table_reservations b WHERE b.outlet_id=NEW.outlet_id AND b.id<>NEW.id AND b.status<>'cancelled'
 AND (b.starts_at IS NULL OR (b.assigned_table_id=t.id AND b.starts_at<start_time+interval '2 hours' AND b.starts_at+interval '2 hours'>start_time)))
 ORDER BY CASE WHEN t.id=NEW.assigned_table_id THEN 0 ELSE 1 END,t.seats,t.id LIMIT 1;
 IF picked IS NULL THEN RAISE EXCEPTION 'No table available for this time and party size'; END IF;
 NEW.starts_at:=start_time;NEW.assigned_table_id:=picked;RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS book_seating ON public.table_reservations;
CREATE TRIGGER book_seating BEFORE INSERT OR UPDATE ON public.table_reservations FOR EACH ROW EXECUTE FUNCTION public.book_seating();

CREATE OR REPLACE FUNCTION public.guard_financial_history() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF OLD.payment_status='paid' AND NEW.status='cancelled' THEN RAISE EXCEPTION 'Use refund recording for paid bills'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_financial_history ON public.orders;
CREATE TRIGGER guard_financial_history BEFORE UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.guard_financial_history();


ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS expires_at timestamptz,
 ADD COLUMN IF NOT EXISTS max_uses integer CHECK(max_uses>0),
 ADD COLUMN IF NOT EXISTS per_account_limit integer CHECK(per_account_limit>0);
CREATE OR REPLACE FUNCTION public.redeem_coupon() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE c public.coupons;
BEGIN
 IF NEW.channel<>'Storefront' OR coalesce(NEW.discount_label,'')='' THEN RETURN NEW; END IF;
 SELECT * INTO STRICT c FROM public.coupons WHERE outlet_id=NEW.outlet_id AND code=NEW.discount_label FOR UPDATE;
 IF NOT c.active OR (c.expires_at IS NOT NULL AND c.expires_at<=now()) OR (c.max_uses IS NOT NULL AND c.usage_count>=c.max_uses) OR NEW.subtotal<c.min_order OR
 (c.per_account_limit IS NOT NULL AND (NEW.account_id IS NULL OR (SELECT count(*) FROM public.orders WHERE outlet_id=NEW.outlet_id AND account_id=NEW.account_id AND discount_label=c.code)>=c.per_account_limit)) THEN RAISE EXCEPTION 'Coupon limit reached or coupon expired'; END IF;
 UPDATE public.coupons SET usage_count=usage_count+1 WHERE id=c.id;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS redeem_coupon ON public.orders;
CREATE TRIGGER redeem_coupon BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.redeem_coupon();

CREATE OR REPLACE FUNCTION public.guard_staff_link() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.auth_user_id IS NOT NULL AND (TG_OP='INSERT' OR NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id OR NEW.outlet_id IS DISTINCT FROM OLD.outlet_id) AND
 NOT EXISTS(SELECT FROM public.user_profiles WHERE id=NEW.auth_user_id AND outlet_id=NEW.outlet_id AND role='staff') THEN RAISE EXCEPTION 'Invalid staff account link'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_staff_link ON public.staff_members;
CREATE TRIGGER guard_staff_link BEFORE INSERT OR UPDATE ON public.staff_members FOR EACH ROW EXECUTE FUNCTION public.guard_staff_link();

-- Existing shared categories stay available to every outlet. New ones are private.
ALTER TABLE public.menu_categories
  ADD COLUMN IF NOT EXISTS outlet_id text REFERENCES public.brand_outlets(id),
  ADD COLUMN IF NOT EXISTS parent_id text REFERENCES public.menu_categories(id);
ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS subcategory_id text REFERENCES public.menu_categories(id);

INSERT INTO public.menu_categories (id,name,icon,sort_order) VALUES
  ('cat-starters','Starters & Tandoor','Flame',1),
  ('cat-mains','Signature Curries','UtensilsCrossed',2),
  ('cat-biryani','Biryani & Rice','Soup',3),
  ('cat-breads','Artisan Breads','Croissant',4),
  ('cat-burgers','QSR Bowls & Wraps','Sandwich',5),
  ('cat-beverages','Craft Beverages','Coffee',6),
  ('cat-desserts','Desserts','IceCream',7)
ON CONFLICT (id) DO NOTHING;

CREATE UNIQUE INDEX IF NOT EXISTS menu_group_name ON public.menu_categories
  (outlet_id,coalesce(parent_id,''),lower(btrim(name))) WHERE outlet_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS menu_item_group ON public.menu_items(outlet_id,category_id,subcategory_id);

DROP POLICY IF EXISTS viewer ON public.menu_categories;
CREATE POLICY viewer ON public.menu_categories FOR SELECT TO authenticated
  USING (public.auth_user_outlet_id() IS NOT NULL AND (outlet_id IS NULL OR outlet_id=public.auth_user_outlet_id()));
DROP POLICY IF EXISTS create_group ON public.menu_categories;
CREATE POLICY create_group ON public.menu_categories FOR INSERT TO authenticated
  WITH CHECK (outlet_id=public.auth_user_outlet_id() AND public.operator_role()='owner');

CREATE OR REPLACE FUNCTION public.check_menu_group() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF TG_OP='UPDATE' AND (OLD.parent_id,OLD.outlet_id) IS DISTINCT FROM (NEW.parent_id,NEW.outlet_id)
    THEN RAISE EXCEPTION 'Group ownership and parent cannot change'; END IF;
  NEW.name:=btrim(NEW.name);
  IF length(NEW.name) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'Invalid group name'; END IF;
  IF NEW.parent_id IS NOT NULL AND (NEW.outlet_id IS NULL OR NOT EXISTS (
    SELECT FROM public.menu_categories WHERE id=NEW.parent_id AND parent_id IS NULL
      AND (outlet_id IS NULL OR outlet_id=NEW.outlet_id)
  )) THEN RAISE EXCEPTION 'Invalid parent category'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS check_menu_group ON public.menu_categories;
CREATE TRIGGER check_menu_group BEFORE INSERT OR UPDATE ON public.menu_categories
  FOR EACH ROW EXECUTE FUNCTION public.check_menu_group();

CREATE OR REPLACE FUNCTION public.check_dish_group() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF TG_OP='UPDATE' AND (OLD.category_id,OLD.subcategory_id,OLD.outlet_id) IS NOT DISTINCT FROM
    (NEW.category_id,NEW.subcategory_id,NEW.outlet_id) THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT FROM public.menu_categories WHERE id=NEW.category_id AND parent_id IS NULL
    AND (outlet_id IS NULL OR outlet_id=NEW.outlet_id)) THEN RAISE EXCEPTION 'Invalid dish category'; END IF;
  IF NEW.subcategory_id IS NOT NULL AND NOT EXISTS (
    SELECT FROM public.menu_categories WHERE id=NEW.subcategory_id AND parent_id=NEW.category_id
      AND outlet_id=NEW.outlet_id
  ) THEN RAISE EXCEPTION 'Invalid dish subcategory'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS check_dish_group ON public.menu_items;
CREATE TRIGGER check_dish_group BEFORE INSERT OR UPDATE OF category_id,subcategory_id,outlet_id ON public.menu_items
  FOR EACH ROW EXECUTE FUNCTION public.check_dish_group();

-- Public menu photos only. Owner uploads go into the authenticated outlet's folder.
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
    VALUES ('menu-photos','menu-photos',true,3145728,ARRAY['image/jpeg','image/png','image/webp'])
    ON CONFLICT (id) DO NOTHING;
    DROP POLICY IF EXISTS menu_photo_insert ON storage.objects;
    CREATE POLICY menu_photo_insert ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id='menu-photos' AND public.session_verified() AND public.operator_role()='owner'
        AND split_part(name,'/',1)=public.auth_user_outlet_id());
  END IF;
END $$;
NOTIFY pgrst, 'reload schema';


-- NULL means no portion limit. The manual menu switch remains independent.
ALTER TABLE public.menu_items ADD COLUMN IF NOT EXISTS stock_quantity integer
  CHECK (stock_quantity IS NULL OR stock_quantity >= 0);
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS portions_reserved integer
  NOT NULL DEFAULT 0 CHECK (portions_reserved >= 0);

CREATE OR REPLACE FUNCTION public.reserve_menu_portions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE restaurant text; remaining integer; enabled boolean;
BEGIN
  NEW.portions_reserved := 0;
  IF NEW.menu_item_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.quantity <= 0 THEN RAISE EXCEPTION 'Invalid dish quantity'; END IF;
  SELECT outlet_id INTO STRICT restaurant FROM public.orders WHERE id=NEW.order_id;
  SELECT stock_quantity,available INTO remaining,enabled FROM public.menu_items
    WHERE id=NEW.menu_item_id AND outlet_id=restaurant FOR UPDATE;
  IF NOT FOUND OR NOT enabled THEN RAISE EXCEPTION 'Dish disabled or unavailable'; END IF;
  IF remaining IS NOT NULL THEN
    IF remaining < NEW.quantity THEN RAISE EXCEPTION 'Insufficient menu stock'; END IF;
    UPDATE public.menu_items SET stock_quantity=remaining-NEW.quantity
      WHERE id=NEW.menu_item_id AND outlet_id=restaurant;
    NEW.portions_reserved := NEW.quantity;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS reserve_menu_portions ON public.order_items;
CREATE TRIGGER reserve_menu_portions BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.reserve_menu_portions();

-- Only return portions actually reserved. Merged lines follow their current bill.
CREATE OR REPLACE FUNCTION public.restore_menu_portions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE line record;
BEGIN
  FOR line IN SELECT id,menu_item_id,portions_reserved FROM public.order_items
    WHERE order_id=NEW.id AND portions_reserved>0 ORDER BY menu_item_id FOR UPDATE
  LOOP
    UPDATE public.menu_items SET stock_quantity=stock_quantity+line.portions_reserved
      WHERE outlet_id=NEW.outlet_id AND id=line.menu_item_id AND stock_quantity IS NOT NULL;
    UPDATE public.order_items SET portions_reserved=0 WHERE id=line.id;
  END LOOP;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS restore_menu_portions ON public.orders;
CREATE TRIGGER restore_menu_portions AFTER UPDATE OF status ON public.orders
  FOR EACH ROW WHEN (NEW.status='cancelled' AND OLD.status<>'cancelled')
  EXECUTE FUNCTION public.restore_menu_portions();

NOTIFY pgrst, 'reload schema';

-- Only owner-created requests can authorize a change. Preserve the original message.
CREATE OR REPLACE FUNCTION public.guard_brand_request() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='UPDATE' AND OLD.category IS DISTINCT FROM NEW.category THEN
   RAISE EXCEPTION 'Protected ticket category';
 END IF;
 IF NEW.category NOT IN ('Website theme','Website logo','Website theme and logo') THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' THEN
   IF public.auth_user_role() IS DISTINCT FROM 'owner' OR NEW.outlet_id IS DISTINCT FROM public.auth_user_outlet_id()
      OR NEW.status<>'Open' OR jsonb_typeof(NEW.messages)<>'array'
      OR coalesce(btrim(NEW.messages->0->>'text'),'')='' THEN RAISE EXCEPTION 'Owner request required'; END IF;
 ELSIF NEW.outlet_id IS DISTINCT FROM OLD.outlet_id OR NEW.id<>OLD.id OR
       NEW.messages->0 IS DISTINCT FROM OLD.messages->0 OR
       (OLD.status='Resolved' AND NEW.status<>'Resolved') OR
       (current_user='authenticated' AND public.auth_user_role()='owner' AND NEW.status<>OLD.status) THEN
   RAISE EXCEPTION 'Protected branding request';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_brand_request ON public.support_tickets;
CREATE TRIGGER guard_brand_request BEFORE INSERT OR UPDATE ON public.support_tickets
 FOR EACH ROW EXECUTE FUNCTION public.guard_brand_request();

-- Normal settings writes cannot replace branding, including stale browser forms.
CREATE OR REPLACE FUNCTION public.guard_site_branding() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF current_user='authenticated' THEN
   IF jsonb_typeof(NEW.website_config)<>'object' OR NEW.theme IS DISTINCT FROM OLD.theme OR
      (NEW.website_config ? 'template' AND NEW.website_config->'template' IS DISTINCT FROM OLD.website_config->'template') OR
      (NEW.website_config ? 'logoUrl' AND NEW.website_config->'logoUrl' IS DISTINCT FROM OLD.website_config->'logoUrl') THEN
     RAISE EXCEPTION 'Protected branding. Use a website change request';
   END IF;
   NEW.website_config := NEW.website_config || (OLD.website_config - ARRAY(
     SELECT k FROM jsonb_object_keys(OLD.website_config) k WHERE k NOT IN ('template','logoUrl')
   ));
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_site_branding ON public.brand_outlets;
CREATE TRIGGER guard_site_branding BEFORE UPDATE OF website_config,theme ON public.brand_outlets
 FOR EACH ROW EXECUTE FUNCTION public.guard_site_branding();

CREATE OR REPLACE FUNCTION public.apply_brand_request(ticket_id text, design text, logo text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t public.support_tickets; patch jsonb:='{}'; change_design boolean; change_logo boolean;
BEGIN
 IF public.session_verified() IS NOT TRUE OR public.auth_user_role() IS DISTINCT FROM 'super_admin'
 THEN RAISE EXCEPTION 'Super admin required'; END IF;
 SELECT * INTO STRICT t FROM public.support_tickets WHERE id=ticket_id AND status IN ('Open','In Progress')
 AND category IN ('Website theme','Website logo','Website theme and logo') FOR UPDATE;
 change_design:=t.category<>'Website logo';
 change_logo:=t.category<>'Website theme';
 IF change_design THEN
   IF design IS NULL OR design NOT IN ('street-bistro','royal-dine','minimal-cafe','midnight-lounge')
     THEN RAISE EXCEPTION 'Choose a website theme'; END IF;
   patch:=patch||jsonb_build_object('template',design);
 END IF;
 IF change_logo THEN
   IF logo IS NULL OR length(logo)>2000100 OR
     (logo<>'' AND logo !~ '^https://[^[:space:]]+$' AND logo !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$')
     THEN RAISE EXCEPTION 'Invalid logo'; END IF;
   patch:=patch||jsonb_build_object('logoUrl',logo);
 END IF;
 UPDATE public.brand_outlets SET website_config=website_config||patch
 WHERE id=t.outlet_id AND (plan IN ('Growth Suite','Enterprise') OR 'Online Storefront'=ANY(addons));
 IF NOT FOUND THEN RAISE EXCEPTION 'Website unavailable for this outlet'; END IF;
 UPDATE public.support_tickets SET status='Resolved',messages=messages||jsonb_build_array(
   jsonb_build_object('sender','Rakvih Support','text',t.category||' updated.','time',to_char(now() AT TIME ZONE 'Asia/Kolkata','DD Mon YYYY HH24:MI "IST"'))
 ) WHERE id=t.id;
END $$;
REVOKE ALL ON FUNCTION public.apply_brand_request(text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_brand_request(text,text,text) TO authenticated;

-- Protect tables assigned to an upcoming or ongoing two-hour reservation.
CREATE OR REPLACE FUNCTION public.guard_reserved_table() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM 1 FROM public.brand_outlets WHERE id=OLD.outlet_id FOR UPDATE;
 IF EXISTS(SELECT FROM public.table_reservations r WHERE r.outlet_id=OLD.outlet_id
   AND r.assigned_table_id=OLD.id AND r.status<>'cancelled'
   AND (r.starts_at IS NULL OR r.starts_at+interval '2 hours'>now())
   AND (TG_OP='DELETE' OR r.party_size>NEW.seats OR
     (r.seating_preference<>'Any' AND r.seating_preference<>NEW.section)))
 THEN RAISE EXCEPTION 'This table has a reservation. Update the reservation first.'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_reserved_table ON public.dining_tables;
CREATE TRIGGER guard_reserved_table BEFORE DELETE OR UPDATE OF seats,section ON public.dining_tables
 FOR EACH ROW EXECUTE FUNCTION public.guard_reserved_table();
NOTIFY pgrst,'reload schema';
COMMIT;
