-- ============================================================================
-- MIGRACIÓN: Permitir órdenes de usuarios invitados (Guest Checkout)
-- ============================================================================
--
-- Descripción:
-- Esta migración modifica la tabla 'orders' para permitir que la columna
-- user_id sea NULL, habilitando así las compras sin necesidad de que los
-- usuarios creen una cuenta o inicien sesión (guest checkout).
--
-- Fecha: 2026-01-04
-- Aplicación: Grasse Perfumería
--
-- IMPORTANTE:
-- - Hacer backup de la base de datos antes de ejecutar
-- - Esta migración es IDEMPOTENTE (se puede ejecutar múltiples veces)
-- - Verificar que la base de datos correcta esté seleccionada
--
-- ============================================================================

-- Usar la base de datos correcta (MODIFICAR SEGÚN EL NOMBRE EN PRODUCCIÓN)
-- USE grasse_production;

-- Verificar la estructura actual de la tabla orders
SELECT
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_KEY,
    COLUMN_DEFAULT
FROM
    information_schema.COLUMNS
WHERE
    TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'user_id';

-- Modificar la columna user_id para permitir valores NULL
ALTER TABLE orders
MODIFY COLUMN user_id INT NULL
COMMENT 'ID del usuario (NULL para compras de invitados)';

-- Verificar que el cambio se aplicó correctamente
SELECT
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_KEY,
    COLUMN_DEFAULT,
    COLUMN_COMMENT
FROM
    information_schema.COLUMNS
WHERE
    TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'user_id';

-- Verificar órdenes existentes (opcional)
-- Este query muestra si ya hay órdenes con user_id NULL
SELECT
    COUNT(*) as total_ordenes,
    SUM(CASE WHEN user_id IS NULL THEN 1 ELSE 0 END) as ordenes_invitados,
    SUM(CASE WHEN user_id IS NOT NULL THEN 1 ELSE 0 END) as ordenes_usuarios
FROM
    orders;

-- ============================================================================
-- NOTAS ADICIONALES:
-- ============================================================================
--
-- 1. IMPACTO:
--    - No afecta órdenes existentes
--    - Permite crear nuevas órdenes sin user_id
--    - La llave foránea se mantiene funcional (acepta NULL)
--
-- 2. COMPATIBILIDAD:
--    - Compatible con MySQL 5.7+
--    - Compatible con MariaDB 10.2+
--
-- 3. ROLLBACK:
--    Si necesitas revertir este cambio (NO RECOMENDADO si ya hay órdenes
--    de invitados), ejecuta:
--
--    -- ADVERTENCIA: Esto fallará si hay órdenes con user_id NULL
--    -- ALTER TABLE orders
--    -- MODIFY COLUMN user_id INT NOT NULL;
--
-- 4. VERIFICACIÓN POST-MIGRACIÓN:
--    - Verificar que el checkout funcione sin login
--    - Verificar que las órdenes se creen correctamente
--    - Verificar integración con MercadoPago para invitados
--
-- ============================================================================

-- FIN DE LA MIGRACIÓN
