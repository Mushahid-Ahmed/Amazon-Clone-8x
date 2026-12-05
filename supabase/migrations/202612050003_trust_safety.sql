alter table public.profiles
  add column if not exists account_status text not null default 'active'
  check (account_status in ('active', 'suspended'));

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_marketplace_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_marketplace_admin() from public;
grant execute on function public.is_marketplace_admin() to authenticated;

alter table public.admin_users enable row level security;
create policy "Admins can see their own admin grant"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.admin_users to authenticated;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete restrict,
  listing_id uuid not null references public.listings(id) on delete restrict,
  reason text not null check (reason in (
    'suspected_scam', 'incorrect_information', 'prohibited_item',
    'counterfeit', 'unsafe_contact', 'other'
  )),
  details text not null default '' check (length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (reporter_id, listing_id)
);
create index if not exists reports_open_created_idx
  on public.reports (created_at desc) where status = 'open';
create index if not exists reports_reporter_created_idx
  on public.reports (reporter_id, created_at desc);

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id) on delete restrict,
  target_type text not null check (target_type in ('listing', 'seller', 'user', 'report')),
  target_id uuid not null,
  action text not null,
  reason text not null check (length(reason) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists moderation_actions_target_idx
  on public.moderation_actions (target_type, target_id, created_at desc);

create table if not exists public.listing_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete restrict,
  event_type text not null,
  previous_status text,
  new_status text,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists listing_events_listing_created_idx
  on public.listing_events (listing_id, created_at desc);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete restrict,
  listing_title text not null,
  listing_city text not null,
  buyer_id uuid not null references auth.users(id) on delete restrict,
  seller_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (buyer_id <> seller_id),
  unique (listing_id, buyer_id)
);
create index if not exists conversations_buyer_updated_idx
  on public.conversations (buyer_id, updated_at desc);
create index if not exists conversations_seller_updated_idx
  on public.conversations (seller_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete restrict,
  sender_id uuid not null references auth.users(id) on delete restrict,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);
create index if not exists messages_sender_created_idx
  on public.messages (sender_id, created_at desc);

alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.listing_events enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "Admins can read reports"
  on public.reports for select to authenticated
  using ((select public.is_marketplace_admin()));
create policy "Admins can read moderation history"
  on public.moderation_actions for select to authenticated
  using ((select public.is_marketplace_admin()));
create policy "Admins can read listing events"
  on public.listing_events for select to authenticated
  using ((select public.is_marketplace_admin()));
create policy "Admins can review all listings"
  on public.listings for select to authenticated
  using ((select public.is_marketplace_admin()));
create policy "Conversation members can read their conversations"
  on public.conversations for select to authenticated
  using (
    (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()))
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.account_status = 'active'
    )
  );
create policy "Conversation members can read messages"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      join public.profiles p on p.id = (select auth.uid())
      where c.id = conversation_id
        and (c.buyer_id = (select auth.uid()) or c.seller_id = (select auth.uid()))
        and p.account_status = 'active'
    )
  );

grant select on public.reports, public.moderation_actions, public.listing_events to authenticated;
grant select on public.conversations, public.messages to authenticated;
revoke insert, update, delete on public.reports, public.moderation_actions,
  public.listing_events, public.conversations, public.messages from anon, authenticated;

drop policy if exists "Users upload listing images to their own folder" on storage.objects;
create policy "Active users upload listing images to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.phone_verified_at is not null
        and p.account_status = 'active'
    )
    and exists (
      select 1 from public.seller_profiles s
      where s.user_id = (select auth.uid()) and s.status <> 'suspended'
    )
  );

drop policy if exists "Verified phone users can submit their own listings" on public.listings;
create policy "Verified phone users can submit their own listings"
  on public.listings for insert to authenticated
  with check (
    seller_id = (select auth.uid())
    and status = 'pending_review'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.phone_verified_at is not null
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

drop policy if exists "Sellers can edit or remove their own listings" on public.listings;
create policy "Sellers can edit or remove their own listings"
  on public.listings for update to authenticated
  using (
    seller_id = (select auth.uid())
    and status in ('draft', 'pending_review', 'active')
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.account_status = 'active'
    )
    and exists (
      select 1 from public.seller_profiles s
      where s.user_id = (select auth.uid()) and s.status <> 'suspended'
    )
  )
  with check (
    seller_id = (select auth.uid())
    and status in ('draft', 'pending_review', 'sold', 'removed')
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.account_status = 'active'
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

create or replace function public.record_listing_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.listing_events (listing_id, event_type, new_status, actor_id)
    values (new.id, 'created', new.status, (select auth.uid()));
  elsif old.status is distinct from new.status then
    insert into public.listing_events (listing_id, event_type, previous_status, new_status, actor_id)
    values (new.id, 'status_changed', old.status, new.status, (select auth.uid()));
    if new.status <> 'active' then
      update public.conversations set status = 'closed', updated_at = now()
      where listing_id = new.id and status = 'open';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists record_listing_event on public.listings;
create trigger record_listing_event
  after insert or update of status on public.listings
  for each row execute function public.record_listing_event();

create or replace function public.submit_listing_report(
  p_listing_id uuid,
  p_reason text,
  p_details text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  report_id uuid;
begin
  if current_user_id is null then raise exception 'Sign in to report a listing.'; end if;
  if p_reason not in ('suspected_scam', 'incorrect_information', 'prohibited_item', 'counterfeit', 'unsafe_contact', 'other') then
    raise exception 'Choose a valid report reason.';
  end if;
  if length(trim(coalesce(p_details, ''))) > 500 then raise exception 'Report details are too long.'; end if;
  if coalesce(p_details, '') ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}'
    or length(regexp_replace(coalesce(p_details, ''), '[^0-9]', '', 'g')) >= 10 then
    raise exception 'Do not include contact or identity numbers in report details.';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = current_user_id and p.account_status = 'active'
  ) then raise exception 'This account cannot submit reports.'; end if;
  if not exists (
    select 1 from public.listings l
    where l.id = p_listing_id and l.status = 'active' and l.seller_id <> current_user_id
  ) then raise exception 'This listing is not available for reporting.'; end if;
  if (
    select count(*) from public.reports r
    where r.reporter_id = current_user_id and r.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'Report limit reached. Try again later.';
  end if;

  insert into public.reports (reporter_id, listing_id, reason, details)
  values (current_user_id, p_listing_id, p_reason, trim(coalesce(p_details, '')))
  returning id into report_id;
  return report_id;
end;
$$;
revoke all on function public.submit_listing_report(uuid, text, text) from public;
grant execute on function public.submit_listing_report(uuid, text, text) to authenticated;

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
      and p.phone_verified_at is not null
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

create or replace function public.send_marketplace_message(
  p_conversation_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  message_id uuid;
  clean_body text := trim(coalesce(p_body, ''));
begin
  if current_user_id is null then raise exception 'Sign in to send a message.'; end if;
  if length(clean_body) not between 1 and 2000 then raise exception 'Messages must be 1–2000 characters.'; end if;
  if clean_body ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}'
    or length(regexp_replace(clean_body, '[^0-9]', '', 'g')) >= 10 then
    raise exception 'Keep phone numbers, email addresses and identity numbers out of chat.';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = current_user_id and p.account_status = 'active'
  ) then raise exception 'This account cannot send messages.'; end if;
  if not exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id
      and c.status = 'open'
      and (c.buyer_id = current_user_id or c.seller_id = current_user_id)
  ) then raise exception 'This conversation is unavailable.'; end if;
  if (
    select count(*) from public.messages m
    where m.sender_id = current_user_id and m.created_at > now() - interval '1 minute'
  ) >= 12 then
    raise exception 'Message limit reached. Try again in a minute.';
  end if;
  if (
    select count(*) from public.messages m
    where m.sender_id = current_user_id and m.created_at > now() - interval '1 day'
  ) >= 100 then
    raise exception 'Daily message limit reached.';
  end if;

  insert into public.messages (conversation_id, sender_id, body)
  values (p_conversation_id, current_user_id, clean_body)
  returning id into message_id;
  update public.conversations set updated_at = now() where id = p_conversation_id;
  return message_id;
end;
$$;
revoke all on function public.send_marketplace_message(uuid, text) from public;
grant execute on function public.send_marketplace_message(uuid, text) to authenticated;

create or replace function public.admin_apply_action(
  p_action text,
  p_target_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  target_type text;
  changed_rows integer;
begin
  if current_user_id is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if length(trim(coalesce(p_reason, ''))) not between 1 and 500 then
    raise exception 'Provide an audit reason between 1 and 500 characters.';
  end if;

  if p_action = 'approve_listing' then
    target_type := 'listing';
    update public.listings
    set status = 'active', expires_at = now() + interval '30 days', updated_at = now()
    where id = p_target_id and status = 'pending_review';
    get diagnostics changed_rows = row_count;
  elsif p_action = 'reject_listing' then
    target_type := 'listing';
    update public.listings
    set status = 'removed', updated_at = now()
    where id = p_target_id and status = 'pending_review';
    get diagnostics changed_rows = row_count;
  elsif p_action = 'verify_seller' then
    target_type := 'seller';
    update public.seller_profiles set status = 'verified', updated_at = now()
    where user_id = p_target_id and status = 'pending';
    get diagnostics changed_rows = row_count;
  elsif p_action = 'suspend_seller' then
    target_type := 'seller';
    update public.seller_profiles set status = 'suspended', updated_at = now()
    where user_id = p_target_id and status <> 'suspended';
    get diagnostics changed_rows = row_count;
    if changed_rows > 0 then
      update public.listings set status = 'removed', updated_at = now()
      where seller_id = p_target_id and status = 'active';
      update public.conversations set status = 'closed', updated_at = now()
      where seller_id = p_target_id and status = 'open';
    end if;
  elsif p_action = 'restore_seller' then
    target_type := 'seller';
    update public.seller_profiles set status = 'pending', updated_at = now()
    where user_id = p_target_id and status = 'suspended';
    get diagnostics changed_rows = row_count;
  elsif p_action = 'ban_user' then
    target_type := 'user';
    update public.profiles set account_status = 'suspended', updated_at = now()
    where id = p_target_id and account_status = 'active';
    get diagnostics changed_rows = row_count;
    if changed_rows > 0 then
      update public.seller_profiles set status = 'suspended', updated_at = now()
      where user_id = p_target_id;
      update public.listings set status = 'removed', updated_at = now()
      where seller_id = p_target_id and status = 'active';
      update public.conversations set status = 'closed', updated_at = now()
      where (buyer_id = p_target_id or seller_id = p_target_id) and status = 'open';
    end if;
  elsif p_action = 'unban_user' then
    target_type := 'user';
    update public.profiles set account_status = 'active', updated_at = now()
    where id = p_target_id and account_status = 'suspended';
    get diagnostics changed_rows = row_count;
    if changed_rows > 0 then
      update public.seller_profiles set status = 'pending', updated_at = now()
      where user_id = p_target_id and status = 'suspended';
    end if;
  elsif p_action in ('resolve_report', 'dismiss_report') then
    target_type := 'report';
    update public.reports
    set status = case when p_action = 'resolve_report' then 'reviewed' else 'dismissed' end,
        reviewed_at = now()
    where id = p_target_id and status = 'open';
    get diagnostics changed_rows = row_count;
  else
    raise exception 'Unsupported moderation action.';
  end if;

  if changed_rows = 0 then raise exception 'The target was not found or is no longer eligible for this action.'; end if;

  insert into public.moderation_actions (actor_id, target_type, target_id, action, reason)
  values (current_user_id, target_type, p_target_id, p_action, trim(p_reason));
  return jsonb_build_object('action', p_action, 'target_type', target_type, 'target_id', p_target_id);
end;
$$;
revoke all on function public.admin_apply_action(text, uuid, text) from public;
grant execute on function public.admin_apply_action(text, uuid, text) to authenticated;

create or replace function public.get_admin_search_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required.';
  end if;
  return jsonb_build_object(
    'searches_24h', (select count(*) from public.query_events where created_at > now() - interval '1 day'),
    'zero_results_24h', (select count(*) from public.query_events where result_count = 0 and created_at > now() - interval '1 day'),
    'top_zero_result_queries', coalesce((
      select jsonb_agg(jsonb_build_object('query', query, 'count', count) order by count desc, query)
      from (
        select normalized_query as query, count(*) as count
        from public.query_events
        where result_count = 0 and created_at > now() - interval '1 day'
        group by normalized_query order by count(*) desc, normalized_query limit 10
      ) top_queries
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.get_admin_search_summary() from public;
grant execute on function public.get_admin_search_summary() to authenticated;

create or replace function public.expire_active_listings()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  expired_count integer;
begin
  update public.listings
  set status = 'expired', updated_at = now()
  where status = 'active' and expires_at is not null and expires_at <= now();
  get diagnostics expired_count = row_count;
  return expired_count;
end;
$$;
revoke all on function public.expire_active_listings() from public, anon, authenticated;
grant execute on function public.expire_active_listings() to service_role;
