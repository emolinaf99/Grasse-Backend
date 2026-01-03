-- ============================================================
-- Script de verificación: fragrance_amount en order_items
-- ============================================================

USE grasse_db;

-- Ver la estructura de order_items
DESCRIBE order_items;

-- Verificar si existe la columna fragrance_amount
SELECT
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT,
    COLUMN_COMMENT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'grasse_db'
  AND TABLE_NAME = 'order_items'
  AND COLUMN_NAME = 'fragrance_amount';

-- Si no existe, crearla
-- ALTER TABLE order_items
-- ADD COLUMN fragrance_amount DECIMAL(10, 2) NULL
-- COMMENT 'Cantidad de fragancia (en gramos) necesaria para este producto';

-- Verificar los últimos registros de order_items
SELECT
    id,
    order_id,
    fragrance_name,
    volume,
    quantity,
    fragrance_amount,
    created_at
FROM order_items
ORDER BY created_at DESC
LIMIT 10;

SELECT 'Verificación completada' AS mensaje;
