create extension if not exists pg_trgm with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  phone text,
  phone_verified_at timestamptz,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.seller_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'verified', 'suspended')),
  public_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  brand text not null check (length(trim(brand)) between 1 and 80),
  model text not null check (length(trim(model)) between 1 and 120),
  category text not null check (category in (
    'Phones', 'Laptops', 'Tablets', 'Gaming', 'Cameras', 'Audio',
    'TVs & Monitors', 'PC Components', 'Accessories', 'Wearables',
    'Networking', 'Storage'
  )),
  variant text,
  condition text not null check (condition in ('New', 'Like new', 'Good', 'Fair', 'For parts')),
  price_pkr integer not null check (price_pkr between 1 and 1000000000),
  city text not null check (city in (
    'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad',
    'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Hyderabad'
  )),
  area text not null check (length(trim(area)) between 1 and 100),
  pta_status text not null default 'Not applicable' check (
    pta_status in ('PTA approved', 'Non-PTA', 'Unknown', 'Not applicable')
  ),
  imei_last_four text check (imei_last_four is null or imei_last_four ~ '^[0-9]{4}$'),
  seller_notes text not null default '' check (length(seller_notes) <= 4000),
  images text[] not null check (cardinality(images) between 1 and 8),
  status text not null default 'pending_review' check (
    status in ('draft', 'pending_review', 'active', 'sold', 'removed', 'expired')
  ),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_active_created_idx
  on public.listings (created_at desc) where status = 'active';
create index if not exists listings_seller_created_idx
  on public.listings (seller_id, created_at desc);
create index if not exists listings_brand_model_idx
  on public.listings (lower(brand), lower(model));
create index if not exists listings_search_idx on public.listings using gin (
  to_tsvector('simple', coalesce(brand, '') || ' ' || coalesce(model, '') || ' ' || coalesce(category, '') || ' ' || coalesce(variant, ''))
);

create or replace function public.sync_auth_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, phone, phone_verified_at, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    new.phone,
    new.phone_confirmed_at,
    new.email
  )
  on conflict (id) do update set
    phone = excluded.phone,
    phone_verified_at = excluded.phone_verified_at,
    email = excluded.email,
    updated_at = now();

  insert into public.seller_profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_marketplace_profile on auth.users;
create trigger on_auth_user_marketplace_profile
  after insert or update of phone, phone_confirmed_at, email on auth.users
  for each row execute procedure public.sync_auth_profile();

alter table public.profiles enable row level security;
alter table public.seller_profiles enable row level security;
alter table public.listings enable row level security;

create policy "Profiles are visible to their owner"
  on public.profiles for select to authenticated using (id = (select auth.uid()));
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;
create policy "Users can update their own display name"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and length(trim(display_name)) between 2 and 80);
create policy "Seller profiles are visible to their owner"
  on public.seller_profiles for select to authenticated using (user_id = (select auth.uid()));

create policy "Active listings are public; sellers can read their own"
  on public.listings for select to anon, authenticated
  using (status = 'active' or seller_id = (select auth.uid()));
create policy "Verified phone users can submit their own listings"
  on public.listings for insert to authenticated
  with check (
    seller_id = (select auth.uid())
    and status = 'pending_review'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.phone_verified_at is not null
        and length(trim(p.display_name)) between 2 and 80
    )
    and exists (
      select 1 from public.seller_profiles s
      where s.user_id = (select auth.uid()) and s.status <> 'suspended'
    )
    and not exists (
      select 1 from unnest(images) as image_item(path)
      where image_item.path not like ((select auth.uid())::text || '/%')
    )
    and not exists (
      select 1 from unnest(images) as image_item(path)
      where not exists (
        select 1 from storage.objects o
        where o.bucket_id = 'listing-images' and o.name = image_item.path
      )
    )
  );
create policy "Sellers can edit or remove their own listings"
  on public.listings for update to authenticated
  using (seller_id = (select auth.uid()) and status in ('draft', 'pending_review', 'active'))
  with check (
    seller_id = (select auth.uid())
    and status in ('draft', 'pending_review', 'sold', 'removed')
    and not exists (
      select 1 from unnest(images) as image_item(path)
      where image_item.path not like ((select auth.uid())::text || '/%')
    )
    and not exists (
      select 1 from unnest(images) as image_item(path)
      where not exists (
        select 1 from storage.objects o
        where o.bucket_id = 'listing-images' and o.name = image_item.path
      )
    )
  );
create policy "Sellers can delete their own listings"
  on public.listings for delete to authenticated
  using (seller_id = (select auth.uid()) and status <> 'active');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view listing images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'listing-images');
create policy "Users upload listing images to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.phone_verified_at is not null
    )
  );
create policy "Users remove their own listing images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
