BEGIN;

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
COMMIT;
