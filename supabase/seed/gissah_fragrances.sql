-- Gissah personal fragrances indexed by the brand and fragrance references.
-- Includes individual set fragrances, mists and concentrated roll-ons.
-- Each row cites the source of its olfactory family. Bottle sizes share a row.
-- The existing catalog trigger can refine the calculator tier on insert.

insert into public.fragrances (
  name, brand, country, year, olfactory_family, tier, top_notes, middle_notes, base_notes, source, status
)
values
  -- https://kw.gissah.com/shop/akoya-2280
  ('Gissah Akoya', 'Gissah', 'Kuwait', 2024, 'Citrus Woody', 'fresh', array['Bergamot', 'Orange oil', 'Raspberry'], array['Caramel', 'Lavender', 'Jasmine'], array['Wood Leather', 'Patchouli', 'Sandalwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00001-al-qaser-90ml-1764
  ('Gissah Al Qaser', 'Gissah', 'Kuwait', 2020, 'Oriental', 'oriental', array['Saffron', 'Rose'], array['Ambery', 'Oud'], array['Musk', 'Oud', 'Balsam', 'Wood Notes'], 'Gissah', 'approved'),
  -- https://olfatuation.com/perfume/Gissah/Angel-Falls
  ('Gissah Angel Falls', 'Gissah', 'Kuwait', 2022, 'Leather', 'woody', array['Raspberry', 'Saffron'], array['Lily'], array['Sandalwood', 'Ambergris', 'Leather'], 'Olfatuation', 'approved'),
  -- https://sa.gissah.com/en/blog/-/a-2068042138
  ('Gissah Astra', 'Gissah', 'Kuwait', 2023, 'Floral, Powdery Musk', 'floral', array['Orris', 'Lavender'], array['Jasmine', 'Cotton Candy'], array['Sandalwood', 'Musk'], 'Gissah', 'approved'),
  -- https://www.hub-alhaya.com/collections/gissah-perfumes/products/atlantis-set-3-x-50ml-gissah-perfumes
  ('Gissah Atlas', 'Gissah', 'Kuwait', 2024, 'Floriental, Leathery', 'oriental', array['Lavender', 'Bergamot', 'Apple'], array['Rose', 'Jasmine'], array['Amber', 'Leather'], 'Hub Alhaya', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Autumn-Fragrance-Mist-126328.html
  ('Gissah Autumn Fragrance Mist', 'Gissah', 'Kuwait', 2025, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00129-ayesh-saeed-90-ml-1733
  ('Gissah Ayesh Saeed', 'Gissah', 'Kuwait', 2024, 'Ambery Citrus Floral', 'oriental', array['Bergamot', 'Raspberry', 'Osmanthus'], array['Jasmine', 'Orris', 'Orange Flower'], array['Vanilla', 'Patchouli', 'Sandalwood'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Azzurro-126182.html
  ('Gissah Azzurro', 'Gissah', 'Kuwait', 2021, 'Oriental Fougère', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://bh.gissah.com/shop/g00313-bahraini-imperial-120-ml-2551
  ('Gissah Bahraini Imperial', 'Gissah', 'Kuwait', 2026, 'Oriental', 'oriental', array['Caramel', 'Pimento', 'Bergamot'], array['Cardamom', 'Jasmine'], array['Amber', 'Cypriol'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00318-beyond-me-200-ml-2595
  ('Gissah Beyond Me', 'Gissah', 'Kuwait', 2026, 'Spicy Amber Gourmand', 'gourmand', array['Saffron', 'Cardamom', 'Pink Pepper'], array['Coffee', 'Coconut Milk', 'Caramel'], array['Labdanum', 'Sandalwood', 'Patchouli'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Bianca-Fragrance-Mist-126332.html
  ('Gissah Bianca Fragrance Mist', 'Gissah', 'Kuwait', 2024, 'Floral Fruity', 'floral', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Black-Opal-126183.html
  ('Gissah Black Opal', 'Gissah', 'Kuwait', 2021, 'Oriental', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Blue-Lava-Fragrance-Mist-126184.html
  ('Gissah Blue Lava Fragrance Mist', 'Gissah', 'Kuwait', 2021, 'Woody Fougère', 'woody', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Brunette-Fragrance-Mist-126185.html
  ('Gissah Brunette Fragrance Mist', 'Gissah', 'Kuwait', 2021, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00061-calabria-eau-de-parfum-200ml-1758
  ('Gissah Calabria', 'Gissah', 'Kuwait', 2021, 'Woody Ambery Spicy', 'woody', array['Bergamot', 'Pink Pepper', 'Green Apple'], array['Cashmere', 'Iris', 'Patchouli'], array['Amberwood', 'Tonka Bean', 'Vetiver'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00117-capri-200-ml-1739
  ('Gissah Capri', 'Gissah', 'Kuwait', 2023, 'Aquatic Woody Aromatic', 'fresh', array['Sorrento Lemon', 'Marine Notes', 'Blue Ginger'], array['Indian Sandalwood', 'Apple', 'Patchouli'], array['Incense Somalia', 'Dry Amber', 'Vetiver Haiti'], 'Gissah', 'approved'),
  -- https://perfumeatlas.com/perfumes/127402
  ('Gissah Cardinal Fragrance Mist', 'Gissah', 'Kuwait', 2024, 'Floral', 'floral', array['Lavender', 'Iris'], array['Cotton Candy', 'White Rose'], array['Sandalwood', 'Jasmine'], 'Perfume Atlas', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Castilla-126187.html
  ('Gissah Castilla', 'Gissah', 'Kuwait', 2021, 'Leather', 'woody', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00206-cherry-on-top-hairmist-2553
  ('Gissah Cherry on Top Hair Mist', 'Gissah', 'Kuwait', 2026, 'Floral, Fruity, Musky', 'floral', null, null, null, 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/cueva-verde-2279
  ('Gissah Cueva Verde', 'Gissah', 'Kuwait', 2024, 'Citrus Floral', 'fresh', array['Lemon', 'Jasmine', 'Bergamot'], array['Pink pepper', 'Caramel'], array['Cedarwood', 'Patchouli'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/deja-vu-90ml-2415
  ('Gissah Déjà Vu', 'Gissah', 'Kuwait', 2025, 'Fruity, Floral', 'fresh', array['Bergamot', 'Mango'], array['Amber', 'White Flowers'], array['Sandalwood', 'Vanilla'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Dew-Fragrance-Mist-126194.html
  ('Gissah Dew Fragrance Mist', 'Gissah', 'Kuwait', 2020, 'Floral Fruity', 'floral', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/ellora-90ml-2417
  ('Gissah Ellora', 'Gissah', 'Kuwait', 2024, 'Citrus, Ambery, Leather', 'fresh', array['Cherry', 'Grapefruit'], array['Iris', 'Orange Flower'], array['Caramel', 'Saffron', 'Leather'], 'Gissah', 'approved'),
  -- https://gissahdubai.com/products/emarati-imperial-120-ml
  ('Gissah Emarati Imperial', 'Gissah', 'Kuwait', 2026, 'Aromatic, Woody', 'fresh', null, null, null, 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/erebus-2277
  ('Gissah Erebus', 'Gissah', 'Kuwait', 2024, 'Ambery, Woody, Leathery', 'oriental', array['Pineapple', 'Lavender'], array['Patchouli', 'Geranium'], array['Leather', 'Amber'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00317-eternal-bloom-set-2552
  ('Gissah Eternal Bloom', 'Gissah', 'Kuwait', 2026, 'Oriental', 'oriental', array['Bergamot', 'Peach'], array['Incense', 'Caramel', 'Jasmine'], array['Patchouli', 'Amber', 'White Musk'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00317-eternal-bloom-set-2552
  ('Gissah Eternal Bloom Hair Mist', 'Gissah', 'Kuwait', 2026, 'Oriental', 'oriental', array['Bergamot', 'Peach'], array['Incense', 'Caramel', 'Jasmine'], array['Patchouli', 'Amber', 'White Musk'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Fakher-126205.html
  ('Gissah Fakher', 'Gissah', 'Kuwait', 2021, 'Oriental Woody', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00335-enchanted-set-2642
  ('Gissah Flair', 'Gissah', 'Kuwait', 2025, 'Woody Floral', 'woody', array['Blackcurrant', 'Bergamot', 'Rose'], array['Ylang Ylang', 'Saffron'], array['Patchouli', 'Cedarwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/flower-power-hairmist-2429
  ('Gissah Flower Power Hair Mist', 'Gissah', 'Kuwait', 2025, 'Floral, Gourmand', 'gourmand', array['Blackcurrant', 'Jasmine'], array['Rose', 'Pink Pepper'], array['Caramel', 'White Flowers'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00335-enchanted-set-2642
  ('Gissah Gala', 'Gissah', 'Kuwait', 2025, 'Floral Gourmand', 'gourmand', array['Lime', 'Almond'], array['Jasmine', 'Orange Flower'], array['Vanilla', 'Cashmere wood'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Generous-89046.html
  ('Gissah Generous', 'Gissah', 'Kuwait', 2023, 'Floral Woody Musk', 'floral', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Harmony-126206.html
  ('Gissah Harmony', 'Gissah', 'Kuwait', 2021, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.almuhim.ae/products/helen-90-ml-for-unisex-edp-gissah
  ('Gissah Helen', 'Gissah', 'Kuwait', 2024, 'Fresh Floral Woody Leather', 'fresh', null, null, null, 'Al Muhim', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Helen-Fragrance-Mist-126274.html
  ('Gissah Helen Fragrance Mist', 'Gissah', 'Kuwait', 2022, 'Leather', 'woody', array['Bergamot', 'Lavender'], array['Geranium', 'Jasmine'], array['Sandalwood', 'Patchouli', 'Leather'], 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00239-helen-legacy-200-ml-2453
  ('Gissah Helen Legacy', 'Gissah', 'Kuwait', 2025, 'Floral, Woody', 'floral', array['Sage', 'Apple'], array['Lavender', 'Jasmine'], array['Patchouli', 'Sandalwood', 'Amber'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/horizon-90ml-2418
  ('Gissah Horizon', 'Gissah', 'Kuwait', 2024, 'Ambery, Fresh, Woody', 'oriental', array['Yuzu', 'Violet'], array['Lavender', 'Red Amber'], array['Sandalwood', 'Tonka'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00274-hudson-amora-2517
  ('Gissah Hudson Amora', 'Gissah', 'Kuwait', 2026, 'Oriental, Ambery, Musky', 'oriental', array['Bergamot', 'Mandarin'], array['Rose', 'Jasmine'], array['Patchouli', 'Musk', 'Amber'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/hudson-ii-90ml-2421
  ('Gissah Hudson II', 'Gissah', 'Kuwait', 2022, 'Amber, Floral, Fruity', 'oriental', array['Floral Fruits'], array['White Roses', 'Saffron'], array['Amber', 'Musk', 'Tonka Beans'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00113-valley-s-set-3x50ml-1741
  ('Gissah Hudson Valley', 'Gissah', 'Kuwait', 2020, 'Oriental Woody Ambery', 'oriental', array['Blackcurrant', 'Saffron'], array['Rose'], array['Patchouli', 'Amber'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/imperial-ii-90ml-2420
  ('Gissah Imperial II', 'Gissah', 'Kuwait', 2022, 'Woody, Oriental, Spicy', 'woody', array['Italian Bergamot', 'Pink Peppers'], array['Patchouli', 'Praline', 'White Amber'], array['Oud', 'Leather', 'Dark Woods'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00093-imperial-valley-200ml-1751
  ('Gissah Imperial Valley', 'Gissah', 'Kuwait', 2021, 'Amber Woody', 'oriental', array['Davana', 'Italian Bergamot', 'Pink Pepper'], array['White Amber', 'African Rosemary', 'Oud'], array['Musk', 'Leather', 'Vetiver Haiti'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Imperial-Valley-Fragrance-Mist-126279.html
  ('Gissah Imperial Valley Fragrance Mist', 'Gissah', 'Kuwait', 2023, 'Oriental Fougère', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/King-Arthur-126280.html
  ('Gissah King Arthur', 'Gissah', 'Kuwait', 2020, 'Leather', 'woody', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00309-kuwaiti-imperial-120ml-2524
  ('Gissah Kuwaiti Imperial', 'Gissah', 'Kuwait', 2026, 'Fresh, Citrusy, Sweet, Ambery', 'fresh', array['Italian Bergamot', 'Orange', 'Pink Pepper'], array['Geranium', 'Tonka'], array['Sandalwood', 'Vanilla', 'Amber'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00113-valley-s-set-3x50ml-1741
  ('Gissah La Luna Valley', 'Gissah', 'Kuwait', 2023, 'Oriental Ambery Woody', 'oriental', array['Incense', 'Raspberry', 'Apricot'], array['Cotton Candy Notes', 'Sandalwood', 'Guaiac Wood'], array['Patchouli', 'Tonka', 'Amber'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Lamar-126281.html
  ('Gissah Lamar', 'Gissah', 'Kuwait', 2020, 'Oriental Spicy', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/lemonade-slush-2423
  ('Gissah Lemonade Slush Hair Mist', 'Gissah', 'Kuwait', 2025, 'Citrus Woody', 'fresh', array['Lemon', 'Grapefruit'], array['Jasmine', 'Bergamot'], array['Vanilla', 'Cedarwood'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Lilac-126284.html
  ('Gissah Lilac', 'Gissah', 'Kuwait', 2020, 'Oriental', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Lilac-Fragrance-Mist-126285.html
  ('Gissah Lilac Fragrance Mist', 'Gissah', 'Kuwait', 2020, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Liquid-Gold-80055.html
  ('Gissah Liquid Gold', 'Gissah', 'Kuwait', 2020, 'Oriental Woody', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://alrashidgalleria.squarespace.com/shop/p/lost-city-50ml
  ('Gissah Lost City', 'Gissah', 'Kuwait', 2024, 'Woody, Fruity', 'woody', array['Osmanthus', 'Iris'], array['Leather', 'Caramel'], array['Guaiac Wood', 'Patchouli', 'Vanilla'], 'Al Rashid Galleria', 'approved'),
  -- https://kw.gissah.com/shop/g00204-love-lush-hairmist-2523
  ('Gissah Love & Lush Hair Mist', 'Gissah', 'Kuwait', 2026, 'Floral, Fruity, Woody', 'floral', array['Apple', 'Pear'], array['Jasmine', 'Tuberose'], array['Cedarwood', 'Patchouli'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00173-lunar-set-edp-powder-1736
  ('Gissah Lunar', 'Gissah', 'Kuwait', 2023, 'Fresh Musky', 'fresh', array['Orange Flower', 'Bergamot'], array['Lavender', 'Davana'], array['Amberwood', 'Musk'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/titan-him-2433
  ('Gissah Magnus', 'Gissah', 'Kuwait', 2025, 'Fresh, Floral, Oriental', 'fresh', array['Mandarin', 'Neroli'], array['Violet', 'Jasmine'], array['Amber', 'Sandalwood', 'Musk'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Mariana-Fragrance-Mist-126331.html
  ('Gissah Mariana Fragrance Mist', 'Gissah', 'Kuwait', 2024, 'Floral Fruity', 'floral', array['Bergamot', 'Apple'], array['Orange', 'Rose'], array['Sandalwood'], 'Fragrantica', 'approved'),
  -- https://alrashidgalleria.squarespace.com/shop/p/martinique
  ('Gissah Martinique', 'Gissah', 'Kuwait', 2020, 'Gourmand, Ambery, Woody', 'gourmand', null, null, null, 'Al Rashid Galleria', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Martinique-Osmanthus-126287.html
  ('Gissah Martinique Osmanthus', 'Gissah', 'Kuwait', 2021, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/marinique-osmanthus-2434
  ('Gissah Martinique Osmanthus 2025', 'Gissah', 'Kuwait', 2025, 'Ambery, Fruity, Floral', 'oriental', array['Bergamot', 'Peach'], array['Jasmine', 'Osmanthus', 'Caramel'], array['Orris', 'Patchouli', 'Musk'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Martinique-Osmanthus-Fragrance-Mist-126289.html
  ('Gissah Martinique Osmanthus Fragrance Mist', 'Gissah', 'Kuwait', 2022, 'Floral Oriental Gourmand', 'gourmand', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/mavro-2286
  ('Gissah Mavro', 'Gissah', 'Kuwait', 2024, 'Woody Spicy Citrus', 'woody', array['Bergamot', 'Grapefruit', 'Lemon', 'Pink Pepper'], array['Praline', 'Saffron'], array['Cedarwood', 'Patchouli', 'Tonka'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/titan-him-2433
  ('Gissah Maximus', 'Gissah', 'Kuwait', 2025, 'Fresh, Spicy, Woody', 'fresh', array['Bergamot', 'Lemon'], array['Malabar Pepper', 'Rose', 'Sencha Tea'], array['Cedarwood', 'Sandalwood'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Memorable-89045.html
  ('Gissah Memorable', 'Gissah', 'Kuwait', 2023, 'Oriental', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Memories-126208.html
  ('Gissah Memories', 'Gissah', 'Kuwait', 2021, 'Oriental Woody', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Miral-126290.html
  ('Gissah Miral', 'Gissah', 'Kuwait', 2020, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Modern-Heritage-126291.html
  ('Gissah Modern Heritage', 'Gissah', 'Kuwait', 2021, 'Oriental Woody', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Modern-Heritage-Fragrance-Mist-126334.html
  ('Gissah Modern Heritage Fragrance Mist', 'Gissah', 'Kuwait', 2022, 'Oriental Woody', 'oriental', array['Geranium', 'Oud'], array['Patchouli', 'Raspberry'], array['Woody Notes', 'Amber', 'Musk'], 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/momento-90ml-2414
  ('Gissah Momento', 'Gissah', 'Kuwait', 2025, 'Woody, Leather', 'woody', array['Cistus', 'Guaiac wood'], array['Raspberry', 'Indonesian Patchouli'], array['Caramel', 'Wood Notes', 'Leather'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Monarch-Fragrance-Mist-126333.html
  ('Gissah Monarch Fragrance Mist', 'Gissah', 'Kuwait', 2024, 'Oriental Gourmand', 'gourmand', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00115-montana-1740
  ('Gissah Montana', 'Gissah', 'Kuwait', 2022, 'Woody Balsamic', 'woody', array['Berries', 'Bergamot', 'Pimento'], array['Cashmeran', 'Oud Wood', 'Akigalawood'], array['Incense', 'Sandalwood', 'Cistus Absolute', 'Vetiver'], 'Gissah', 'approved'),
  -- https://beta.fragrantica.com/perfume/Gissah/Morpho-Fragrance-Mist-126293.html
  ('Gissah Morpho Fragrance Mist', 'Gissah', 'Kuwait', 2024, 'Woody Aquatic', 'woody', array['Bergamot', 'Mandarin Orange'], array['Blackcurrant', 'Sea Notes'], array['Sandalwood', 'Patchouli'], 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Mulberry-Fragrance-Mist-126335.html
  ('Gissah Mulberry Fragrance Mist', 'Gissah', 'Kuwait', 2025, 'Oriental Woody', 'oriental', array['Raspberry', 'Peach'], array['Vanilla', 'Incense'], array['Cedarwood', 'Leather'], 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00258-pure-perfume-no-1-roll-on-2512
  ('Gissah N°01 Pure', 'Gissah', 'Kuwait', 2026, 'Fresh Aquatic', 'fresh', null, null, null, 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00259-pure-perfume-no-2-roll-on-2513
  ('Gissah N°02 Pure', 'Gissah', 'Kuwait', 2026, 'Gourmand, Fruity, Amber', 'gourmand', null, null, null, 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00260-pure-perfume-no-3-roll-on-2514
  ('Gissah N°03 Pure', 'Gissah', 'Kuwait', 2026, 'Powdery, Sensual, Musky', 'floral', null, null, null, 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00261-pure-perfume-no-4-roll-on-2515
  ('Gissah N°04 Pure', 'Gissah', 'Kuwait', 2026, 'Fresh, Fruity, Sweet, Floral', 'fresh', null, null, null, 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00178-graphite-set-3x50ml-2297
  ('Gissah Nardo', 'Gissah', 'Kuwait', 2025, 'Citrus Woody', 'fresh', array['Mandarin', 'Ginger'], array['Lemon', 'Pink Pepper'], array['Amberwood', 'Patchouli'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00275-neo-bloom-set-2518
  ('Gissah Neo Bloom', 'Gissah', 'Kuwait', 2026, 'Floral, Fruity, Leathery', 'floral', array['Italian Bergamot', 'Blackcurrant', 'Pink Pepper'], array['Rose', 'Orange Blossom', 'Praline'], array['Indonesian Patchouli', 'Leather Accord', 'White Musk'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/nexus-90ml-2419
  ('Gissah Nexus', 'Gissah', 'Kuwait', 2024, 'Citrus, Sea Notes', 'fresh', array['Bergamot', 'Ginger'], array['Marine Accord', 'Jasmine'], array['Cedarwood', 'Patchouli'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00209-night-crown-hair-mist-2516
  ('Gissah Night Crown Hair Mist', 'Gissah', 'Kuwait', 2025, 'Woody, Warm, Aromatic and Spicy', 'woody', array['Cardamom', 'Pepper'], array['Lavender', 'Orris'], array['Cedarwood', 'Incense'], 'Gissah', 'approved'),
  -- https://alrashidgalleria.co.uk/shop/p/oasis50ml
  ('Gissah Oasis', 'Gissah', 'Kuwait', 2024, 'Citrus, Fruity', 'fresh', null, null, null, 'Al Rashid Galleria', 'approved'),
  -- https://kw.gissah.com/shop/ocean-side-hairmist-2425
  ('Gissah Ocean Side Hair Mist', 'Gissah', 'Kuwait', 2025, 'Fresh, Aquatic', 'fresh', array['Orange', 'Coconut'], array['Watermelon', 'Aquatic notes'], array['Woody Amber', 'Sandalwood'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Odyssey-126296.html
  ('Gissah Odyssey', 'Gissah', 'Kuwait', 2020, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://om.gissah.com/shop/g00314-omani-imperial-120-ml-2550
  ('Gissah Omani Imperial', 'Gissah', 'Kuwait', 2026, 'Woody', 'woody', array['Peony', 'Pepper'], array['Fig', 'Olibanum'], array['Leather', 'Musk', 'Oud'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00132-one-and-only-200-ml-2253
  ('Gissah One & Only', 'Gissah', 'Kuwait', 2024, 'Floral Fruity', 'floral', array['Bergamot', 'Passion Fruit', 'Peach'], array['Jasmine', 'Geranium Flower', 'Caramel'], array['Patchouli', 'Madagascar Ambergris', 'White Musk'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00320-oraneo-set-2629
  ('Gissah Oraneo', 'Gissah', 'Kuwait', 2026, 'Fresh Floral Musky', 'fresh', array['Blackcurrant', 'Bergamot', 'Peach'], array['Jasmine', 'Orange blossom', 'Lavender', 'Aquatic Notes'], array['Bourbon Vanilla', 'Musk', 'Coconut', 'Tonka'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Origins-126298.html
  ('Gissah Origins', 'Gissah', 'Kuwait', 2021, 'Leather', 'woody', null, null, null, 'Fragrantica', 'approved'),
  -- https://alrashidgalleria.co.uk/shop/p/oryx
  ('Gissah Oryx', 'Gissah', 'Kuwait', 2024, 'Oriental Leathery', 'oriental', null, null, null, 'Al Rashid Galleria', 'approved'),
  -- https://kw.gissah.com/shop/perhaps-peach-hairmist-2424
  ('Gissah Perhaps Peach Hair Mist', 'Gissah', 'Kuwait', 2025, 'Gourmand, Fruity', 'gourmand', array['Vanilla', 'Rose'], array['Geranium', 'Peach'], array['Mandarin', 'Patchouli'], 'Gissah', 'approved'),
  -- https://sa.gissah.com/shop/g00161-plato-eau-de-parfum-2556
  ('Gissah Plato', 'Gissah', 'Kuwait', 2024, 'Ambery, Woody', 'oriental', array['Mandarin', 'Cedarwood', 'Pimento'], array['Nutmeg', 'Iris'], array['Incense', 'Musk', 'Vetiver'], 'Gissah', 'approved'),
  -- https://qa.gissah.com/shop/g00311-qatari-imperial-120-ml-2549
  ('Gissah Qatari Imperial', 'Gissah', 'Kuwait', 2026, 'Floral', 'floral', array['Saffron', 'Red Fruits'], array['Rosemary', 'White Amber'], array['Vetiver', 'Tonka', 'Musk'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00178-graphite-set-3x50ml-2297
  ('Gissah Rogue', 'Gissah', 'Kuwait', 2025, 'Ambery Spicy', 'oriental', array['Caramel', 'Pepper'], array['Cardamom', 'Amber'], array['Tonka', 'Vanilla'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/saffron-silk-hairmist-2427
  ('Gissah Saffron Silk Hair Mist', 'Gissah', 'Kuwait', 2025, 'Spicy, Gourmand', 'gourmand', array['Brazilian Pink Pepper', 'Saffron'], array['Cardamom', 'Caramel'], array['Wood Notes', 'Vanilla', 'Musk'], 'Gissah', 'approved'),
  -- https://alrashidgalleria.co.uk/shop/p/sahara50ml
  ('Gissah Sahara', 'Gissah', 'Kuwait', 2024, 'Woody Floral', 'woody', null, null, null, 'Al Rashid Galleria', 'approved'),
  -- https://kw.gissah.com/shop/g00145-salvia-90-ml-2276
  ('Gissah Salvia', 'Gissah', 'Kuwait', 2024, 'Woody Fruity', 'woody', array['Patchouli', 'Rose'], array['Praline', 'Davana'], array['Wood Notes', 'Olibanum'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/sanad-set-2268
  ('Gissah Sanad', 'Gissah', 'Kuwait', 2024, 'Sweet Ambery Woody', 'oriental', array['Cardamom', 'Bergamot', 'Mandarin'], array['Caramel', 'Lavender', 'Lily of the Valley'], array['Patchouli', 'Amber', 'Cedarwood'], 'Gissah', 'approved'),
  -- https://sa.gissah.com/shop/g00310-saudi-imperial-120ml-2525
  ('Gissah Saudi Imperial', 'Gissah', 'Kuwait', 2026, 'Woody, Warm, Spicy, Ambery', 'woody', null, null, null, 'Gissah', 'approved'),
  -- https://qa.gissah.com/shop/sava-edp-1756
  ('Gissah Sava', 'Gissah', 'Kuwait', 2021, 'Woody Citrus Sweet', 'woody', array['Berries', 'Bitter Orange'], array['Praline', 'Cinnamon', 'Orris'], array['Madagascar Vanilla', 'Amber', 'Sandalwood'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Scarlet-Fragrance-Mist-126300.html
  ('Gissah Scarlet Fragrance Mist', 'Gissah', 'Kuwait', 2022, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/secret-blossom-2290
  ('Gissah Secret Blossom', 'Gissah', 'Kuwait', 2025, 'Floral, Fruity', 'floral', array['Bergamot', 'Pear'], array['Raspberry', 'Jasmine', 'Ylang-ylang'], array['Vanilla', 'Musk'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Senses-126209.html
  ('Gissah Senses', 'Gissah', 'Kuwait', 2021, 'Oriental Floral', 'oriental', null, null, null, 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Seraphina-126323.html
  ('Gissah Seraphina', 'Gissah', 'Kuwait', 2025, 'Floral Gourmand', 'gourmand', array['Bergamot', 'Pink Pepper', 'Mandarin'], array['Coconut', 'Jasmine', 'Gardenia', 'Rose', 'Tuberose'], array['Vanilla', 'Musk'], 'Fragrantica', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Serena-Fragrance-Mist-126330.html
  ('Gissah Serena Fragrance Mist', 'Gissah', 'Kuwait', 2025, 'Oriental Vanilla', 'gourmand', array['Almond', 'Peach'], array['Coconut', 'Honey'], array['Sandalwood', 'Vanilla'], 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/g00110-shades-of-love-eau-de-parfum-set-2522
  ('Gissah Shade 1', 'Gissah', 'Kuwait', 2023, 'Fruity, Floral, Woody', 'fresh', array['Pear', 'Bergamot'], array['White Flowers', 'Freesia', 'Orris'], array['Musk', 'Vanilla', 'Sandalwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00110-shades-of-love-eau-de-parfum-set-2522
  ('Gissah Shade 2', 'Gissah', 'Kuwait', 2023, 'Fruity, Floral, Oriental', 'fresh', array['Pineapple', 'Mandarin'], array['Lily of the Valley', 'Peach', 'Geranium'], array['Amber', 'Musk', 'Cedarwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00110-shades-of-love-eau-de-parfum-set-2522
  ('Gissah Shade 3', 'Gissah', 'Kuwait', 2023, 'Fruity, Floral, Woody', 'fresh', array['Apple', 'Bergamot'], array['Rose', 'Raspberry', 'Davana'], array['Praline', 'Patchouli', 'Leather'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/siena-valley-2295
  ('Gissah Siena Valley', 'Gissah', 'Kuwait', 2025, 'Floral, Woody, Gourmand', 'gourmand', array['Bergamot', 'Raspberry', 'Rosemary'], array['Caramel', 'Osmanthus', 'Jasmine'], array['Patchouli', 'Cedarwood', 'Leather'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00172-solar-set-edp-powder-1737
  ('Gissah Solar', 'Gissah', 'Kuwait', 2023, 'Floral Musky', 'floral', array['Lily of the Valley', 'Osmanthus', 'Pink pepper'], array['Rose', 'Raspberry'], array['Amber', 'Musk'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/sora-90ml-2416
  ('Gissah Sora', 'Gissah', 'Kuwait', 2024, 'Fruity, Floral, Woody', 'fresh', array['Raspberry', 'Peach'], array['Lily of the Valley', 'Rose'], array['Tonka', 'Sandalwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/tango-200-ml-tngw-2302
  ('Gissah Tango', 'Gissah', 'Kuwait', 2025, 'Fruity Woody Gourmand', 'gourmand', array['Mango', 'Orange', 'Pomelo'], array['Caramel', 'Jasmine', 'Vanilla'], array['Sage', 'Amber', 'Cedarwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00086-the-jewel-90-ml-1744
  ('Gissah The Jewel', 'Gissah', 'Kuwait', 2023, 'Woody Oriental', 'woody', array['Amyris', 'Cambodian Oud', 'Cedarwood'], array['Violet', 'Sandalwood'], array['White Amber', 'White Musk', 'Traditional Oud'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00238-titania-90ml-tr-tytny-2507
  ('Gissah Titania', 'Gissah', 'Kuwait', 2025, 'Citrus Floral Fruity', 'fresh', array['Orange', 'Peach', 'Pear'], array['Peony', 'Jasmine', 'Rose'], array['Vetiver', 'Tuberose'], 'Gissah', 'approved'),
  -- https://www.fragrantica.com/perfume/Gissah/Tuscany-Fragrance-Mist-127403.html
  ('Gissah Tuscany Fragrance Mist', 'Gissah', 'Kuwait', 2023, 'Floral Fruity Rose', 'floral', null, null, null, 'Fragrantica', 'approved'),
  -- https://kw.gissah.com/shop/vanilla-scoop-2422
  ('Gissah Vanilla Scoop Hair Mist', 'Gissah', 'Kuwait', 2025, 'Floral, Fruity', 'floral', array['Peach', 'Magnolia'], array['Orchid', 'Sandalwood'], array['Vanilla Madagascar', 'Amber'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/vesta-2274
  ('Gissah Vesta', 'Gissah', 'Kuwait', 2025, 'Sweet Musky', 'gourmand', array['Peach', 'Caramel'], array['Orange Flower', 'Vanilla'], array['Guaiac Wood', 'Musk'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/vitus-2281
  ('Gissah Vitus', 'Gissah', 'Kuwait', 2024, 'Citrus, Fruity, Floral', 'fresh', array['Lemon', 'Apple', 'Lavender'], array['White Flowers', 'Geranium'], array['Tonka Bean', 'Cedarwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/voila-2287
  ('Gissah Voilà!', 'Gissah', 'Kuwait', 2025, 'Floral Ambery Musky', 'floral', array['Mandarin', 'Orange Flower', 'Heliotrope'], array['Honey', 'Jasmine', 'Rose'], array['Musk', 'Amber'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/volt-200-ml-vwlt-2299
  ('Gissah Volt', 'Gissah', 'Kuwait', 2025, 'Citrus Aromatic Woody', 'fresh', array['Bergamot', 'Rosemary', 'Lavender'], array['Cypress', 'Vetiver'], array['Patchouli', 'Cedarwood'], 'Gissah', 'approved'),
  -- https://kw.gissah.com/shop/g00321-yelloneo-set-2630
  ('Gissah Yelloneo', 'Gissah', 'Kuwait', 2026, 'Fresh Powdery Gourmand', 'gourmand', array['Orchid', 'Heliotrope', 'Coconut Powder'], array['Lychee', 'Passion Fruit'], array['Vanilla', 'Musk', 'Palo Santo Wood'], 'Gissah', 'approved')
on conflict (name) do nothing;
