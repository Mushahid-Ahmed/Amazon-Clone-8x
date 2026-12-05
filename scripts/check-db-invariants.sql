\set ON_ERROR_STOP on
\echo 'TechDrop local database invariants'

DO $$
DECLARE
  violations text;
BEGIN
  SELECT string_agg(format('%I', c.relname), ', ')
  INTO violations
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
    AND NOT c.relrowsecurity;
  IF violations IS NOT NULL THEN
    RAISE EXCEPTION 'Public tables without RLS: %', violations;
  END IF;

  -- listing_image_fingerprints is deliberately service-role-only; browser
  -- roles have no grants and no policies, including no permissive policy.
  SELECT string_agg(format('%I', c.relname), ', ')
  INTO violations
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
    AND c.relname <> 'listing_image_fingerprints'
    AND NOT EXISTS (
      SELECT 1
      FROM pg_catalog.pg_policy p
      WHERE p.polrelid = c.oid
    );
  IF violations IS NOT NULL THEN
    RAISE EXCEPTION 'Public tables without a policy or service-only allowlist entry: %', violations;
  END IF;

  SELECT string_agg(format('%I.%I', n.nspname, p.proname), ', ')
  INTO violations
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prosecdef
    AND NOT EXISTS (
      SELECT 1
      FROM unnest(coalesce(p.proconfig, ARRAY[]::text[])) setting
      WHERE setting LIKE 'search_path=%'
    );
  IF violations IS NOT NULL THEN
    RAISE EXCEPTION 'SECURITY DEFINER functions missing fixed search_path: %', violations;
  END IF;

  SELECT string_agg(format('%I.%I', n.nspname, c.relname), ', ')
  INTO violations
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  JOIN pg_catalog.pg_policy p ON p.polrelid = c.oid
  WHERE n.nspname = 'public'
    AND c.relname IN (
      'profiles', 'seller_profiles', 'listings', 'saved_searches', 'query_events',
      'admin_users', 'reports', 'moderation_actions', 'listing_events',
      'conversations', 'messages', 'listing_image_fingerprints'
    )
    AND regexp_replace(lower(coalesce(p.polqual::text, '')), '[[:space:]()]', '', 'g') = 'true';
  IF violations IS NOT NULL THEN
    RAISE EXCEPTION 'Private-table policies with USING (true): %', violations;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets
    WHERE id = 'listing-uploads'
      AND public = false
      AND file_size_limit = 5242880
      AND allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
  ) THEN
    RAISE EXCEPTION 'listing-uploads must be private and limited to 5 MiB JPEG/PNG/WebP.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets
    WHERE id = 'listing-images'
      AND public = true
      AND file_size_limit = 5242880
      AND allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
  ) THEN
    RAISE EXCEPTION 'listing-images must be public and limited to 5 MiB JPEG/PNG/WebP.';
  END IF;

  IF (SELECT count(*) FROM public.device_catalog_models WHERE category = 'Phones') < 300 THEN
    RAISE EXCEPTION 'Reference catalog must contain at least 300 phone models.';
  END IF;
  IF (SELECT count(*) FROM public.device_catalog_models WHERE category <> 'Phones') < 100 THEN
    RAISE EXCEPTION 'Reference catalog must contain at least 100 non-phone devices.';
  END IF;
END;
$$;

SELECT 'public_tables_with_rls' AS invariant, count(*) AS evidence
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND c.relrowsecurity
UNION ALL
SELECT 'public_tables_with_policies_or_allowlisted', count(*)
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND (
    c.relname = 'listing_image_fingerprints'
    OR EXISTS (SELECT 1 FROM pg_catalog.pg_policy p WHERE p.polrelid = c.oid)
  )
UNION ALL
SELECT 'security_definer_with_search_path', count(*)
FROM pg_catalog.pg_proc p
JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef
  AND EXISTS (
    SELECT 1 FROM unnest(coalesce(p.proconfig, ARRAY[]::text[])) setting
    WHERE setting LIKE 'search_path=%'
  )
UNION ALL
SELECT 'phone_reference_models', count(*)
FROM public.device_catalog_models WHERE category = 'Phones'
UNION ALL
SELECT 'other_reference_models', count(*)
FROM public.device_catalog_models WHERE category <> 'Phones';

SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('listing-uploads', 'listing-images')
ORDER BY id;
