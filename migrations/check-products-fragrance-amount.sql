-- ============================================================
-- Verificar productos con fragrance_amount
-- ============================================================

USE grasse_db;

-- Ver todos los productos y su fragrance_amount
SELECT
    id,
    name,
    volume,
    fragrance_amount,
    created_at,
    updated_at
FROM products
ORDER BY updated_at DESC
LIMIT 20;

-- Contar cuántos productos tienen fragrance_amount
SELECT
    COUNT(*) as total_productos,
    COUNT(fragrance_amount) as con_fragrance_amount,
    COUNT(*) - COUNT(fragrance_amount) as sin_fragrance_amount
FROM products;

-- Ver productos con fragrance_amount NOT NULL
SELECT
    id,
    name,
    volume,
    fragrance_amount
FROM products
WHERE fragrance_amount IS NOT NULL
ORDER BY updated_at DESC;

SELECT 'Verificación completada' AS mensaje;
