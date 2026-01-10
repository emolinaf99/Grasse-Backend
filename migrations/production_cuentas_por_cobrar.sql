-- ============================================================
-- MIGRACIÓN: Sistema de Cuentas por Cobrar
-- Fecha: 2025-01-10
-- Descripción: Crea tabla payment_records y agrega campo amount_paid a orders
-- ============================================================

-- ============================================================
-- 1. AGREGAR CAMPO amount_paid A LA TABLA orders
-- ============================================================
-- Este campo rastrea el total pagado (suma de abonos) para cada orden

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS amount_paid DECIMAL(10, 2) DEFAULT 0
COMMENT 'Total pagado (suma de abonos)';

-- Si la sintaxis IF NOT EXISTS no funciona en tu versión de MySQL, usa esta alternativa:
-- Primero verifica si existe:
-- SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
-- WHERE TABLE_SCHEMA = 'grasse_db' AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'amount_paid';
-- Si no existe, ejecuta:
-- ALTER TABLE orders ADD COLUMN amount_paid DECIMAL(10, 2) DEFAULT 0 COMMENT 'Total pagado (suma de abonos)';


-- ============================================================
-- 2. CREAR TABLA payment_records
-- ============================================================
-- Esta tabla registra cada abono/pago parcial realizado a una orden

CREATE TABLE IF NOT EXISTS payment_records (
    id INT PRIMARY KEY AUTO_INCREMENT,

    -- Relación con la orden
    order_id INT NOT NULL,

    -- Monto del abono
    amount DECIMAL(10, 2) NOT NULL COMMENT 'Monto del abono',

    -- URL del comprobante de pago (obligatorio)
    receipt_url VARCHAR(500) NOT NULL COMMENT 'URL del comprobante de pago',

    -- Notas adicionales (opcional)
    notes TEXT COMMENT 'Notas adicionales del pago',

    -- Usuario que registró el pago
    registered_by INT NOT NULL COMMENT 'Usuario que registró el pago',

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    -- Foreign keys
    CONSTRAINT fk_payment_records_order
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_payment_records_user
        FOREIGN KEY (registered_by) REFERENCES users(id),

    -- Índices para optimizar consultas
    INDEX idx_payment_records_order_id (order_id),
    INDEX idx_payment_records_registered_by (registered_by),
    INDEX idx_payment_records_created_at (created_at)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Registro de abonos/pagos parciales para cuentas por cobrar';


-- ============================================================
-- 3. ACTUALIZAR amount_paid PARA ÓRDENES YA PAGADAS
-- ============================================================
-- Para órdenes que ya están marcadas como 'paid', establecer amount_paid = total

UPDATE orders
SET amount_paid = total
WHERE payment_status = 'paid'
AND (amount_paid IS NULL OR amount_paid = 0);


-- ============================================================
-- 4. VERIFICACIONES POST-MIGRACIÓN
-- ============================================================

-- Verificar que el campo amount_paid existe
SELECT
    COLUMN_NAME,
    DATA_TYPE,
    COLUMN_DEFAULT,
    COLUMN_COMMENT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
AND TABLE_NAME = 'orders'
AND COLUMN_NAME = 'amount_paid';

-- Verificar que la tabla payment_records existe
SELECT
    TABLE_NAME,
    TABLE_COMMENT
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = DATABASE()
AND TABLE_NAME = 'payment_records';

-- Contar órdenes actualizadas
SELECT
    COUNT(*) as ordenes_pagadas_actualizadas
FROM orders
WHERE payment_status = 'paid'
AND amount_paid = total;


-- ============================================================
-- INFORMACIÓN ADICIONAL
-- ============================================================
--
-- Cuentas por Cobrar: Son órdenes donde payment_method = 'credito'
-- y amount_paid < total (tienen saldo pendiente)
--
-- Para ver cuentas por cobrar:
-- SELECT
--     order_number,
--     total,
--     amount_paid,
--     (total - amount_paid) as saldo_pendiente,
--     created_at
-- FROM orders
-- WHERE payment_method = 'credito'
-- AND amount_paid < total
-- ORDER BY created_at ASC;
--
-- Para ver historial de pagos de una orden:
-- SELECT
--     pr.id,
--     pr.amount,
--     pr.receipt_url,
--     pr.notes,
--     pr.created_at,
--     u.name as registrado_por
-- FROM payment_records pr
-- LEFT JOIN users u ON pr.registered_by = u.id
-- WHERE pr.order_id = ?
-- ORDER BY pr.created_at DESC;
