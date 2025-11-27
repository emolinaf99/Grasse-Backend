-- Migration: Agregar columnas de Mercado Pago a la tabla orders
-- Fecha: 2025-11-02
-- Descripción: Agrega columnas necesarias para la integración de Mercado Pago

-- 1. Actualizar ENUM de payment_method para incluir 'mercadopago'
ALTER TABLE orders
MODIFY COLUMN payment_method ENUM('pse', 'mercadopago', 'wompi') NOT NULL;

-- 2. Agregar columna payment_preference_id
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS payment_preference_id VARCHAR(100) NULL
COMMENT 'ID de preferencia de Mercado Pago'
AFTER payment_status;

-- 3. Agregar columna payment_id
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS payment_id VARCHAR(100) NULL
COMMENT 'ID del pago en Mercado Pago'
AFTER payment_preference_id;

-- 4. Agregar columna payment_details
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS payment_details JSON NULL
COMMENT 'Detalles adicionales del pago (status_detail, payment_method_id, etc.)'
AFTER payment_id;

-- Verificar cambios
DESCRIBE orders;

-- Mensaje de confirmación
SELECT 'Migration completada exitosamente. Columnas de Mercado Pago agregadas.' AS mensaje;
