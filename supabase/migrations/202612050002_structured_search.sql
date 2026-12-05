alter table public.listings add column if not exists subcategory text;

update public.listings
set subcategory = case category
  when 'Phones' then 'Smartphone'
  when 'Laptops' then 'Laptop'
  when 'Tablets' then 'Tablet'
  when 'Gaming' then 'Console'
  when 'Cameras' then 'Camera'
  when 'Audio' then 'Headphones'
  when 'TVs & Monitors' then 'Monitor'
  when 'PC Components' then 'Processor'
  when 'Accessories' then 'Other'
  when 'Wearables' then 'Smartwatch'
  when 'Networking' then 'Router'
  when 'Storage' then 'SSD'
end
where subcategory is null;

alter table public.listings alter column subcategory set not null;
alter table public.listings
  add constraint listings_category_subcategory_check check (
    (category = 'Phones' and subcategory in ('Smartphone', 'Feature phone'))
    or (category = 'Laptops' and subcategory = 'Laptop')
    or (category = 'Tablets' and subcategory = 'Tablet')
    or (category = 'Gaming' and subcategory in ('Console', 'Controller', 'Game'))
    or (category = 'Cameras' and subcategory in ('Camera', 'Lens'))
    or (category = 'Audio' and subcategory in ('Headphones', 'Earbuds', 'Speakers', 'Microphone'))
    or (category = 'TVs & Monitors' and subcategory in ('Monitor', 'Television'))
    or (category = 'PC Components' and subcategory in ('Graphics card', 'Processor', 'Memory', 'Motherboard', 'Power supply', 'PC case', 'Cooling'))
    or (category = 'Accessories' and subcategory in ('Keyboard', 'Mouse', 'Dock', 'Charger', 'Cable', 'Stand', 'Phone case', 'Other'))
    or (category = 'Wearables' and subcategory in ('Smartwatch', 'Fitness band'))
    or (category = 'Networking' and subcategory in ('Router', 'Switch', 'Access point', 'Network adapter'))
    or (category = 'Storage' and subcategory in ('SSD', 'HDD', 'USB drive', 'Memory card'))
  );

create or replace function public.set_canonical_listing_title()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  canonical_brand text;
  canonical_model text;
begin
  select ba.brand into canonical_brand
  from public.brand_aliases ba
  where ba.alias = lower(trim(new.brand))
  limit 1;
  if canonical_brand is not null then new.brand = canonical_brand; end if;

  select ma.model into canonical_model
  from public.model_aliases ma
  where ma.brand = new.brand and ma.alias = lower(trim(new.model))
  limit 1;
  if canonical_model is not null then new.model = canonical_model; end if;

  new.title = concat_ws(' ',
    nullif(trim(new.brand), ''),
    nullif(trim(new.model), ''),
    nullif(trim(new.variant), '')
  );
  return new;
end;
$$;

drop trigger if exists set_canonical_listing_title on public.listings;
create trigger set_canonical_listing_title
  before insert or update of brand, model, variant on public.listings
  for each row execute function public.set_canonical_listing_title();

create table if not exists public.brand_aliases (
  alias text primary key,
  brand text not null
);

create table if not exists public.model_aliases (
  alias text not null,
  brand text not null,
  model text not null,
  primary key (alias, brand)
);

create table if not exists public.category_aliases (
  alias text primary key,
  category text not null check (category in (
    'Phones', 'Laptops', 'Tablets', 'Gaming', 'Cameras', 'Audio',
    'TVs & Monitors', 'PC Components', 'Accessories', 'Wearables',
    'Networking', 'Storage'
  ))
);

create table if not exists public.subcategory_aliases (
  alias text primary key,
  category text not null,
  subcategory text not null
);

create table if not exists public.city_aliases (
  alias text primary key,
  city text not null check (city in (
    'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad',
    'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Hyderabad'
  ))
);

insert into public.brand_aliases (alias, brand) values
  ('apple', 'Apple'), ('iphone', 'Apple'),
  ('samsung', 'Samsung'), ('sam sung', 'Samsung'),
  ('motorola', 'Motorola'), ('motorolla', 'Motorola'), ('moto', 'Motorola'),
  ('xiaomi', 'Xiaomi'), ('mi', 'Xiaomi'),
  ('redmi', 'Redmi'), ('poco', 'Poco'),
  ('oppo', 'Oppo'), ('vivo', 'Vivo'), ('realme', 'Realme'),
  ('oneplus', 'OnePlus'), ('google', 'Google'), ('pixel', 'Google'),
  ('huawei', 'Huawei'), ('lenovo', 'Lenovo'), ('thinkpad', 'Lenovo'),
  ('dell', 'Dell'), ('hp', 'HP'), ('hewlett packard', 'HP'),
  ('asus', 'ASUS'), ('acer', 'Acer'), ('msi', 'MSI'),
  ('logitech', 'Logitech'), ('logi', 'Logitech'),
  ('razer', 'Razer'), ('corsair', 'Corsair'), ('keychron', 'Keychron')
on conflict (alias) do nothing;

insert into public.model_aliases (alias, brand, model) values
  ('edge 2022', 'Motorola', 'Edge 2022'),
  ('motorola edge 2022', 'Motorola', 'Edge 2022'),
  ('moto edge 2022', 'Motorola', 'Edge 2022'),
  ('iphone 13', 'Apple', 'iPhone 13'),
  ('iphone 13 pro', 'Apple', 'iPhone 13 Pro'),
  ('galaxy s23', 'Samsung', 'Galaxy S23'),
  ('samsung galaxy s23', 'Samsung', 'Galaxy S23'),
  ('galaxy s23 ultra', 'Samsung', 'Galaxy S23 Ultra'),
  ('mx keys', 'Logitech', 'MX Keys'),
  ('logitech mx keys', 'Logitech', 'MX Keys'),
  ('mx keys mini', 'Logitech', 'MX Keys Mini'),
  ('logitech mx keys mini', 'Logitech', 'MX Keys Mini'),
  ('k380', 'Logitech', 'K380'),
  ('logitech k380', 'Logitech', 'K380')
on conflict (alias, brand) do nothing;

insert into public.category_aliases (alias, category) values
  ('phone', 'Phones'), ('phones', 'Phones'), ('mobile', 'Phones'), ('mobiles', 'Phones'),
  ('laptop', 'Laptops'), ('laptops', 'Laptops'), ('notebook', 'Laptops'),
  ('tablet', 'Tablets'), ('tablets', 'Tablets'),
  ('console', 'Gaming'), ('gaming', 'Gaming'), ('game console', 'Gaming'),
  ('camera', 'Cameras'), ('cameras', 'Cameras'),
  ('headphones', 'Audio'), ('earbuds', 'Audio'), ('speakers', 'Audio'), ('audio', 'Audio'),
  ('monitor', 'TVs & Monitors'), ('monitors', 'TVs & Monitors'), ('tv', 'TVs & Monitors'),
  ('gpu', 'PC Components'), ('graphics card', 'PC Components'), ('pc components', 'PC Components'),
  ('accessory', 'Accessories'), ('accessories', 'Accessories'),
  ('wearable', 'Wearables'), ('smartwatch', 'Wearables'), ('watch', 'Wearables'),
  ('router', 'Networking'), ('networking', 'Networking'),
  ('storage', 'Storage'), ('ssd', 'Storage'), ('hard drive', 'Storage'),
  ('موبائل', 'Phones'), ('فون', 'Phones'), ('لیپ ٹاپ', 'Laptops'),
  ('کی بورڈ', 'Accessories')
on conflict (alias) do nothing;

insert into public.subcategory_aliases (alias, category, subcategory) values
  ('smartphone', 'Phones', 'Smartphone'), ('smartphones', 'Phones', 'Smartphone'),
  ('feature phone', 'Phones', 'Feature phone'), ('keyboard', 'Accessories', 'Keyboard'),
  ('keyboards', 'Accessories', 'Keyboard'), ('mechanical keyboard', 'Accessories', 'Keyboard'),
  ('mouse', 'Accessories', 'Mouse'), ('mice', 'Accessories', 'Mouse'),
  ('headset', 'Audio', 'Headphones'), ('headphones', 'Audio', 'Headphones'),
  ('earphone', 'Audio', 'Earbuds'), ('earphones', 'Audio', 'Earbuds'),
  ('کی بورڈ', 'Accessories', 'Keyboard')
on conflict (alias) do nothing;

insert into public.city_aliases (alias, city) values
  ('karachi', 'Karachi'), ('khi', 'Karachi'), ('کراچی', 'Karachi'),
  ('lahore', 'Lahore'), ('lhr', 'Lahore'), ('لاہور', 'Lahore'),
  ('islamabad', 'Islamabad'), ('isb', 'Islamabad'), ('اسلام آباد', 'Islamabad'),
  ('rawalpindi', 'Rawalpindi'), ('pindi', 'Rawalpindi'), ('rwp', 'Rawalpindi'), ('راولپنڈی', 'Rawalpindi'),
  ('faisalabad', 'Faisalabad'), ('fsd', 'Faisalabad'),
  ('multan', 'Multan'), ('peshawar', 'Peshawar'), ('quetta', 'Quetta'),
  ('sialkot', 'Sialkot'), ('hyderabad', 'Hyderabad')
on conflict (alias) do nothing;

create index if not exists brand_aliases_brand_idx on public.brand_aliases (brand);
create index if not exists model_aliases_canonical_idx on public.model_aliases (brand, model);
create index if not exists listings_subcategory_created_idx
  on public.listings (subcategory, created_at desc) where status = 'active';
create index if not exists listings_model_trgm_idx
  on public.listings using gin (lower(model) extensions.gin_trgm_ops);

alter table public.brand_aliases enable row level security;
alter table public.model_aliases enable row level security;
alter table public.category_aliases enable row level security;
alter table public.subcategory_aliases enable row level security;
alter table public.city_aliases enable row level security;

create policy "Search aliases are public"
  on public.brand_aliases for select to anon, authenticated using (true);
create policy "Model aliases are public"
  on public.model_aliases for select to anon, authenticated using (true);
create policy "Category aliases are public"
  on public.category_aliases for select to anon, authenticated using (true);
create policy "Subcategory aliases are public"
  on public.subcategory_aliases for select to anon, authenticated using (true);
create policy "City aliases are public"
  on public.city_aliases for select to anon, authenticated using (true);
grant select on public.brand_aliases, public.model_aliases, public.category_aliases,
  public.subcategory_aliases, public.city_aliases to anon, authenticated;

create or replace function public.get_search_aliases()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'brands', coalesce((
      select jsonb_agg(jsonb_build_object('alias', alias, 'brand', brand) order by alias)
      from public.brand_aliases
    ), '[]'::jsonb),
    'models', coalesce((
      select jsonb_agg(jsonb_build_object('alias', alias, 'brand', brand, 'model', model) order by alias, brand)
      from public.model_aliases
    ), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('alias', alias, 'category', category) order by alias)
      from public.category_aliases
    ), '[]'::jsonb),
    'subcategories', coalesce((
      select jsonb_agg(jsonb_build_object('alias', alias, 'category', category, 'subcategory', subcategory) order by alias)
      from public.subcategory_aliases
    ), '[]'::jsonb),
    'cities', coalesce((
      select jsonb_agg(jsonb_build_object('alias', alias, 'city', city) order by alias)
      from public.city_aliases
    ), '[]'::jsonb)
  );
$$;
revoke all on function public.get_search_aliases() from public;
grant execute on function public.get_search_aliases() to anon, authenticated;

alter table public.listings
  add column if not exists search_document tsvector
  generated always as (
    to_tsvector('english'::regconfig,
      coalesce(brand, '') || ' ' || coalesce(model, '') || ' ' ||
      coalesce(category, '') || ' ' || coalesce(subcategory, '') || ' ' ||
      coalesce(variant, '')
    )
  ) stored;
drop index if exists public.listings_search_idx;
create index if not exists listings_search_document_idx
  on public.listings using gin (search_document) where status = 'active';

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  normalized_query text not null check (length(normalized_query) between 1 and 200),
  filter_hash text not null check (length(filter_hash) = 64),
  filters jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, normalized_query, filter_hash)
);

create table if not exists public.query_events (
  id uuid primary key default gen_random_uuid(),
  normalized_query text not null check (length(normalized_query) between 1 and 200),
  filters jsonb not null default '{}'::jsonb,
  result_count integer not null check (result_count >= 0),
  created_at timestamptz not null default now()
);
create index if not exists query_events_created_zero_idx
  on public.query_events (created_at desc) where result_count = 0;

alter table public.saved_searches enable row level security;
alter table public.query_events enable row level security;

create policy "Users manage their saved searches"
  on public.saved_searches for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Anyone can record minimized search events"
  on public.query_events for insert to anon, authenticated
  with check (length(normalized_query) between 1 and 200);

grant select, insert, update, delete on public.saved_searches to authenticated;
grant insert (normalized_query, filters, result_count) on public.query_events to anon, authenticated;

create or replace function public.search_active_listings(
  p_search_text text default null,
  p_brand text default null,
  p_model text default null,
  p_category text default null,
  p_subcategory text default null,
  p_variant_terms text[] default null,
  p_pta_status text default null,
  p_city text default null,
  p_area text default null,
  p_min_price integer default null,
  p_max_price integer default null,
  p_brand_conflict boolean default false,
  p_limit integer default 48,
  p_offset integer default 0
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with input_valid as materialized (
    select
      coalesce(length(p_search_text), 0) <= 200
      and coalesce(length(p_brand), 0) <= 80
      and coalesce(length(p_model), 0) <= 120
      and coalesce(length(p_category), 0) <= 40
      and coalesce(length(p_subcategory), 0) <= 40
      and coalesce(length(p_area), 0) <= 100
      and coalesce(length(p_city), 0) <= 100
      and coalesce(length(p_pta_status), 0) <= 40
      and coalesce(cardinality(p_variant_terms), 0) <= 8
      and not exists (
        select 1 from unnest(coalesce(p_variant_terms, array[]::text[])) as term(value)
        where value is null or length(value) > 40
      )
      and (p_min_price is null or p_min_price >= 0)
      and (p_max_price is null or p_max_price >= 0)
      and (p_min_price is null or p_max_price is null or p_min_price <= p_max_price)
      and (p_limit is null or p_limit between 1 and 48)
      and (p_offset is null or p_offset between 0 and 50000) as valid
  ),
  exact_model as (
    select case
      when (select valid from input_valid) and p_model is not null and p_brand is not null then exists (
        select 1
        from public.listings exact_listing
        where exact_listing.status = 'active'
          and (
            lower(exact_listing.brand) = lower(p_brand)
            or exists (
              select 1 from public.brand_aliases ba
              where ba.brand = p_brand and ba.alias = lower(exact_listing.brand)
            )
          )
          and (
            lower(exact_listing.model) = lower(p_model)
            or exists (
              select 1 from public.model_aliases ma
              where ma.brand = p_brand
                and ma.model = p_model
                and ma.alias = lower(exact_listing.model)
            )
          )
      )
      else false
    end as has_exact
  ),
  filtered as (
    select l.*
    from public.listings l
    cross join exact_model em
    cross join input_valid iv
    where case when iv.valid then
      l.status = 'active'
      and not p_brand_conflict
      and (
        p_brand is null
        or lower(l.brand) = lower(p_brand)
        or exists (
          select 1 from public.brand_aliases ba
          where ba.brand = p_brand and ba.alias = lower(l.brand)
        )
      )
      and (
        p_model is null
        or lower(l.model) = lower(p_model)
        or exists (
          select 1 from public.model_aliases ma
          where ma.brand = coalesce(p_brand, ma.brand)
            and ma.model = p_model
            and ma.alias = lower(l.model)
        )
        or (
          p_brand is not null
          and not em.has_exact
          and lower(l.model) operator(extensions.%) lower(p_model)
          and extensions.word_similarity(lower(p_model), lower(l.model)) >= 0.55
        )
      )
      and (p_category is null or l.category = p_category)
      and (p_subcategory is null or l.subcategory = p_subcategory)
      and (
        coalesce(cardinality(p_variant_terms), 0) = 0
        or (
          select bool_and(
            position(
              regexp_replace(lower(term), '[^a-z0-9]', '', 'g')
              in regexp_replace(lower(coalesce(l.variant, '')), '[^a-z0-9]', '', 'g')
            ) > 0
          )
          from unnest(p_variant_terms) as terms(term)
        )
      )
      and (p_pta_status is null or l.pta_status = p_pta_status)
      and (
        p_city is null
        or l.city = p_city
        or exists (
          select 1 from public.city_aliases ca
          where ca.city = p_city and ca.alias = lower(l.city)
        )
      )
      and (p_area is null or position(lower(p_area) in lower(l.area)) > 0)
      and (p_min_price is null or l.price_pkr >= p_min_price)
      and (p_max_price is null or l.price_pkr <= p_max_price)
      and (
        nullif(trim(p_search_text), '') is null
        or l.search_document @@ websearch_to_tsquery('english'::regconfig, p_search_text)
        or (
          p_brand is not null
          and p_model is null
          and lower(l.model) operator(extensions.%) lower(p_search_text)
          and extensions.word_similarity(lower(p_search_text), lower(l.model)) >= 0.45
        )
      )
      else false
    end
  ),
  ranked as (
    select f.*,
      case
        when nullif(trim(p_search_text), '') is null then 0::real
        else ts_rank_cd(f.search_document, websearch_to_tsquery('english'::regconfig, p_search_text))
      end as search_rank
    from filtered f
  ),
  page as (
    select r.*
    from ranked r
    order by r.search_rank desc, r.created_at desc
    limit least(greatest(coalesce(p_limit, 48), 1), 48)
    offset least(greatest(coalesce(p_offset, 0), 0), 50000)
  )
  select jsonb_build_object(
    'total_count', (select count(*) from filtered),
    'listings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'title', p.title,
        'brand', p.brand,
        'model', p.model,
        'category', p.category,
        'subcategory', p.subcategory,
        'variant', p.variant,
        'condition', p.condition,
        'price_pkr', p.price_pkr,
        'city', p.city,
        'area', p.area,
        'pta_status', p.pta_status,
        'images', p.images,
        'status', p.status,
        'created_at', p.created_at
      ) order by p.search_rank desc, p.created_at desc)
      from page p
    ), '[]'::jsonb),
    'facets', jsonb_build_object(
      'brands', coalesce((
        select jsonb_agg(jsonb_build_object('value', facet.brand, 'count', facet.count) order by facet.count desc, facet.brand)
        from (select brand, count(*) as count from filtered group by brand) facet
      ), '[]'::jsonb),
      'categories', coalesce((
        select jsonb_agg(jsonb_build_object('value', facet.category, 'count', facet.count) order by facet.count desc, facet.category)
        from (select category, count(*) as count from filtered group by category) facet
      ), '[]'::jsonb),
      'subcategories', coalesce((
        select jsonb_agg(jsonb_build_object('value', facet.subcategory, 'count', facet.count) order by facet.count desc, facet.subcategory)
        from (select subcategory, count(*) as count from filtered group by subcategory) facet
      ), '[]'::jsonb),
      'cities', coalesce((
        select jsonb_agg(jsonb_build_object('value', facet.city, 'count', facet.count) order by facet.count desc, facet.city)
        from (select city, count(*) as count from filtered group by city) facet
      ), '[]'::jsonb),
      'pta_statuses', coalesce((
        select jsonb_agg(jsonb_build_object('value', facet.pta_status, 'count', facet.count) order by facet.count desc, facet.pta_status)
        from (select pta_status, count(*) as count from filtered group by pta_status) facet
      ), '[]'::jsonb)
    )
  );
$$;

revoke all on function public.search_active_listings(
  text, text, text, text, text, text[], text, text, text, integer, integer, boolean, integer, integer
) from public;
grant execute on function public.search_active_listings(
  text, text, text, text, text, text[], text, text, text, integer, integer, boolean, integer, integer
) to anon, authenticated;
