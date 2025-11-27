-- ============================================================
-- SEED DATA: Sample Fragrances and Variants
-- Date: 2025-01-04
-- Description: Inserts sample perfumes with their variants
-- ============================================================

USE dulcetienda;

-- ============================================================
-- Insert sample fragrances
-- ============================================================

-- Dior Sauvage (Masculino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  1, -- Dior
  'Sauvage',
  'Una fragancia fresca y especiada inspirada en espacios abiertos bajo el cielo. Radiante y crudo, el perfume mezcla especias con frescura cítrica.',
  'masculino',
  'Bergamota calabresa, Pimienta',
  'Geranio, Lavanda, Elemi, Pachulí',
  'Ambroxan, Cedro, Labdanum',
  'Eau de Toilette',
  TRUE,
  TRUE
);

-- Dior J'adore (Femenino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  1, -- Dior
  'J''adore',
  'Una fragancia floral moderna y opulenta que captura la esencia de la feminidad con un ramo de las flores más nobles.',
  'femenino',
  'Pera, Melón, Bergamota, Magnolia',
  'Rosa, Jazmín, Violeta, Fresia, Orquídea',
  'Ciruelo, Mora, Cedro, Vainilla',
  'Eau de Parfum',
  TRUE,
  TRUE
);

-- Chanel Bleu de Chanel (Masculino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  2, -- Chanel
  'Bleu de Chanel',
  'Una fragancia amaderada aromática que celebra la libertad masculina. Una composición atemporal y magnética.',
  'masculino',
  'Limón, Menta, Pomelo rosa, Notas marinas',
  'Jengibre, Jazmín, Notas ambarinas, Nuez moscada',
  'Cedro, Sándalo, Pachulí, Incienso, Almizcle blanco',
  'Eau de Parfum',
  TRUE,
  TRUE
);

-- Chanel Coco Mademoiselle (Femenino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  2, -- Chanel
  'Coco Mademoiselle',
  'Una fragancia oriental fresca y ambarina. Una doble personalidad vibrante y voluptuosa, con una persistencia increíble.',
  'femenino',
  'Naranja, Mandarina, Bergamota',
  'Jazmín, Rosa, Ylang-ylang, Litchi',
  'Pachulí, Vainilla, Vetiver, Almizcle blanco',
  'Eau de Parfum',
  TRUE,
  TRUE
);

-- Carolina Herrera Good Girl (Femenino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  3, -- Carolina Herrera
  'Good Girl',
  'Una fragancia oriental floral luminosa que celebra las múltiples facetas de la feminidad moderna. Audaz y elegante.',
  'femenino',
  'Almendra, Café, Limón',
  'Jazmín sambac, Tuberosa, Iris, Flor de naranjo',
  'Tonka, Cacao, Vainilla, Praliné, Sándalo, Almizcle, Cedro',
  'Eau de Parfum',
  TRUE,
  TRUE
);

-- Carolina Herrera 212 VIP Men (Masculino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  3, -- Carolina Herrera
  '212 VIP Men',
  'Una fragancia especiada y amaderada con un toque explosivo de vodka congelado. Para el hombre audaz y carismático.',
  'masculino',
  'Caviar de lima, Jengibre glacé, Pimienta rosa congelada',
  'Vodka, Menta helada, Especias calientes',
  'Ámbar real, Tonka de rey, Cuero',
  'Eau de Toilette',
  TRUE,
  FALSE
);

-- Paco Rabanne 1 Million (Masculino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  4, -- Paco Rabanne
  '1 Million',
  'Una fragancia especiada y amaderada cautivadora que seduce con su estela magnética. El aroma del éxito.',
  'masculino',
  'Pomelo, Menta, Mandarina roja',
  'Canela, Especias, Rosa',
  'Ámbar, Cuero, Notas amaderadas, Pachulí',
  'Eau de Toilette',
  TRUE,
  TRUE
);

-- Versace Eros (Masculino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  5, -- Versace
  'Eros',
  'Una fragancia oriental fresca y amaderada que interpreta el sublime exceso, combinando frescura extrema con notas cálidas y sensuales.',
  'masculino',
  'Menta, Limón italiano, Manzana verde',
  'Geranio, Ambroxan, Tonka',
  'Vainilla de Madagascar, Vetiver, Musgo de roble, Cedro de Virginia',
  'Eau de Toilette',
  TRUE,
  FALSE
);

-- Versace Bright Crystal (Femenino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  5, -- Versace
  'Bright Crystal',
  'Una fragancia floral fresca y vibrante. Una interpretación moderna de la feminidad elegante con destellos de sensualidad.',
  'femenino',
  'Granada, Yuzu',
  'Flor de loto, Peonía, Magnolia',
  'Ámbar vegetal, Almizcle, Caoba',
  'Eau de Toilette',
  TRUE,
  FALSE
);

-- Giorgio Armani Acqua di Giò (Masculino)
INSERT INTO fragrances (house_id, name, description, gender, top_notes, middle_notes, base_notes, concentration, is_active, is_featured)
VALUES (
  6, -- Giorgio Armani
  'Acqua di Giò',
  'Una fragancia acuática fresca y aromática inspirada por la belleza del mar Mediterráneo. Ligera y masculina.',
  'masculino',
  'Limón, Bergamota, Neroli, Mandarina verde',
  'Jazmín, Calone, Fresia, Cilantro, Violeta, Escaramujo, Romero, Persicaria',
  'Almizcle blanco, Cedro, Musgo de roble, Pachulí, Ámbar',
  'Eau de Toilette',
  TRUE,
  FALSE
);

-- ============================================================
-- Insert product variants for each fragrance
-- ============================================================

-- Get IDs for reference (these will vary, adjust as needed)
SET @perfume_category_id = (SELECT id FROM categories WHERE name = 'Perfumes' LIMIT 1);
SET @vol_50ml = (SELECT id FROM volumes WHERE name = '50ml' LIMIT 1);
SET @vol_100ml = (SELECT id FROM volumes WHERE name = '100ml' LIMIT 1);
SET @vol_150ml = (SELECT id FROM volumes WHERE name = '150ml' LIMIT 1);

-- Dior Sauvage variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (1, @perfume_category_id, @vol_50ml, 95000, 0, 50, 'DIOR-SAUVAGE-PERF-50ML', TRUE),
  (1, @perfume_category_id, @vol_100ml, 145000, 10, 30, 'DIOR-SAUVAGE-PERF-100ML', TRUE),
  (1, @perfume_category_id, @vol_150ml, 195000, 15, 20, 'DIOR-SAUVAGE-PERF-150ML', TRUE);

-- Dior J'adore variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (2, @perfume_category_id, @vol_50ml, 105000, 0, 40, 'DIOR-JADORE-PERF-50ML', TRUE),
  (2, @perfume_category_id, @vol_100ml, 160000, 0, 25, 'DIOR-JADORE-PERF-100ML', TRUE);

-- Chanel Bleu de Chanel variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (3, @perfume_category_id, @vol_50ml, 110000, 5, 35, 'CHANEL-BLEU-PERF-50ML', TRUE),
  (3, @perfume_category_id, @vol_100ml, 165000, 10, 20, 'CHANEL-BLEU-PERF-100ML', TRUE);

-- Chanel Coco Mademoiselle variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (4, @perfume_category_id, @vol_50ml, 115000, 0, 45, 'CHANEL-COCO-PERF-50ML', TRUE),
  (4, @perfume_category_id, @vol_100ml, 170000, 0, 30, 'CHANEL-COCO-PERF-100ML', TRUE);

-- Carolina Herrera Good Girl variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (5, @perfume_category_id, @vol_50ml, 125000, 0, 40, 'CH-GOODGIRL-PERF-50ML', TRUE),
  (5, @perfume_category_id, @vol_100ml, 180000, 15, 25, 'CH-GOODGIRL-PERF-100ML', TRUE);

-- Carolina Herrera 212 VIP Men variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (6, @perfume_category_id, @vol_50ml, 85000, 0, 50, 'CH-212VIP-PERF-50ML', TRUE),
  (6, @perfume_category_id, @vol_100ml, 130000, 10, 35, 'CH-212VIP-PERF-100ML', TRUE);

-- Paco Rabanne 1 Million variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (7, @perfume_category_id, @vol_50ml, 90000, 0, 60, 'PR-1MILLION-PERF-50ML', TRUE),
  (7, @perfume_category_id, @vol_100ml, 135000, 0, 40, 'PR-1MILLION-PERF-100ML', TRUE);

-- Versace Eros variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (8, @perfume_category_id, @vol_50ml, 80000, 10, 45, 'VERSACE-EROS-PERF-50ML', TRUE),
  (8, @perfume_category_id, @vol_100ml, 120000, 15, 30, 'VERSACE-EROS-PERF-100ML', TRUE);

-- Versace Bright Crystal variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (9, @perfume_category_id, @vol_50ml, 75000, 0, 55, 'VERSACE-BRIGHT-PERF-50ML', TRUE),
  (9, @perfume_category_id, @vol_100ml, 115000, 0, 35, 'VERSACE-BRIGHT-PERF-100ML', TRUE);

-- Giorgio Armani Acqua di Giò variants
INSERT INTO product_variants (fragrance_id, category_id, volume_id, price, discount_percentage, stock, sku, is_active) VALUES
  (10, @perfume_category_id, @vol_50ml, 95000, 0, 50, 'ARMANI-ACQUA-PERF-50ML', TRUE),
  (10, @perfume_category_id, @vol_100ml, 140000, 5, 30, 'ARMANI-ACQUA-PERF-100ML', TRUE);

-- ============================================================
-- SEED DATA COMPLETE
-- ============================================================

-- To verify the seed data, run:
SELECT
  h.name AS house,
  f.name AS fragrance,
  f.gender,
  COUNT(pv.id) AS variants_count
FROM fragrances f
JOIN houses h ON f.house_id = h.id
LEFT JOIN product_variants pv ON f.id = pv.fragrance_id
GROUP BY f.id, h.name, f.name, f.gender
ORDER BY h.name, f.name;

SELECT
  CONCAT(h.name, ' - ', f.name, ' (', v.name, ')') AS product,
  pv.price,
  pv.discount_percentage,
  pv.stock,
  pv.sku
FROM product_variants pv
JOIN fragrances f ON pv.fragrance_id = f.id
JOIN houses h ON f.house_id = h.id
JOIN volumes v ON pv.volume_id = v.id
ORDER BY h.name, f.name, v.name;
