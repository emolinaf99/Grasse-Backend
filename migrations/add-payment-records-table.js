/**
 * Migración: Crear tabla payment_records y agregar campo amount_paid a orders
 *
 * Esta migración implementa el sistema de cuentas por cobrar con:
 * - Tabla payment_records para registrar abonos/pagos parciales
 * - Campo amount_paid en orders para rastrear el total pagado
 */

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function migrate() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'grasse_db'
    });

    console.log('Conectado a la base de datos...');

    // 1. Agregar campo amount_paid a orders si no existe
    console.log('Verificando campo amount_paid en orders...');
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = ?
      AND TABLE_NAME = 'orders'
      AND COLUMN_NAME = 'amount_paid'
    `, [process.env.DB_NAME || 'grasse_db']);

    if (columns.length === 0) {
      console.log('Agregando campo amount_paid a orders...');
      await connection.execute(`
        ALTER TABLE orders
        ADD COLUMN amount_paid DECIMAL(10, 2) DEFAULT 0
        COMMENT 'Total pagado (suma de abonos)'
      `);
      console.log('Campo amount_paid agregado exitosamente');
    } else {
      console.log('Campo amount_paid ya existe');
    }

    // 2. Crear tabla payment_records si no existe
    console.log('Verificando tabla payment_records...');
    const [tables] = await connection.execute(`
      SELECT TABLE_NAME
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_SCHEMA = ?
      AND TABLE_NAME = 'payment_records'
    `, [process.env.DB_NAME || 'grasse_db']);

    if (tables.length === 0) {
      console.log('Creando tabla payment_records...');
      await connection.execute(`
        CREATE TABLE payment_records (
          id INT PRIMARY KEY AUTO_INCREMENT,
          order_id INT NOT NULL,
          amount DECIMAL(10, 2) NOT NULL COMMENT 'Monto del abono',
          receipt_url VARCHAR(500) NOT NULL COMMENT 'URL del comprobante de pago',
          notes TEXT COMMENT 'Notas adicionales del pago',
          registered_by INT NOT NULL COMMENT 'Usuario que registró el pago',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
          FOREIGN KEY (registered_by) REFERENCES users(id),
          INDEX idx_order_id (order_id),
          INDEX idx_registered_by (registered_by)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        COMMENT='Registro de abonos/pagos parciales para cuentas por cobrar'
      `);
      console.log('Tabla payment_records creada exitosamente');
    } else {
      console.log('Tabla payment_records ya existe');
    }

    // 3. Actualizar amount_paid para órdenes existentes que ya están pagadas
    console.log('Actualizando amount_paid para órdenes pagadas existentes...');
    const [result] = await connection.execute(`
      UPDATE orders
      SET amount_paid = total
      WHERE payment_status = 'paid'
      AND (amount_paid IS NULL OR amount_paid = 0)
    `);
    console.log(`${result.affectedRows} órdenes actualizadas`);

    console.log('Migración completada exitosamente');

  } catch (error) {
    console.error('Error en la migración:', error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

migrate().catch(console.error);
