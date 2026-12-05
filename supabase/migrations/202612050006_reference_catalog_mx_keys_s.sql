INSERT INTO public.device_catalog_models (
  brand,
  model,
  category,
  subcategory,
  common_variants,
  aliases
)
VALUES (
  'Logitech',
  'Logitech MX Keys S',
  'Accessories',
  'Keyboard',
  ARRAY['Wired', 'Wireless', 'Bluetooth', 'US layout'],
  ARRAY['logitech mx keys s', 'logitechmxkeyss', 'logitech logitech mx keys s', 'mx keys s']
)
ON CONFLICT (brand, model) DO NOTHING;

INSERT INTO public.model_aliases (alias, brand, model)
SELECT DISTINCT alias, brand, model
FROM public.device_catalog_models
CROSS JOIN LATERAL unnest(aliases) AS alias_values(alias)
WHERE brand = 'Logitech'
  AND model = 'Logitech MX Keys S'
ON CONFLICT (alias, brand) DO NOTHING;
