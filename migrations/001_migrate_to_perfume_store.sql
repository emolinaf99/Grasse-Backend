-- ============================================================
-- MIGRATION: From Clothing Store to Perfume Store
-- Date: 2025-01-04
-- Description: Migrates database schema from sizes/colors to
--              houses/fragrances/volumes model
-- ============================================================

-- IMPORTANT: Make a backup before running this migration!
-- mysqldump -u your_user -p dulcetienda > backup_before_migration.sql

USE grasse_db;

-- ============================================================
-- STEP 1: Create backup tables
-- ============================================================

DROP TABLE IF EXISTS _backup_product_variants;
CREATE TABLE _backup_product_variants AS SELECT * FROM product_variants;

DROP TABLE IF EXISTS _backup_cart_items;
CREATE TABLE _backup_cart_items AS SELECT * FROM cart_items;

DROP TABLE IF EXISTS _backup_order_items;
CREATE TABLE _backup_order_items AS SELECT * FROM order_items;

-- ============================================================
-- STEP 2: Create new tables
-- ============================================================

-- Houses table (Marcas/Casas de perfumes)
DROP TABLE IF EXISTS houses;
CREATE TABLE houses (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  logo VARCHAR(255),
  country VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Fragrances table (Referencias de perfumes)
DROP TABLE IF EXISTS fragrances;
CREATE TABLE fragrances (
  id INT PRIMARY KEY AUTO_INCREMENT,
  house_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  gender ENUM('masculino', 'femenino', 'unisex') NOT NULL DEFAULT 'unisex',
  top_notes TEXT COMMENT 'Notas de salida separadas por comas',
  middle_notes TEXT COMMENT 'Notas de corazón separadas por comas',
  base_notes TEXT COMMENT 'Notas de fondo separadas por comas',
  concentration VARCHAR(50) COMMENT 'Eau de Toilette, Eau de Parfum, etc.',
  is_active BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  main_image VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (house_id) REFERENCES houses(id) ON DELETE CASCADE,
  UNIQUE KEY unique_fragrance_per_house_gender (house_id, name, gender),
  INDEX idx_house_id (house_id),
  INDEX idx_gender (gender),
  INDEX idx_is_active (is_active),
  INDEX idx_is_featured (is_featured)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Fragrance Images table
DROP TABLE IF EXISTS fragrance_images;
CREATE TABLE fragrance_images (
  id INT PRIMARY KEY AUTO_INCREMENT,
  fragrance_id INT NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  is_main BOOLEAN DEFAULT FALSE COMMENT 'Indica si es la imagen principal',
  sort_order INT DEFAULT 0 COMMENT 'Orden de visualización',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (fragrance_id) REFERENCES fragrances(id) ON DELETE CASCADE,
  INDEX idx_fragrance_id (fragrance_id),
  INDEX idx_fragrance_sort (fragrance_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- STEP 3: Rename existing tables
-- ============================================================

-- Rename type_sizes to type_volumes
RENAME TABLE type_sizes TO type_volumes;

-- Rename sizes to volumes
RENAME TABLE sizes TO volumes;

-- Update foreign key column names in volumes table
ALTER TABLE volumes
  CHANGE COLUMN type_size_id type_volume_id INT NOT NULL;

-- ============================================================
-- STEP 4: Drop old tables that won't be used
-- ============================================================

DROP TABLE IF EXISTS img_color_products;
DROP TABLE IF EXISTS colors;

-- ============================================================
-- STEP 5: Recreate product_variants table
-- ============================================================

DROP TABLE IF EXISTS product_variants;
CREATE TABLE product_variants (
  id INT PRIMARY KEY AUTO_INCREMENT,
  fragrance_id INT NOT NULL,
  category_id INT NOT NULL,
  volume_id INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  discount_percentage DECIMAL(5, 2) DEFAULT 0,
  stock INT DEFAULT 0,
  sku VARCHAR(100) UNIQUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (fragrance_id) REFERENCES fragrances(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (volume_id) REFERENCES volumes(id),
  UNIQUE KEY unique_variant (fragrance_id, category_id, volume_id),
  INDEX idx_fragrance_id (fragrance_id),
  INDEX idx_category_id (category_id),
  INDEX idx_volume_id (volume_id),
  INDEX idx_is_active (is_active),
  CHECK (price >= 0),
  CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- STEP 6: Update cart_items table
-- ============================================================

-- Clear existing cart items (they'll need to be re-added)
TRUNCATE TABLE cart_items;

-- Modify cart_items structure
ALTER TABLE cart_items
  DROP FOREIGN KEY IF EXISTS cart_items_ibfk_2,
  DROP FOREIGN KEY IF EXISTS cart_items_ibfk_3,
  DROP FOREIGN KEY IF EXISTS cart_items_ibfk_4,
  DROP INDEX IF EXISTS user_id,
  DROP COLUMN IF EXISTS product_id,
  DROP COLUMN IF EXISTS size_id,
  DROP COLUMN IF EXISTS color_id;

ALTER TABLE cart_items
  ADD COLUMN variant_id INT NOT NULL AFTER user_id,
  ADD FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE,
  ADD UNIQUE KEY unique_user_variant (user_id, variant_id),
  ADD INDEX idx_variant_id (variant_id);

-- ============================================================
-- STEP 7: Update order_items table
-- ============================================================

-- Add new columns to order_items
ALTER TABLE order_items
  ADD COLUMN variant_id INT AFTER order_id,
  ADD COLUMN house_name VARCHAR(100) AFTER variant_id,
  ADD COLUMN fragrance_name VARCHAR(150) AFTER house_name,
  ADD COLUMN gender VARCHAR(20) AFTER fragrance_name,
  ADD COLUMN volume VARCHAR(50) AFTER gender,
  ADD COLUMN category VARCHAR(100) AFTER volume;

-- Remove old columns
ALTER TABLE order_items
  DROP FOREIGN KEY IF EXISTS order_items_ibfk_2,
  DROP COLUMN IF EXISTS product_id,
  DROP COLUMN IF EXISTS size,
  DROP COLUMN IF EXISTS color;

-- Add foreign key for variant_id
ALTER TABLE order_items
  ADD FOREIGN KEY (variant_id) REFERENCES product_variants(id);

-- ============================================================
-- STEP 8: Update categories table (rename foreign key column)
-- ============================================================

-- Note: We keep the column name as type_size_id for now to maintain compatibility
-- It will be renamed to type_volume_id in a future update
-- ALTER TABLE categories
--   CHANGE COLUMN type_size_id type_volume_id INT;

-- ============================================================
-- STEP 9: Insert initial data
-- ============================================================

-- Clear existing type_volumes and volumes
DELETE FROM volumes;
DELETE FROM type_volumes;

-- Insert type_volumes (Tipos de medida)
INSERT INTO type_volumes (id, description) VALUES
  (1, 'Volumen para perfumes (ml)'),
  (2, 'Peso para cremas (gr)');

-- Insert volumes (Tamaños específicos)
INSERT INTO volumes (name, type_volume_id) VALUES
  ('30ml', 1),
  ('50ml', 1),
  ('100ml', 1),
  ('150ml', 1),
  ('200ml', 1),
  ('50gr', 2),
  ('100gr', 2),
  ('280gr', 2),
  ('500gr', 2);

-- Update categories to use perfume type_volume
UPDATE categories SET type_size_id = 1;

-- Clear existing categories and insert new ones
DELETE FROM categories;
INSERT INTO categories (name, description, type_size_id, is_active) VALUES
  ('Perfumes', 'Fragancias y perfumes de alta calidad', 1, TRUE),
  ('Cremas Hidratantes', 'Cremas para el cuidado de la piel', 2, TRUE),
  ('Colonias', 'Colonias refrescantes', 1, TRUE),
  ('Body Splash', 'Fragancias corporales ligeras', 1, TRUE);

-- Insert sample houses (Casas de perfumes)
INSERT INTO houses (name, description, country, is_active) VALUES
  ('Dior', 'Casa de alta costura francesa fundada en 1946 por Christian Dior', 'Francia', TRUE),
  ('Chanel', 'Marca de lujo francesa de moda y fragancias fundada por Coco Chanel', 'Francia', TRUE),
  ('Carolina Herrera', 'Marca de moda y fragancias venezolana-americana', 'Venezuela', TRUE),
  ('Paco Rabanne', 'Diseñador español de moda y fragancias conocido por sus creaciones innovadoras', 'España', TRUE),
  ('Versace', 'Casa de moda italiana de lujo fundada por Gianni Versace', 'Italia', TRUE),
  ('Giorgio Armani', 'Marca italiana de moda y fragancias de alta gama', 'Italia', TRUE),
  ('Calvin Klein', 'Marca americana de moda y fragancias', 'Estados Unidos', TRUE),
  ('Hugo Boss', 'Marca alemana de moda y fragancias', 'Alemania', TRUE);

-- ============================================================
-- STEP 10: Create upload directories (manual step)
-- ============================================================

-- Manual step: Create these directories on the server
-- mkdir -p backend/public/uploads/houses
-- mkdir -p backend/public/uploads/fragrances

-- ============================================================
-- MIGRATION COMPLETE
-- ============================================================

-- To verify the migration, run these queries:
-- SELECT * FROM houses;
-- SELECT * FROM type_volumes;
-- SELECT * FROM volumes;
-- SELECT * FROM categories;
-- SHOW TABLES;
-- DESCRIBE product_variants;
-- DESCRIBE cart_items;
-- DESCRIBE order_items;
