-- ============================================================
-- Migración: Agregar campo fragrance_purchased a order_items
-- ============================================================

USE grasse_db;

-- Agregar columna fragrance_purchased
ALTER TABLE order_items
ADD COLUMN fragrance_purchased BOOLEAN DEFAULT FALSE
COMMENT 'Indica si la fragancia de este item ya fue pedida a proveedores';

-- Verificar el cambio
SHOW COLUMNS FROM order_items WHERE Field = 'fragrance_purchased';

SELECT 'Migración completada: Campo "fragrance_purchased" agregado correctamente' AS mensaje;
