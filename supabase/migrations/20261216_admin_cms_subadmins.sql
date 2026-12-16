-- Platform Website CMS Settings + Sub-Admin Permissions
-- Run this in Supabase SQL Editor.

create table if not exists public.site_settings (
  id text primary key default 'default',
  brand_name text not null default 'Rakvih Software',
  brand_tagline text not null default 'Restaurant SaaS OS',
  logo_url text,
  contact_phone text not null default '+91 98401 23456',
  contact_email text not null default 'support@rakvih.in',
  office_address text not null default 'Bengaluru, Karnataka, India',
  business_hours text not null default 'Mon–Sat · 9:00 AM – 8:00 PM IST',
  hero_slides jsonb not null default '[]'::jsonb,
  home_content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id)
values ('default')
on conflict (id) do nothing;

alter table public.site_settings enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Super admin manages site settings" on public.site_settings;
create policy "Super admin manages site settings"
  on public.site_settings
  for all
  to authenticated
  using (
    exists (
      select 1 from public.user_profiles p
      where p.id = auth.uid() and p.role = 'super_admin' and p.active = true
    )
  )
  with check (
    exists (
      select 1 from public.user_profiles p
      where p.id = auth.uid() and p.role = 'super_admin' and p.active = true
    )
  );

-- Sub-admin role metadata and module permissions on user_profiles
alter table public.user_profiles
  add column if not exists admin_permissions jsonb not null default '[]'::jsonb,
  add column if not exists admin_title text;
