-- ============================================================
-- Migración: Eliminar main_image de fragrances
-- Razón: Las fragancias son inspiraciones de marcas comerciales
--        y mostrar imágenes puede tener problemas de copyright
-- ============================================================

USE grasse_db;

-- Eliminar columna main_image de la tabla fragrances
ALTER TABLE fragrances
DROP COLUMN main_image;

-- Verificar cambios
DESCRIBE fragrances;

SELECT 'Columna main_image eliminada exitosamente de fragrances' AS mensaje;
