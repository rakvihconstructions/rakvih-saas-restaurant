-- Apply after the CMS, enquiry and owner workspace migrations.
begin;
alter table public.user_profiles drop constraint if exists user_profiles_role_check;
alter table public.user_profiles add constraint user_profiles_role_check
 check (role in ('super_admin','sub_admin','owner','staff'));
-- The old creation endpoint always set a title on delegated accounts.
do $$ begin
 if exists(select 1 from public.user_profiles where role='super_admin' and active)
 and not exists(select 1 from public.user_profiles where role='super_admin' and active and admin_title is null and admin_permissions='[]'::jsonb)
 then raise exception 'Confirm a primary administrator before converting delegated accounts'; end if;
end $$;
update public.user_profiles set role='sub_admin',outlet_id=null
 where role='super_admin' and (admin_title is not null or admin_permissions <> '[]'::jsonb);
alter table public.user_profiles drop constraint if exists delegated_scope;
alter table public.user_profiles add constraint delegated_scope
 check (role <> 'sub_admin' or (outlet_id is null and jsonb_typeof(admin_permissions)='array'));

create or replace function public.delegated(module_name text) returns boolean
 language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.user_profiles where id=auth.uid() and active
 and role='sub_admin' and admin_permissions ? module_name and public.session_verified())
$$;
revoke all on function public.delegated(text) from public,anon;
grant execute on function public.delegated(text) to authenticated;
drop policy if exists delegated_read on public.brand_outlets;
create policy delegated_read on public.brand_outlets for select to authenticated using
 (public.delegated('overview') or public.delegated('sales') or public.delegated('outlets') or public.delegated('themes') or public.delegated('invoices'));
drop policy if exists delegated_read on public.billing_events;
create policy delegated_read on public.billing_events for select to authenticated using (public.delegated('overview'));
drop policy if exists delegated_read on public.demo_leads;
create policy delegated_read on public.demo_leads for select to authenticated using (public.delegated('sales'));
drop policy if exists delegated_read on public.support_tickets;
create policy delegated_read on public.support_tickets for select to authenticated using
 (public.delegated('tickets') or (public.delegated('themes') and category in ('Website theme','Website logo','Website theme and logo')));
drop policy if exists delegated_reply on public.support_tickets;
create policy delegated_reply on public.support_tickets for update to authenticated using (public.delegated('tickets')) with check (public.delegated('tickets'));
grant all on public.site_settings,public.contact_enquiries to service_role;

create or replace function public.activate_paid_restaurant(lead_id text,owner_id uuid,package text,fee integer,
 modules text[],web_slug text,branch text,payment_ref text,amount integer,cycle_name text)
returns public.brand_outlets language plpgsql set search_path='' as $$
declare b public.brand_outlets;
begin
 if payment_ref is null or length(trim(payment_ref))<12 or amount is null or amount<=0 then raise exception 'Invalid payment'; end if;
 b:=public.activate_restaurant(lead_id,owner_id,package,fee,modules,web_slug,branch);
 update public.brand_outlets set trial_ends_at=null where id=b.id;
 perform public.record_renewal(b.id,payment_ref,amount,cycle_name);
 select * into strict b from public.brand_outlets where id=b.id;
 return b;
end $$;
revoke all on function public.activate_paid_restaurant(text,uuid,text,integer,text[],text,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.activate_paid_restaurant(text,uuid,text,integer,text[],text,text,text,integer,text) to service_role;

create or replace function public.save_outlet_branding(outlet text,patch jsonb,ticket text)
returns jsonb language plpgsql set search_path='' as $$
declare result jsonb;
begin
 if patch is null or patch='{}' or patch-'template'-'logoUrl'<>'{}' then raise exception 'Invalid branding'; end if;
 if ticket is not null then
   update public.support_tickets set status='Resolved',messages=coalesce(messages,'[]')||jsonb_build_array(
    jsonb_build_object('sender','Rakvih Support','text','Branding updated.','time',to_char(now() at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI "IST"')))
   where id=ticket and outlet_id=outlet and status in ('Open','In Progress')
   and category in ('Website theme','Website logo','Website theme and logo')
   and (category='Website theme' or patch ? 'logoUrl')
   and (category='Website logo' or patch ? 'template');
   if not found then raise exception 'Request changed'; end if;
 end if;
 update public.brand_outlets set website_config=coalesce(website_config,'{}')||patch where id=outlet
 and (plan in ('Growth Suite','Enterprise') or 'Online Storefront'=any(addons))
 returning website_config into strict result;
 return result;
end $$;
revoke all on function public.save_outlet_branding(text,jsonb,text) from public,anon,authenticated;
grant execute on function public.save_outlet_branding(text,jsonb,text) to service_role;

create or replace function public.change_outlet_access(outlet text,previous text,next_status text,actor_name text)
returns void language plpgsql set search_path='' as $$
begin
 if next_status not in ('active','suspended','trial') or next_status is null then raise exception 'Invalid status'; end if;
 update public.brand_outlets set status=next_status where id=outlet and status=previous;
 if not found then raise exception 'Outlet changed'; end if;
 insert into public.audit_logs(id,actor,action,target,timestamp_label) values(gen_random_uuid(),actor_name,
 'Outlet access '||previous||' to '||next_status,outlet,to_char(now() at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI "IST"'));
end $$;
revoke all on function public.change_outlet_access(text,text,text,text) from public,anon,authenticated;
grant execute on function public.change_outlet_access(text,text,text,text) to service_role;
CREATE OR REPLACE FUNCTION public.guard_outlet() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE editable text[]:=ARRAY['theme','slug','website_config','hero_image','tagline','gstin','fssai','gst_rate'];
BEGIN
 IF current_user='authenticated' AND public.auth_user_role() IS DISTINCT FROM 'super_admin' THEN
  IF public.delegated('sales') THEN editable:=ARRAY['onboarding_steps'];
  ELSIF OLD.plan='Enterprise' THEN editable:=editable||ARRAY['custom_domain']; END IF;
  IF (to_jsonb(NEW)-editable) IS DISTINCT FROM (to_jsonb(OLD)-editable) THEN RAISE EXCEPTION 'Protected outlet fields'; END IF;
 END IF;
 RETURN NEW;
END $$;
-- Limit delegated edits to the fields used by their module.
drop policy if exists delegated_sales on public.demo_leads;
create policy delegated_sales on public.demo_leads for update to authenticated using (public.delegated('sales'));
drop policy if exists delegated_onboarding on public.brand_outlets;
create policy delegated_onboarding on public.brand_outlets for update to authenticated using (public.delegated('sales'));
create or replace function public.guard_delegated_changes() returns trigger language plpgsql set search_path='' as $$
declare editable text[];
begin
 if current_user='authenticated' and public.auth_user_role()='sub_admin' then
   editable:=case tg_table_name when 'support_tickets' then array['messages','status'] else array['status'] end;
   if (to_jsonb(new)-editable) is distinct from (to_jsonb(old)-editable) then raise exception 'Protected fields'; end if;
 end if;
 return new;
end $$;
drop trigger if exists guard_delegated on public.demo_leads;
create trigger guard_delegated before update on public.demo_leads for each row execute function public.guard_delegated_changes();
drop trigger if exists guard_delegated on public.support_tickets;
create trigger guard_delegated before update on public.support_tickets for each row execute function public.guard_delegated_changes();

-- Compact revision list allows clients to reuse unchanged bills and line items.
alter table public.orders add column if not exists sync_revision uuid not null default gen_random_uuid();
create or replace function public.bump_bill_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='orders' then new.sync_revision:=gen_random_uuid(); return new; end if;
 if tg_op <> 'INSERT' then update public.orders set sync_revision=gen_random_uuid() where id=old.order_id; end if;
 if tg_op='INSERT' or (tg_op='UPDATE' and new.order_id is distinct from old.order_id) then
   update public.orders set sync_revision=gen_random_uuid() where id=new.order_id;
 end if;
 return null;
end $$;
drop trigger if exists zz_bill_revision on public.orders;
create trigger zz_bill_revision before insert or update on public.orders for each row execute function public.bump_bill_revision();
drop trigger if exists item_revision on public.order_items;
create trigger item_revision after insert or update or delete on public.order_items for each row execute function public.bump_bill_revision();
drop trigger if exists refund_revision on public.order_refunds;
create trigger refund_revision after insert or update or delete on public.order_refunds for each row execute function public.bump_bill_revision();
create index if not exists refund_by_bill on public.order_refunds(order_id);

create unique index if not exists outlet_coupon_code on public.coupons(outlet_id,upper(trim(code)));
create or replace function public.adjust_ingredient(item text,delta numeric,reason text default null)
returns numeric language plpgsql security definer set search_path='' as $$
declare ingredient public.inventory_items; event_id text:=gen_random_uuid()::text;
begin
 if not public.session_verified() or public.operator_role() is distinct from 'owner' or delta is null or delta=0
   or round(delta,2)<>delta or (reason is not null and (delta>=0 or trim(reason)='')) then raise exception 'Invalid adjustment'; end if;
 update public.inventory_items set current_stock=current_stock+delta,updated_at=now(),last_updated=to_char(now() at time zone 'Asia/Kolkata','DD Mon HH24:MI')
  where id=item and outlet_id=public.auth_user_outlet_id() and current_stock+delta>=0 returning * into strict ingredient;
 insert into public.stock_movements(outlet_id,inventory_item_id,quantity,source,reference)
 values(ingredient.outlet_id,item,delta,case when reason is null then 'adjustment' else 'wastage' end,event_id);
 if reason is not null then
  insert into public.wastage_logs(id,outlet_id,item_name,quantity,unit,reason,cost_impact,date_label)
   values(event_id,ingredient.outlet_id,ingredient.name,-delta,ingredient.unit,reason,-delta*ingredient.cost_per_unit,ingredient.last_updated);
 end if;
 return ingredient.current_stock;
end $$;
revoke all on function public.adjust_ingredient(text,numeric,text) from public,anon;
grant execute on function public.adjust_ingredient(text,numeric,text) to authenticated;
CREATE OR REPLACE FUNCTION public.redeem_coupon() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE c public.coupons;
BEGIN
 IF NEW.channel='POS' AND left(NEW.discount_label,7)='coupon:' THEN NEW.discount_label:=substr(NEW.discount_label,8);
 ELSIF NEW.channel<>'Storefront' OR coalesce(NEW.discount_label,'')='' THEN RETURN NEW; END IF;
 SELECT * INTO STRICT c FROM public.coupons WHERE outlet_id=NEW.outlet_id AND code=NEW.discount_label FOR UPDATE;
 IF NEW.channel='POS' AND NEW.discount_amount IS DISTINCT FROM
  (case when c.discount_type='percent' then round(NEW.subtotal*c.value/100) else least(c.value,NEW.subtotal) end) THEN RAISE EXCEPTION 'Coupon changed'; END IF;
 IF NOT c.active OR (c.expires_at IS NOT NULL AND c.expires_at<=now()) OR (c.max_uses IS NOT NULL AND c.usage_count>=c.max_uses) OR NEW.subtotal<c.min_order OR
 (c.per_account_limit IS NOT NULL AND (NEW.account_id IS NULL OR (SELECT count(*) FROM public.orders WHERE outlet_id=NEW.outlet_id AND account_id=NEW.account_id AND discount_label=c.code)>=c.per_account_limit)) THEN RAISE EXCEPTION 'Coupon limit reached or coupon expired'; END IF;
 UPDATE public.coupons SET usage_count=usage_count+1 WHERE id=c.id;
 RETURN NEW;
END $$;

notify pgrst,'reload schema';
commit;
