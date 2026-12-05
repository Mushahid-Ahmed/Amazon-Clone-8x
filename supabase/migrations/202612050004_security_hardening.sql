alter table public.listings
  drop constraint if exists listings_images_check;
alter table public.listings
  add constraint listings_images_count_check check (cardinality(images) between 1 and 10);
alter table public.listings
  add column if not exists requires_manual_review boolean not null default false;

update public.listings
set expires_at = created_at + interval '30 days'
where status = 'active' and expires_at is null;

create table if not exists public.listing_image_fingerprints (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete cascade,
  storage_path text not null unique,
  perceptual_hash text not null check (perceptual_hash ~ '^[0-9a-f]{16}$'),
  created_at timestamptz not null default now()
);
create index if not exists listing_image_fingerprints_listing_idx
  on public.listing_image_fingerprints (listing_id);
create index if not exists listing_image_fingerprints_owner_created_idx
  on public.listing_image_fingerprints (owner_id, created_at desc);
alter table public.listing_image_fingerprints enable row level security;
revoke all on public.listing_image_fingerprints from public, anon, authenticated;
grant all on public.listing_image_fingerprints to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-uploads',
  'listing-uploads',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.associate_listing_image_fingerprints()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  associated_count integer;
  has_near_duplicate boolean;
begin
  update public.listing_image_fingerprints
  set listing_id = new.id
  where owner_id = new.seller_id
    and storage_path = any(new.images)
    and listing_id is null;
  get diagnostics associated_count = row_count;

  if associated_count <> cardinality(new.images) then
    raise exception 'Every listing photo must be processed and owned by the seller.';
  end if;

  select exists (
    select 1
    from public.listing_image_fingerprints current_image
    join public.listing_image_fingerprints previous_image
      on previous_image.id <> current_image.id
     and previous_image.listing_id is not null
     and previous_image.listing_id <> new.id
    where current_image.listing_id = new.id
      and pg_catalog.bit_count(
        (('x' || current_image.perceptual_hash)::bit(64))
        # (('x' || previous_image.perceptual_hash)::bit(64))
      ) <= 5
  ) into has_near_duplicate;

  if has_near_duplicate then
    update public.listings
    set requires_manual_review = true
    where id = new.id;
  end if;

  return new;
end;
$$;
revoke all on function public.associate_listing_image_fingerprints() from public, anon, authenticated;

drop trigger if exists associate_listing_image_fingerprints on public.listings;
create trigger associate_listing_image_fingerprints
  after insert on public.listings
  for each row execute function public.associate_listing_image_fingerprints();

create or replace function public.reject_moderation_history_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'Moderation history is append-only.';
end;
$$;
revoke all on function public.reject_moderation_history_mutation() from public, anon, authenticated;

drop trigger if exists moderation_actions_append_only on public.moderation_actions;
create trigger moderation_actions_append_only
  before update or delete on public.moderation_actions
  for each row execute function public.reject_moderation_history_mutation();
