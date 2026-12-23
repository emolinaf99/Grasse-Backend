-- ============================================================
-- Migración: Agregar image a fragrances
-- Razón: mostrar la foto del perfume original en el que se inspira
--        cada fragancia (la sube el administrador desde el panel).
-- Nota:  el servidor también crea la columna solo al arrancar
--        (sequelize.sync con alter: true); este archivo sirve para
--        aplicarla a mano si hace falta.
-- ============================================================

USE grasse_db;

-- Ruta pública de la foto (/uploads/fragrances/archivo.webp). NULL = sin foto
ALTER TABLE fragrances
ADD COLUMN image VARCHAR(500) NULL
COMMENT 'Ruta pública de la foto del perfume original'
AFTER base_notes;

DESCRIBE fragrances;

SELECT 'Columna image agregada exitosamente a fragrances' AS mensaje;
