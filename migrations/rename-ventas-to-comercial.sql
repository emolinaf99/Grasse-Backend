-- ============================================================
-- MIGRACIÓN: Renombrar rol 'ventas' a 'comercial'
-- Fecha: 2026-01-10
-- Descripción: Actualiza el rol de usuarios de 'ventas' a 'comercial'
-- ============================================================

-- ============================================================
-- EJECUTAR EN ORDEN - PASO A PASO
-- ============================================================

-- ============================================================
-- PASO 1: Agregar 'comercial' al ENUM (mantener 'ventas' temporalmente)
-- ============================================================

ALTER TABLE users
MODIFY COLUMN role
ENUM('admin', 'cliente', 'mayorista', 'ventas', 'comercial', 'logistica', 'produccion')
NOT NULL DEFAULT 'cliente';

-- ============================================================
-- PASO 2: Actualizar usuarios de 'ventas' a 'comercial'
-- ============================================================

SET SQL_SAFE_UPDATES = 0;

UPDATE users
SET role = 'comercial'
WHERE role = 'ventas';

SET SQL_SAFE_UPDATES = 1;

-- ============================================================
-- PASO 3: Verificar que no queden usuarios con rol 'ventas'
-- ============================================================

SELECT COUNT(*) as usuarios_ventas FROM users WHERE role = 'ventas';
-- Debe retornar 0

SELECT id, email, first_name, last_name, role FROM users WHERE role = 'comercial';
-- Debe mostrar los usuarios migrados

-- ============================================================
-- PASO 4 (OPCIONAL): Eliminar 'ventas' del ENUM
-- Solo ejecutar después de confirmar que no hay usuarios con ese rol
-- ============================================================

-- ALTER TABLE users
-- MODIFY COLUMN role
-- ENUM('admin', 'cliente', 'mayorista', 'comercial', 'logistica', 'produccion')
-- NOT NULL DEFAULT 'cliente';

-- ============================================================
-- INFORMACIÓN
-- ============================================================
-- Usuario por defecto: comercial@grassehouse.co / Grasse2026*
-- ============================================================
