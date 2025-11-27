import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function cleanupOrphanConstraint() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3308,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'Ares442*',
      database: process.env.DB_NAME || 'grasse_db'
    });

    console.log('✅ Conectado a la base de datos');

    // Check for any constraints related to volume_id in products table
    const [constraints] = await connection.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = ?
      AND TABLE_NAME = 'products'
      AND COLUMN_NAME = 'volume_id'
      AND REFERENCED_TABLE_NAME IS NOT NULL
    `, [process.env.DB_NAME || 'grasse_db']);

    if (constraints.length === 0) {
      console.log('✅ No hay constraints huérfanos de volume_id');
    } else {
      for (const constraint of constraints) {
        console.log(`🗑️  Eliminando constraint: ${constraint.CONSTRAINT_NAME}`);
        await connection.query(`ALTER TABLE products DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}`);
        console.log(`✅ Constraint ${constraint.CONSTRAINT_NAME} eliminado`);
      }
    }

    // Check if volume_id column exists
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ?
      AND TABLE_NAME = 'products'
      AND COLUMN_NAME = 'volume_id'
    `, [process.env.DB_NAME || 'grasse_db']);

    if (columns.length > 0) {
      console.log('🗑️  Eliminando columna volume_id...');
      await connection.query(`ALTER TABLE products DROP COLUMN volume_id`);
      console.log('✅ Columna volume_id eliminada');
    } else {
      console.log('✅ Columna volume_id no existe');
    }

    console.log('🎉 Limpieza completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

cleanupOrphanConstraint();
