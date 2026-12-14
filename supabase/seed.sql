-- ============================================================================
-- DinePulse Restaurant POS Platform — Initial Seed Data
-- Run this in Supabase SQL Editor AFTER running supabase/schema.sql
-- ============================================================================

WITH inserted_brand AS (
  INSERT INTO public.brands (name, owner_email, owner_phone)
  VALUES ('Spice Route Hospitality', 'owner@spiceroute.in', '+91 98450 22110')
  RETURNING id
),
inserted_outlet AS (
  INSERT INTO public.outlets (brand_id, name, slug, custom_domain, city, outlet_type, gstin, fssai_no, plan, status, annual_fee, payment_status, addons)
  SELECT
    id,
    'Koramangala Flagship',
    'spice-route',
    'order.spiceroutekitchen.in',
    'Bengaluru',
    'Fine Dine',
    '29AABCS1429B1Z5',
    '11223344556677',
    'Enterprise',
    'active',
    24000,
    'paid',
    ARRAY['KDS', 'Captain App', 'QR Ordering', 'Online Storefront', 'Swiggy/Zomato Sync', 'Inventory Pro']
  FROM inserted_brand
  RETURNING id
),
cat_starters AS (
  INSERT INTO public.menu_categories (outlet_id, name, icon, sort_order)
  SELECT id, 'Starters & Tandoor', 'Flame', 1 FROM inserted_outlet RETURNING id, outlet_id
),
cat_mains AS (
  INSERT INTO public.menu_categories (outlet_id, name, icon, sort_order)
  SELECT id, 'Signature Curries', 'UtensilsCrossed', 2 FROM inserted_outlet RETURNING id, outlet_id
)
INSERT INTO public.menu_items (
  outlet_id, category_id, name, description, price, price_takeaway, price_swiggy, price_zomato,
  veg_type, station, bestseller, prep_time_mins, recipe_summary
)
SELECT
  cs.outlet_id, cs.id,
  'Smoked Paneer Tikka',
  'Char-grilled cottage cheese marinated in Kashmiri chilli and hung curd.',
  320, 320, 360, 360, 'veg', 'Tandoor', true, 14, '220g Malai Paneer, 40g Hung Curd'
FROM cat_starters cs
UNION ALL
SELECT
  cm.outlet_id, cm.id,
  'Old Delhi Butter Chicken',
  'Tandoor-roasted chicken simmered in velvety tomato makhani gravy.',
  440, 440, 495, 495, 'non-veg', 'Main Kitchen', true, 15, '250g Tandoori Chicken, 180ml Makhani Base'
FROM cat_mains cm;

-- Sample Dining Tables
INSERT INTO public.dining_tables (outlet_id, table_number, section, seats, status)
SELECT id, t.num, t.sec, t.seats, 'free'
FROM public.outlets,
(VALUES
  ('T-01', 'Main Hall', 4),
  ('T-02', 'Main Hall', 2),
  ('T-03', 'Main Hall', 4),
  ('T-04', 'AC Lounge', 6),
  ('T-05', 'Rooftop Patio', 4)
) AS t(num, sec, seats)
WHERE name = 'Koramangala Flagship'
LIMIT 5;

-- Sample Promo Coupons
INSERT INTO public.coupons (outlet_id, code, description, discount_type, value, min_order, active)
SELECT id, 'WELCOME10', '10% off on orders above ₹500', 'percent', 10, 500, true
FROM public.outlets WHERE name = 'Koramangala Flagship' LIMIT 1;

INSERT INTO public.coupons (outlet_id, code, description, discount_type, value, min_order, active)
SELECT id, 'DIRECT20', '20% off on direct Online Storefront orders', 'percent', 20, 600, true
FROM public.outlets WHERE name = 'Koramangala Flagship' LIMIT 1;
