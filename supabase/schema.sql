-- Picko schema (reference copy). Prefer CLI: npm run db:push / db:reset
-- Canonical migration: supabase/migrations/20260202120000_initial_schema.sql

create extension if not exists "pgcrypto";

create type public.user_role as enum ('vendor', 'customer');
create type public.tryon_status as enum ('pending', 'succeeded', 'failed');

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'customer',
  display_name text,
  fittings_image_url text,
  fittings_updated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'USD',
  image_url text not null,
  product_type text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tryons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  result_image_url text,
  status public.tryon_status not null default 'pending',
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists tryons_user_id_idx on public.tryons (user_id);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.tryons enable row level security;

-- Profiles
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Products
create policy "Anyone can read products"
  on public.products for select
  to anon, authenticated
  using (true);

create policy "Vendors can insert products"
  on public.products for insert
  to authenticated
  with check (
    auth.uid() = vendor_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'vendor'
    )
  );

create policy "Vendors can delete own products"
  on public.products for delete
  to authenticated
  using (auth.uid() = vendor_id);

-- Try-ons
create policy "Users read own tryons"
  on public.tryons for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users insert own tryons"
  on public.tryons for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users update own tryons"
  on public.tryons for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  chosen_role public.user_role;
begin
  chosen_role := coalesce(
    (new.raw_user_meta_data ->> 'role')::public.user_role,
    'customer'
  );
  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    chosen_role,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Storage buckets (run once; ignore if already exist)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('fittings', 'fittings', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('tryon-results', 'tryon-results', true)
on conflict (id) do nothing;

create policy "Public read product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

create policy "Vendors upload product images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Public read fittings"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'fittings');

create policy "Users upload own fittings"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'fittings'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users update own fittings"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'fittings'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Public read tryon results"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'tryon-results');

create policy "Users upload tryon results"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'tryon-results'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
