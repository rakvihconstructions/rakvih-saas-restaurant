BEGIN;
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
