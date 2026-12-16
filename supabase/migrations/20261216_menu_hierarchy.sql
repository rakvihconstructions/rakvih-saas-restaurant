BEGIN;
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
COMMIT;
