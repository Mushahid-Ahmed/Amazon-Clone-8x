CREATE TABLE public.device_catalog_models (
  brand text NOT NULL,
  model text NOT NULL,
  category text NOT NULL CHECK (category IN ('Phones', 'Laptops', 'Gaming', 'Accessories')),
  subcategory text NOT NULL,
  common_variants text[] NOT NULL DEFAULT ARRAY[]::text[],
  aliases text[] NOT NULL DEFAULT ARRAY[]::text[],
  PRIMARY KEY (brand, model),
  CHECK (cardinality(common_variants) > 0),
  CHECK (cardinality(aliases) > 0)
);

ALTER TABLE public.device_catalog_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Device catalog reference data is public"
  ON public.device_catalog_models FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.device_catalog_models TO anon, authenticated;

WITH catalog_seed(brand, category, subcategory, model_names, variants) AS (
  VALUES
  ('Apple', 'Phones', 'Smartphone',
    'iPhone 6|iPhone 6 Plus|iPhone 6s|iPhone 6s Plus|iPhone SE (1st generation)|iPhone 7|iPhone 7 Plus|iPhone 8|iPhone 8 Plus|iPhone X|iPhone XR|iPhone XS|iPhone XS Max|iPhone 11|iPhone 11 Pro|iPhone 11 Pro Max|iPhone SE (2nd generation)|iPhone 12 mini|iPhone 12|iPhone 12 Pro|iPhone 12 Pro Max|iPhone 13 mini|iPhone 13|iPhone 13 Pro|iPhone 13 Pro Max|iPhone SE (3rd generation)|iPhone 14|iPhone 14 Plus|iPhone 14 Pro|iPhone 14 Pro Max|iPhone 15|iPhone 15 Plus|iPhone 15 Pro|iPhone 15 Pro Max|iPhone 16|iPhone 16 Plus|iPhone 16 Pro|iPhone 16 Pro Max|iPhone 16e|iPhone 17|iPhone 17 Pro|iPhone 17 Pro Max',
    ARRAY['64 GB', '128 GB', '256 GB', '512 GB', '1 TB']),
  ('Samsung', 'Phones', 'Smartphone',
    'Galaxy S8|Galaxy S8+|Galaxy S8 Active|Galaxy S9|Galaxy S9+|Galaxy S10e|Galaxy S10|Galaxy S10+|Galaxy S10 5G|Galaxy S10 Lite|Galaxy S20|Galaxy S20+|Galaxy S20 Ultra|Galaxy S20 FE|Galaxy S20 FE 5G|Galaxy S21|Galaxy S21+|Galaxy S21 Ultra|Galaxy S21 FE|Galaxy S22|Galaxy S22+|Galaxy S22 Ultra|Galaxy S23|Galaxy S23+|Galaxy S23 Ultra|Galaxy S23 FE|Galaxy S24|Galaxy S24+|Galaxy S24 Ultra|Galaxy S24 FE|Galaxy S25|Galaxy S25+|Galaxy S25 Ultra|Galaxy S25 Edge|Galaxy S25 FE',
    ARRAY['128 GB', '256 GB', '512 GB', '1 TB']),
  ('Samsung', 'Phones', 'Smartphone',
    'Galaxy A01|Galaxy A02|Galaxy A02s|Galaxy A03|Galaxy A03s|Galaxy A03 Core|Galaxy A04|Galaxy A04e|Galaxy A04s|Galaxy A05|Galaxy A05s|Galaxy A06|Galaxy A07|Galaxy A10|Galaxy A10e|Galaxy A10s|Galaxy A11|Galaxy A12|Galaxy A12 Nacho|Galaxy A13|Galaxy A13 5G|Galaxy A14|Galaxy A14 5G|Galaxy A15|Galaxy A15 5G|Galaxy A16|Galaxy A16 5G|Galaxy A17|Galaxy A20|Galaxy A20e|Galaxy A20s|Galaxy A21|Galaxy A21s|Galaxy A22|Galaxy A22 5G|Galaxy A23|Galaxy A23 5G|Galaxy A24|Galaxy A25 5G|Galaxy A26 5G|Galaxy A30|Galaxy A30s|Galaxy A31|Galaxy A32|Galaxy A32 5G|Galaxy A33 5G|Galaxy A34 5G|Galaxy A35 5G|Galaxy A36 5G|Galaxy A40|Galaxy A41|Galaxy A42 5G|Galaxy A50|Galaxy A50s|Galaxy A51|Galaxy A51 5G|Galaxy A52|Galaxy A52 5G|Galaxy A52s 5G|Galaxy A53 5G|Galaxy A54 5G|Galaxy A55 5G|Galaxy A56 5G|Galaxy A60|Galaxy A70|Galaxy A70s|Galaxy A71|Galaxy A71 5G|Galaxy A72|Galaxy A73 5G|Galaxy A80|Galaxy A90 5G',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('Samsung', 'Phones', 'Smartphone',
    'Galaxy M01|Galaxy M02|Galaxy M02s|Galaxy M04|Galaxy M10|Galaxy M10s|Galaxy M11|Galaxy M12|Galaxy M13|Galaxy M13 5G|Galaxy M14 5G|Galaxy M15 5G|Galaxy M20|Galaxy M21|Galaxy M21 2021|Galaxy M22|Galaxy M23 5G|Galaxy M30|Galaxy M30s|Galaxy M31|Galaxy M31s|Galaxy M32|Galaxy M32 5G|Galaxy M33 5G|Galaxy M34 5G|Galaxy M35 5G|Galaxy M40|Galaxy M51|Galaxy M52 5G|Galaxy M53 5G|Galaxy M54 5G|Galaxy M55 5G|Galaxy M55s 5G|Galaxy M62',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('Samsung', 'Phones', 'Smartphone',
    'Galaxy F02s|Galaxy F04|Galaxy F12|Galaxy F13|Galaxy F14 5G|Galaxy F15 5G|Galaxy F22|Galaxy F23 5G|Galaxy F34 5G|Galaxy F41|Galaxy F42 5G|Galaxy F54 5G|Galaxy F55 5G|Galaxy F62',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('Samsung', 'Phones', 'Smartphone',
    'Galaxy Z Flip|Galaxy Z Flip 3|Galaxy Z Flip 4|Galaxy Z Flip 5|Galaxy Z Flip 6|Galaxy Z Flip 7|Galaxy Z Fold 2|Galaxy Z Fold 3|Galaxy Z Fold 4|Galaxy Z Fold 5|Galaxy Z Fold 6|Galaxy Z Fold Special Edition|Galaxy Z Fold 7',
    ARRAY['128 GB', '256 GB', '512 GB', '1 TB']),
  ('Google', 'Phones', 'Smartphone',
    'Pixel|Pixel XL|Pixel 2|Pixel 2 XL|Pixel 3|Pixel 3 XL|Pixel 3a|Pixel 3a XL|Pixel 4|Pixel 4 XL|Pixel 4a|Pixel 4a 5G|Pixel 5|Pixel 5a 5G|Pixel 6|Pixel 6 Pro|Pixel 6a|Pixel 7|Pixel 7 Pro|Pixel 7a|Pixel Fold|Pixel 8|Pixel 8 Pro|Pixel 8a|Pixel 9|Pixel 9 Pro|Pixel 9 Pro XL|Pixel 9 Pro Fold|Pixel 9a|Pixel 10|Pixel 10 Pro|Pixel 10 Pro XL|Pixel 10 Pro Fold',
    ARRAY['128 GB', '256 GB', '512 GB', '1 TB']),
  ('Xiaomi', 'Phones', 'Smartphone',
    'Mi 8|Mi 8 Lite|Mi 9|Mi 9T|Mi 9T Pro|Mi 10|Mi 10 Pro|Mi 10T|Mi 10T Pro|Mi 11|Mi 11 Lite|Mi 11 Lite 5G|Mi 11 Ultra|Mi 11X|Mi 11X Pro|Xiaomi 11T|Xiaomi 11T Pro|Xiaomi 12|Xiaomi 12 Pro|Xiaomi 12 Lite|Xiaomi 12T|Xiaomi 12T Pro|Xiaomi 13|Xiaomi 13 Pro|Xiaomi 13 Lite|Xiaomi 13T|Xiaomi 13T Pro|Xiaomi 14|Xiaomi 14 Pro|Xiaomi 14 Ultra|Xiaomi 14T|Xiaomi 14T Pro|Xiaomi 15|Xiaomi 15 Pro|Xiaomi 15 Ultra|Xiaomi 15T|Xiaomi 15T Pro',
    ARRAY['128 GB', '256 GB', '512 GB', '1 TB']),
  ('Redmi', 'Phones', 'Smartphone',
    'Redmi 7|Redmi 8|Redmi 8A|Redmi 9|Redmi 9A|Redmi 9C|Redmi 9T|Redmi 10|Redmi 10A|Redmi 10C|Redmi 10 5G|Redmi 11 Prime|Redmi 12|Redmi 12 5G|Redmi 12C|Redmi 13|Redmi 13C|Redmi 13C 5G|Redmi 14C|Redmi 15C',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('Redmi', 'Phones', 'Smartphone',
    'Redmi Note 7|Redmi Note 7 Pro|Redmi Note 8|Redmi Note 8 Pro|Redmi Note 8T|Redmi Note 9|Redmi Note 9 Pro|Redmi Note 9S|Redmi Note 9T|Redmi Note 10|Redmi Note 10 Pro|Redmi Note 10S|Redmi Note 10 5G|Redmi Note 11|Redmi Note 11 Pro|Redmi Note 11 Pro 5G|Redmi Note 11S|Redmi Note 11S 5G|Redmi Note 11T 5G|Redmi Note 12|Redmi Note 12 Pro|Redmi Note 12 Pro 5G|Redmi Note 12 Pro+ 5G|Redmi Note 12S|Redmi Note 12 5G|Redmi Note 13|Redmi Note 13 Pro|Redmi Note 13 Pro+ 5G|Redmi Note 13 5G|Redmi Note 13 Pro 5G|Redmi Note 14|Redmi Note 14 Pro|Redmi Note 14 Pro+ 5G|Redmi Note 14 5G|Redmi Note 14 Pro 5G|Redmi Note 15|Redmi Note 15 Pro|Redmi Note 15 Pro+ 5G',
    ARRAY['128 GB', '256 GB', '512 GB']),
  ('POCO', 'Phones', 'Smartphone',
    'POCO F1|POCO F2 Pro|POCO F3|POCO F4|POCO F4 GT|POCO F5|POCO F5 Pro|POCO F6|POCO F6 Pro|POCO F7|POCO F7 Pro|POCO F7 Ultra',
    ARRAY['128 GB', '256 GB', '512 GB', '1 TB']),
  ('POCO', 'Phones', 'Smartphone',
    'POCO X2|POCO X3|POCO X3 NFC|POCO X3 Pro|POCO X4 Pro 5G|POCO X4 GT|POCO X5|POCO X5 Pro 5G|POCO X6|POCO X6 Pro|POCO X7|POCO X7 Pro|POCO M2|POCO M2 Pro|POCO M3|POCO M3 Pro 5G|POCO M4 Pro|POCO M4 Pro 5G|POCO M4 5G|POCO M5|POCO M5s|POCO M6|POCO M6 Pro|POCO M6 5G|POCO M7|POCO M7 Pro 5G|POCO C3|POCO C31|POCO C40|POCO C50|POCO C51|POCO C55|POCO C65|POCO C75|POCO C85',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('OnePlus', 'Phones', 'Smartphone',
    'OnePlus One|OnePlus 2|OnePlus X|OnePlus 3|OnePlus 3T|OnePlus 5|OnePlus 5T|OnePlus 6|OnePlus 6T|OnePlus 7|OnePlus 7 Pro|OnePlus 7T|OnePlus 7T Pro|OnePlus 8|OnePlus 8 Pro|OnePlus 8T|OnePlus 9|OnePlus 9 Pro|OnePlus 9R|OnePlus 9RT|OnePlus 10 Pro|OnePlus 10T|OnePlus 10R|OnePlus 11|OnePlus 11R|OnePlus 12|OnePlus 12R|OnePlus 13|OnePlus 13R|OnePlus Open',
    ARRAY['128 GB', '256 GB', '512 GB', '1 TB']),
  ('Motorola', 'Phones', 'Smartphone',
    'Moto G7|Moto G8|Moto G9|Moto G10|Moto G20|Moto G30|Moto G31|Moto G32|Moto G40 Fusion|Moto G41|Moto G42|Moto G50|Moto G52|Moto G53 5G|Moto G54 5G|Moto G55 5G|Moto G60|Moto G62 5G|Moto G73 5G|Moto G82 5G|Moto G84 5G|Moto G85 5G|Moto G100|Moto G200 5G|Moto G Power 2023|Moto G Power 2024|Moto G Stylus 5G 2023|Moto G Stylus 5G 2024|Moto G Play 2024|Moto G 5G 2024',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('Motorola', 'Phones', 'Smartphone',
    'Motorola Edge|Motorola Edge+|Motorola Edge 20|Motorola Edge 20 Pro|Motorola Edge 20 Lite|Motorola Edge 30|Motorola Edge 30 Pro|Motorola Edge 30 Fusion|Motorola Edge 30 Neo|Motorola Edge 30 Ultra|Motorola Edge 40|Motorola Edge 40 Pro|Motorola Edge 40 Neo|Motorola Edge 50|Motorola Edge 50 Pro|Motorola Edge 50 Fusion|Motorola Edge 50 Neo|Motorola Edge 50 Ultra|Motorola Edge 60|Motorola Edge 60 Pro|Motorola Edge 60 Fusion|Motorola Edge 60 Neo|Motorola Edge 2022|Motorola Razr 40|Motorola Razr 40 Ultra|Motorola Razr 50|Motorola Razr 50 Ultra|Motorola Razr 60|Motorola Razr 60 Ultra',
    ARRAY['128 GB', '256 GB', '512 GB']),
  ('Realme', 'Phones', 'Smartphone',
    'Realme 3|Realme 5|Realme 5 Pro|Realme 6|Realme 6 Pro|Realme 7|Realme 7 Pro|Realme 8|Realme 8 Pro|Realme 8i|Realme 9|Realme 9 Pro|Realme 9 Pro+|Realme 9i|Realme 10|Realme 10 Pro|Realme 10 Pro+|Realme 11|Realme 11 Pro|Realme 11 Pro+|Realme 12|Realme 12 Pro|Realme 12 Pro+|Realme 13|Realme 13 Pro|Realme 13 Pro+|Realme 14|Realme 14 Pro|Realme 14 Pro+|Realme 15|Realme 15 Pro|Realme C11|Realme C21|Realme C25|Realme C30|Realme C33|Realme C35|Realme C51|Realme C53|Realme C55|Realme C61|Realme C63|Realme C65|Realme C67|Realme C75|Realme Narzo 50|Realme Narzo 60|Realme Narzo 70',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('Infinix', 'Phones', 'Smartphone',
    'Infinix Hot 8|Infinix Hot 9|Infinix Hot 10|Infinix Hot 10 Play|Infinix Hot 11|Infinix Hot 11S|Infinix Hot 12|Infinix Hot 12 Play|Infinix Hot 20|Infinix Hot 20 Play|Infinix Hot 20S|Infinix Hot 30|Infinix Hot 30 Play|Infinix Hot 30i|Infinix Hot 40|Infinix Hot 40 Pro|Infinix Hot 40i|Infinix Hot 50|Infinix Hot 50 Pro|Infinix Hot 50 Pro+|Infinix Hot 50i|Infinix Hot 60|Infinix Hot 60 Pro|Infinix Hot 60 Pro+|Infinix Hot 60i',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('Infinix', 'Phones', 'Smartphone',
    'Infinix Note 7|Infinix Note 8|Infinix Note 10|Infinix Note 10 Pro|Infinix Note 11|Infinix Note 11 Pro|Infinix Note 12|Infinix Note 12 Pro|Infinix Note 12 VIP|Infinix Note 30|Infinix Note 30 Pro|Infinix Note 30 VIP|Infinix Note 40|Infinix Note 40 Pro|Infinix Note 40 Pro+|Infinix Note 50|Infinix Note 50 Pro|Infinix Note 50 Pro+|Infinix Zero 5G 2023|Infinix Zero 30|Infinix Zero 30 5G|Infinix Zero 40|Infinix Zero 40 5G',
    ARRAY['128 GB', '256 GB', '512 GB']),
  ('Tecno', 'Phones', 'Smartphone',
    'Tecno Camon 12|Tecno Camon 12 Air|Tecno Camon 12 Pro|Tecno Camon 15|Tecno Camon 15 Premier|Tecno Camon 16|Tecno Camon 16 Premier|Tecno Camon 17|Tecno Camon 18|Tecno Camon 18 Premier|Tecno Camon 19|Tecno Camon 19 Pro|Tecno Camon 19 Pro 5G|Tecno Camon 20|Tecno Camon 20 Pro|Tecno Camon 20 Pro 5G|Tecno Camon 20 Premier|Tecno Camon 30|Tecno Camon 30 Pro 5G|Tecno Camon 30 Premier|Tecno Camon 40|Tecno Camon 40 Pro|Tecno Camon 40 Pro 5G|Tecno Camon 40 Premier',
    ARRAY['128 GB', '256 GB']),
  ('Tecno', 'Phones', 'Smartphone',
    'Tecno Spark 4|Tecno Spark 5|Tecno Spark 6|Tecno Spark 7|Tecno Spark 8|Tecno Spark 9|Tecno Spark 10|Tecno Spark 10 Pro|Tecno Spark 20|Tecno Spark 20 Pro|Tecno Spark 20 Pro+|Tecno Spark 20C|Tecno Spark 30|Tecno Spark 30 Pro|Tecno Spark 30C|Tecno Spark 40|Tecno Spark 40 Pro|Tecno Spark 40 Pro+|Tecno Pova 2|Tecno Pova 3|Tecno Pova 4|Tecno Pova 4 Pro|Tecno Pova 5|Tecno Pova 5 Pro|Tecno Pova 6|Tecno Pova 6 Pro|Tecno Pova 7|Tecno Pova 7 Pro|Tecno Pova Neo|Tecno Pova Neo 2|Tecno Pova Neo 3',
    ARRAY['64 GB', '128 GB', '256 GB']),
  ('OPPO', 'Phones', 'Smartphone',
    'OPPO A5|OPPO A9|OPPO A12|OPPO A15|OPPO A16|OPPO A17|OPPO A18|OPPO A31|OPPO A38|OPPO A53|OPPO A54|OPPO A55|OPPO A57|OPPO A58|OPPO A59 5G|OPPO A74|OPPO A76|OPPO A77|OPPO A78|OPPO A79 5G|OPPO A92|OPPO A96|OPPO A98 5G|OPPO Reno 4|OPPO Reno 5|OPPO Reno 6|OPPO Reno 7|OPPO Reno 8|OPPO Reno 10|OPPO Reno 11|OPPO Reno 12|OPPO Reno 13|OPPO Find X3 Pro|OPPO Find X5 Pro|OPPO Find X8 Pro',
    ARRAY['64 GB', '128 GB', '256 GB', '512 GB']),
  ('vivo', 'Phones', 'Smartphone',
    'vivo Y11|vivo Y12|vivo Y15|vivo Y16|vivo Y17|vivo Y19|vivo Y20|vivo Y21|vivo Y22|vivo Y27|vivo Y28|vivo Y33s|vivo Y35|vivo Y36|vivo Y75|vivo Y100|vivo Y200|vivo V15|vivo V17|vivo V19|vivo V20|vivo V21|vivo V23|vivo V25|vivo V27|vivo V29|vivo V30|vivo V40|vivo V50|vivo X60 Pro|vivo X70 Pro|vivo X80 Pro|vivo X90 Pro|vivo X100 Pro|vivo X200 Pro',
    ARRAY['64 GB', '128 GB', '256 GB', '512 GB']),
  ('Huawei', 'Phones', 'Smartphone',
    'Huawei P20|Huawei P20 Pro|Huawei P30|Huawei P30 Pro|Huawei P40|Huawei P40 Pro|Huawei Mate 20|Huawei Mate 20 Pro|Huawei Mate 30 Pro|Huawei Mate 40 Pro|Huawei Nova 5T|Huawei Nova 7i|Huawei Nova 8i|Huawei Nova 9|Huawei Nova 10|Huawei Nova 11|Huawei Nova 12|Huawei Nova 13',
    ARRAY['128 GB', '256 GB', '512 GB']),
  ('Honor', 'Phones', 'Smartphone',
    'Honor 8X|Honor 9X|Honor 10 Lite|Honor 20|Honor 20 Pro|Honor 50|Honor 70|Honor 90|Honor 200|Honor 200 Pro|Honor X6|Honor X7|Honor X8|Honor X9|Honor X9a|Honor X9b|Honor X9c|Honor Magic 4 Pro|Honor Magic 5 Pro|Honor Magic 6 Pro|Honor Magic 7 Pro',
    ARRAY['128 GB', '256 GB', '512 GB']),
  ('Nokia', 'Phones', 'Smartphone',
    'Nokia 2.2|Nokia 3.1|Nokia 3.2|Nokia 4.2|Nokia 5.3|Nokia 5.4|Nokia 6.1|Nokia 6.2|Nokia 7.2|Nokia 8.1|Nokia 8.3 5G|Nokia G10|Nokia G11|Nokia G20|Nokia G21|Nokia G22|Nokia G42 5G|Nokia G50 5G|Nokia X10|Nokia X20',
    ARRAY['32 GB', '64 GB', '128 GB']),
  ('ASUS', 'Phones', 'Smartphone',
    'ASUS Zenfone 6|ASUS Zenfone 7|ASUS Zenfone 8|ASUS Zenfone 9|ASUS Zenfone 10|ASUS Zenfone 11 Ultra|ASUS ROG Phone 3|ASUS ROG Phone 5|ASUS ROG Phone 5s|ASUS ROG Phone 6|ASUS ROG Phone 6D|ASUS ROG Phone 7|ASUS ROG Phone 8|ASUS ROG Phone 9',
    ARRAY['128 GB', '256 GB', '512 GB', '1 TB']),
  ('Sony', 'Phones', 'Smartphone',
    'Sony Xperia 1 II|Sony Xperia 1 III|Sony Xperia 1 IV|Sony Xperia 1 V|Sony Xperia 1 VI|Sony Xperia 5 II|Sony Xperia 5 III|Sony Xperia 5 IV|Sony Xperia 5 V|Sony Xperia 10 III|Sony Xperia 10 IV|Sony Xperia 10 V|Sony Xperia 10 VI',
    ARRAY['128 GB', '256 GB', '512 GB']),

  ('Apple', 'Laptops', 'Laptop',
    'MacBook Air 11-inch|MacBook Air 13-inch|MacBook Air M1|MacBook Air M2|MacBook Air M3|MacBook Air M4|MacBook Pro 13-inch|MacBook Pro 14-inch|MacBook Pro 16-inch|MacBook Pro 13-inch M1|MacBook Pro 14-inch M1 Pro|MacBook Pro 16-inch M1 Pro|MacBook Pro 14-inch M2 Pro|MacBook Pro 16-inch M2 Pro|MacBook Pro 14-inch M3 Pro|MacBook Pro 16-inch M3 Pro|MacBook Pro 14-inch M4 Pro|MacBook Pro 16-inch M4 Pro',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '24 GB RAM 1 TB SSD']),
  ('Dell', 'Laptops', 'Laptop',
    'Dell XPS 13|Dell XPS 14|Dell XPS 15|Dell XPS 16|Dell Inspiron 13|Dell Inspiron 14|Dell Inspiron 15|Dell Inspiron 16|Dell Inspiron 2-in-1 14|Dell Inspiron 2-in-1 16|Dell Latitude 3440|Dell Latitude 3540|Dell Latitude 5440|Dell Latitude 5540|Dell Latitude 7440|Dell Latitude 7640|Dell Precision 3580|Dell Precision 5680|Dell Precision 7680|Dell Vostro 14|Dell Vostro 15|Dell G15|Dell G16|Alienware m16|Alienware x16',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '32 GB RAM 1 TB SSD']),
  ('HP', 'Laptops', 'Laptop',
    'HP Pavilion 14|HP Pavilion 15|HP Pavilion Plus 14|HP Pavilion Plus 16|HP Envy x360 13|HP Envy x360 15|HP Envy 16|HP Spectre x360 14|HP Spectre x360 16|HP OmniBook X 14|HP OmniBook Ultra 14|HP ProBook 440|HP ProBook 450|HP ProBook 640|HP EliteBook 640|HP EliteBook 660|HP EliteBook 840|HP EliteBook 860|HP ZBook Firefly 14|HP ZBook Firefly 16|HP ZBook Power 15|HP Victus 15|HP Victus 16|HP Omen 16',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '32 GB RAM 1 TB SSD']),
  ('Lenovo', 'Laptops', 'Laptop',
    'ThinkPad E14|ThinkPad E15|ThinkPad E16|ThinkPad L14|ThinkPad L15|ThinkPad L16|ThinkPad T14|ThinkPad T14s|ThinkPad T15|ThinkPad T16|ThinkPad X1 Carbon|ThinkPad X1 Yoga|ThinkPad X1 Nano|ThinkPad X13|ThinkPad P14s|ThinkPad P15|ThinkPad P16|ThinkPad P1|ThinkPad X280|ThinkPad X390|ThinkPad T480|ThinkPad T490|ThinkPad T14 Gen 5|ThinkPad X1 Carbon Gen 12|IdeaPad 1 14|IdeaPad 1 15|IdeaPad 3 14|IdeaPad 3 15|IdeaPad 5 14|IdeaPad 5 15|IdeaPad Slim 3|IdeaPad Slim 5|Yoga 6|Yoga 7i|Yoga 9i|Legion 5|Legion 5 Pro|Legion 7|Legion 9i|LOQ 15',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '32 GB RAM 1 TB SSD']),
  ('ASUS', 'Laptops', 'Laptop',
    'ASUS Zenbook 13|ASUS Zenbook 14|ASUS Zenbook 14 OLED|ASUS Zenbook 15|ASUS Zenbook 16X|ASUS Zenbook S 13|ASUS Vivobook 14|ASUS Vivobook 15|ASUS Vivobook 16|ASUS Vivobook S 14|ASUS Vivobook S 15|ASUS Vivobook Go 15|ASUS ROG Zephyrus G14|ASUS ROG Zephyrus G16|ASUS ROG Strix G16|ASUS ROG Strix G18|ASUS TUF Gaming A15|ASUS TUF Gaming A16|ASUS TUF Gaming F15|ASUS TUF Gaming F17',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '32 GB RAM 1 TB SSD']),
  ('Acer', 'Laptops', 'Laptop',
    'Acer Aspire 3|Acer Aspire 5|Acer Aspire 7|Acer Swift 3|Acer Swift Go 14|Acer Swift Go 16|Acer Swift X 14|Acer Spin 3|Acer Spin 5|Acer Nitro 5|Acer Nitro 16|Acer Nitro V 15|Acer Predator Helios Neo 16|Acer Predator Helios 16|Acer Predator Triton 14',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '32 GB RAM 1 TB SSD']),
  ('MSI', 'Laptops', 'Laptop',
    'MSI Modern 14|MSI Modern 15|MSI Prestige 14|MSI Prestige 16|MSI Summit E13|MSI Summit E14|MSI Thin GF63|MSI Thin 15|MSI Katana 15|MSI Katana 17|MSI Cyborg 15|MSI Sword 16|MSI Stealth 14|MSI Stealth 16|MSI Raider GE78|MSI Titan 18 HX',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '32 GB RAM 1 TB SSD']),
  ('Microsoft', 'Laptops', 'Laptop',
    'Surface Laptop 3|Surface Laptop 4|Surface Laptop 5|Surface Laptop 6|Surface Laptop 7|Surface Laptop Go|Surface Laptop Go 2|Surface Laptop Go 3|Surface Pro 7|Surface Pro 8|Surface Pro 9|Surface Pro 10|Surface Pro 11|Surface Book 2|Surface Book 3',
    ARRAY['8 GB RAM 256 GB SSD', '16 GB RAM 512 GB SSD', '32 GB RAM 1 TB SSD']),

  ('Sony', 'Gaming', 'Console',
    'PlayStation 2|PlayStation 3|PlayStation 3 Slim|PlayStation 3 Super Slim|PlayStation 4|PlayStation 4 Slim|PlayStation 4 Pro|PlayStation 5|PlayStation 5 Digital Edition|PlayStation 5 Slim|PlayStation 5 Pro|PlayStation Portal',
    ARRAY['500 GB', '1 TB', 'Digital edition']),
  ('Microsoft', 'Gaming', 'Console',
    'Xbox|Xbox 360|Xbox 360 S|Xbox One|Xbox One S|Xbox One X|Xbox Series S|Xbox Series X',
    ARRAY['500 GB', '1 TB', 'Digital edition']),
  ('Nintendo', 'Gaming', 'Console',
    'Nintendo Entertainment System|Super Nintendo Entertainment System|Nintendo 64|Nintendo GameCube|Nintendo Wii|Nintendo Wii U|Nintendo Switch|Nintendo Switch Lite|Nintendo Switch OLED|Nintendo Switch 2|Nintendo DS|Nintendo DS Lite|Nintendo DSi|Nintendo 3DS|Nintendo 2DS',
    ARRAY['32 GB', '64 GB', 'OLED', 'Handheld']),
  ('Valve', 'Gaming', 'Console',
    'Steam Deck LCD 64 GB|Steam Deck LCD 256 GB|Steam Deck LCD 512 GB|Steam Deck OLED 512 GB|Steam Deck OLED 1 TB',
    ARRAY['512 GB', '1 TB', 'LCD', 'OLED']),

  ('Logitech', 'Accessories', 'Keyboard',
    'Logitech K120|Logitech K380|Logitech K480|Logitech K580|Logitech K780|Logitech K400 Plus|Logitech MX Keys|Logitech MX Keys Mini|Logitech G213 Prodigy|Logitech G413|Logitech G512|Logitech G513|Logitech G715|Logitech G915|Logitech G915 TKL|Logitech G Pro X TKL|Logitech Pop Keys',
    ARRAY['Wired', 'Wireless', 'Bluetooth', 'US layout']),
  ('Logitech', 'Accessories', 'Mouse',
    'Logitech M185|Logitech M220|Logitech M330|Logitech M331|Logitech M350 Pebble|Logitech M510|Logitech M720 Triathlon|Logitech MX Anywhere 2S|Logitech MX Anywhere 3S|Logitech MX Master 2S|Logitech MX Master 3S|Logitech G102|Logitech G203|Logitech G305|Logitech G502 Hero|Logitech G502 X|Logitech G502 X Plus|Logitech G Pro X Superlight|Logitech G Pro X Superlight 2|Logitech G703',
    ARRAY['Wired', 'Wireless', 'Bluetooth', 'Black', 'White']),
  ('Razer', 'Accessories', 'Keyboard',
    'Razer BlackWidow V3|Razer BlackWidow V4|Razer BlackWidow V4 Pro|Razer Huntsman Mini|Razer Huntsman V2|Razer Huntsman V3 Pro|Razer Ornata V3|Razer DeathStalker V2|Razer Cynosa V2',
    ARRAY['Wired', 'Wireless', 'US layout', 'RGB']),
  ('Razer', 'Accessories', 'Mouse',
    'Razer DeathAdder Essential|Razer DeathAdder V2|Razer DeathAdder V3|Razer Viper Mini|Razer Viper V2 Pro|Razer Viper V3 Pro|Razer Basilisk V3|Razer Basilisk V3 Pro|Razer Naga X|Razer Orochi V2',
    ARRAY['Wired', 'Wireless', 'Black', 'White']),
  ('Corsair', 'Accessories', 'Keyboard',
    'Corsair K55 RGB|Corsair K57 RGB|Corsair K60 RGB Pro|Corsair K65 RGB Mini|Corsair K70 RGB TKL|Corsair K70 RGB Pro|Corsair K70 Max|Corsair K100 RGB',
    ARRAY['Wired', 'Wireless', 'US layout', 'RGB']),
  ('Corsair', 'Accessories', 'Mouse',
    'Corsair Harpoon RGB|Corsair Katar Pro|Corsair M65 RGB Elite|Corsair M65 RGB Ultra|Corsair Scimitar RGB Elite|Corsair Dark Core RGB Pro|Corsair Nightsword RGB|Corsair Sabre RGB Pro',
    ARRAY['Wired', 'Wireless', 'Black', 'White']),
  ('Keychron', 'Accessories', 'Keyboard',
    'Keychron K2|Keychron K3|Keychron K4|Keychron K6|Keychron K8|Keychron K10|Keychron V1|Keychron V2|Keychron V3|Keychron V4|Keychron V5|Keychron V6|Keychron Q1|Keychron Q2|Keychron Q3|Keychron Q4|Keychron Q5|Keychron Q6|Keychron Q10|Keychron Q12',
    ARRAY['Wired', 'Wireless', 'Hot-swappable', 'US layout']),
  ('SteelSeries', 'Accessories', 'Headphones',
    'SteelSeries Arctis 1|SteelSeries Arctis 3|SteelSeries Arctis 5|SteelSeries Arctis 7|SteelSeries Arctis 9|SteelSeries Arctis Nova 1|SteelSeries Arctis Nova 3|SteelSeries Arctis Nova 5|SteelSeries Arctis Nova 7|SteelSeries Arctis Nova Pro',
    ARRAY['Wired', 'Wireless', 'USB-C', 'Black']),
  ('HyperX', 'Accessories', 'Headphones',
    'HyperX Cloud Stinger|HyperX Cloud II|HyperX Cloud Alpha|HyperX Cloud III|HyperX Cloud Flight|HyperX Cloud Flight S|HyperX CloudX|HyperX Cloud Earbuds',
    ARRAY['Wired', 'Wireless', 'USB-C', 'Black']),
  ('Sony', 'Gaming', 'Controller',
    'DualShock 3|DualShock 4|DualSense|DualSense Edge|PlayStation VR2 Sense Controller',
    ARRAY['Wireless', 'Black', 'White', 'Special edition']),
  ('Microsoft', 'Gaming', 'Controller',
    'Xbox 360 Wireless Controller|Xbox One Wireless Controller|Xbox Elite Wireless Controller Series 2|Xbox Wireless Controller|Xbox Adaptive Controller',
    ARRAY['Wireless', 'Black', 'White', 'Special edition']),
  ('Nintendo', 'Gaming', 'Controller',
    'Nintendo Switch Joy-Con|Nintendo Switch Pro Controller|Nintendo GameCube Controller|Nintendo 64 Controller|Nintendo NES Controller|Nintendo SNES Controller',
    ARRAY['Wireless', 'Wired', 'Pair', 'Single'])
),
catalog_models AS (
  SELECT
    seed.brand,
    trim(model_name) AS model,
    seed.category,
    seed.subcategory,
    seed.variants AS common_variants,
    ARRAY(
      SELECT DISTINCT alias
      FROM unnest(ARRAY[
        lower(trim(model_name)),
        regexp_replace(lower(trim(model_name)), '[^a-z0-9]+', '', 'g'),
        lower(seed.brand || ' ' || trim(model_name)),
        CASE
          WHEN lower(trim(model_name)) LIKE lower(seed.brand) || ' %'
            THEN regexp_replace(lower(trim(model_name)), '^' || lower(seed.brand) || '\s+', '')
          ELSE NULL
        END,
        CASE
          WHEN seed.brand = 'Samsung' THEN regexp_replace(lower(trim(model_name)), '^galaxy\s+', '')
          WHEN seed.brand = 'Google' THEN regexp_replace(lower(trim(model_name)), '^pixel\s+', '')
          WHEN seed.brand = 'Redmi' THEN regexp_replace(lower(trim(model_name)), '^redmi\s+', '')
          WHEN seed.brand = 'POCO' THEN regexp_replace(lower(trim(model_name)), '^poco\s+', '')
          ELSE NULL
        END
      ]) aliases(alias)
      WHERE alias IS NOT NULL AND alias <> ''
    ) AS aliases
  FROM catalog_seed seed
  CROSS JOIN LATERAL unnest(string_to_array(seed.model_names, '|')) AS model_names(model_name)
)
INSERT INTO public.device_catalog_models (brand, model, category, subcategory, common_variants, aliases)
SELECT brand, model, category, subcategory, common_variants, aliases
FROM catalog_models
ON CONFLICT (brand, model) DO UPDATE
SET category = excluded.category,
    subcategory = excluded.subcategory,
    common_variants = excluded.common_variants,
    aliases = excluded.aliases;

INSERT INTO public.brand_aliases (alias, brand)
SELECT DISTINCT lower(brand), brand
FROM public.device_catalog_models
ON CONFLICT (alias) DO NOTHING;

INSERT INTO public.model_aliases (alias, brand, model)
SELECT DISTINCT alias, brand, model
FROM public.device_catalog_models
CROSS JOIN LATERAL unnest(aliases) AS alias_values(alias)
ON CONFLICT (alias, brand) DO NOTHING;

CREATE INDEX device_catalog_category_brand_idx
  ON public.device_catalog_models (category, brand, model);
CREATE INDEX device_catalog_aliases_idx
  ON public.device_catalog_models USING gin (aliases);
