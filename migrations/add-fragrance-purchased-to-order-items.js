/**
 * Migración: Agregar campo 'fragrance_purchased' a la tabla order_items
 *
 * Este campo indica si la fragancia de este item específico ya fue pedida
 * a proveedores, independientemente del estado general de la orden.
 *
 * Flujo:
 * - false (default): La fragancia aún no ha sido pedida
 * - true: La fragancia ya fue pedida a proveedores
 *
 * Esto permite tracking granular de fragancias en órdenes con múltiples items,
 * evitando doble pedido cuando solo algunas fragancias están agotadas.
 */

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function migrate() {
  let connection;

  try {
    // Crear conexión
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'grasse_db'
    });

    console.log('✅ Conectado a la base de datos');

    // Agregar columna fragrance_purchased a order_items
    await connection.query(`
      ALTER TABLE order_items
      ADD COLUMN fragrance_purchased BOOLEAN DEFAULT FALSE
      COMMENT 'Indica si la fragancia de este item ya fue pedida a proveedores'
    `);

    console.log('✅ Campo "fragrance_purchased" agregado correctamente a order_items');

    // Verificar el cambio
    const [columns] = await connection.query(`
      SHOW COLUMNS FROM order_items WHERE Field = 'fragrance_purchased'
    `);

    console.log('\n📋 Nueva columna:');
    console.log(columns[0]);

  } catch (error) {
    console.error('❌ Error en la migración:', error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n✅ Conexión cerrada');
    }
  }
}

// Ejecutar migración
migrate()
  .then(() => {
    console.log('\n✅ Migración completada exitosamente');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Migración fallida:', error);
    process.exit(1);
  });
