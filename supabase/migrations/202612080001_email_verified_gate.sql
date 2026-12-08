-- Email sign-in is the trust gate until SMS delivery exists, so publishing and
-- contacting require a confirmed email instead of a confirmed phone number.

alter table public.profiles add column if not exists email_verified_at timestamptz;

update public.profiles p
set email_verified_at = u.email_confirmed_at
from auth.users u
where u.id = p.id
  and p.email_verified_at is distinct from u.email_confirmed_at;

create or replace function public.sync_auth_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, phone, phone_verified_at, email, email_verified_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    new.phone,
    new.phone_confirmed_at,
    new.email,
    new.email_confirmed_at
  )
  on conflict (id) do update set
    phone = excluded.phone,
    phone_verified_at = excluded.phone_verified_at,
    email = excluded.email,
    email_verified_at = excluded.email_verified_at,
    updated_at = now();

  insert into public.seller_profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_marketplace_profile on auth.users;
create trigger on_auth_user_marketplace_profile
  after insert or update of phone, phone_confirmed_at, email, email_confirmed_at on auth.users
  for each row execute procedure public.sync_auth_profile();

drop policy if exists "Verified phone users can submit their own listings" on public.listings;
drop policy if exists "Verified users can submit their own listings" on public.listings;
create policy "Verified users can submit their own listings"
  on public.listings for insert to authenticated
  with check (
    seller_id = (select auth.uid())
    and status = 'pending_review'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.email_verified_at is not null
        and p.account_status = 'active'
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

drop policy if exists "Active users upload listing images to their own folder" on storage.objects;
create policy "Active users upload listing images to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.email_verified_at is not null
        and p.account_status = 'active'
    )
    and exists (
      select 1 from public.seller_profiles s
      where s.user_id = (select auth.uid()) and s.status <> 'suspended'
    )
  );

create or replace function public.open_listing_conversation(p_listing_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  listing_record record;
  conversation_id uuid;
begin
  if current_user_id is null then raise exception 'Sign in to contact a seller.'; end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = current_user_id
      and p.account_status = 'active'
      and p.email_verified_at is not null
  ) then raise exception 'This account cannot contact sellers.'; end if;

  select l.seller_id, l.title, l.city into listing_record
  from public.listings l
  where l.id = p_listing_id and l.status = 'active';
  if not found then raise exception 'This listing is no longer available.'; end if;
  if listing_record.seller_id = current_user_id then raise exception 'You cannot contact yourself.'; end if;
  if exists (
    select 1 from public.seller_profiles s
    where s.user_id = listing_record.seller_id and s.status = 'suspended'
  ) then raise exception 'This seller is unavailable.'; end if;
  select c.id into conversation_id
  from public.conversations c
  where c.listing_id = p_listing_id and c.buyer_id = current_user_id;
  if found then
    update public.conversations
    set status = 'open', updated_at = now(),
        listing_title = listing_record.title, listing_city = listing_record.city
    where id = conversation_id;
    return conversation_id;
  end if;
  if (
    select count(*) from public.conversations c
    where c.buyer_id = current_user_id and c.created_at > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'Contact limit reached. Try again later.';
  end if;

  insert into public.conversations (listing_id, listing_title, listing_city, buyer_id, seller_id)
  values (p_listing_id, listing_record.title, listing_record.city, current_user_id, listing_record.seller_id)
  on conflict (listing_id, buyer_id) do update
    set updated_at = now(), status = 'open',
        listing_title = excluded.listing_title, listing_city = excluded.listing_city
  returning id into conversation_id;
  return conversation_id;
end;
$$;
revoke all on function public.open_listing_conversation(uuid) from public;
grant execute on function public.open_listing_conversation(uuid) to authenticated;
