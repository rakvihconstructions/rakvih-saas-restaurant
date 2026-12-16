-- Keep POS customer visits and spending. Stop awarding loyalty points.
BEGIN;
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
COMMIT;
