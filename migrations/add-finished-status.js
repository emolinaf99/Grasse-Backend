/**
 * Migración: Agregar estado 'finished' al ENUM de status en la tabla Orders
 *
 * Este script agrega el nuevo estado 'finished' (finalizado) que indica que
 * la producción ha terminado pero el pedido aún no ha sido enviado.
 *
 * Orden de estados:
 * 1. pending - Pendiente de confirmación
 * 2. confirmed - Confirmado, esperando producción
 * 3. processing - En producción
 * 4. finished - Producción terminada, esperando envío
 * 5. shipped - Enviado
 * 6. delivered - Entregado
 * 7. cancelled - Cancelado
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

    // Modificar el ENUM para agregar 'finished'
    await connection.query(`
      ALTER TABLE orders
      MODIFY COLUMN status ENUM(
        'pending',
        'confirmed',
        'processing',
        'finished',
        'shipped',
        'delivered',
        'cancelled'
      ) DEFAULT 'pending'
    `);

    console.log('✅ Estado "finished" agregado correctamente al ENUM de status');

    // Verificar el cambio
    const [columns] = await connection.query(`
      SHOW COLUMNS FROM orders WHERE Field = 'status'
    `);

    console.log('\n📋 Nueva definición de la columna status:');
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
