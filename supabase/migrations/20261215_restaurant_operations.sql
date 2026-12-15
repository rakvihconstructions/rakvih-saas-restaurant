BEGIN;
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
COMMIT;
