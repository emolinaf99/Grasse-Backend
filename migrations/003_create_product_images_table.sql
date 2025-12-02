-- Migration: Create product_images table
-- Date: 2025-12-01
-- Description: Creates product_images table to support multiple images per product
--              - Main image (PNG for 360° viewer): is_main = true, sort_order = 0
--              - Gallery images (normal): is_main = false, sort_order = 1-4

USE grasse_db;

-- Create product_images table
CREATE TABLE IF NOT EXISTS product_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  is_main TINYINT(1) DEFAULT 0 COMMENT 'Indica si es la imagen principal del producto (PNG para 360°)',
  sort_order INT DEFAULT 0 COMMENT 'Orden de visualización: 0 = principal, 1-4 = galería',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  -- Foreign key constraint
  CONSTRAINT fk_product_images_product
    FOREIGN KEY (product_id)
    REFERENCES products(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  -- Indexes for better performance
  INDEX idx_product_id (product_id),
  INDEX idx_product_id_sort_order (product_id, sort_order),
  INDEX idx_product_id_is_main (product_id, is_main)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verificar que la tabla se creó correctamente
SELECT
  TABLE_NAME,
  TABLE_ROWS,
  CREATE_TIME
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'grasse_db'
  AND TABLE_NAME = 'product_images';

-- Mostrar estructura de la tabla
DESCRIBE product_images;
