import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function removeTypeSizeIdColumn() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'grasse_db'
  });

  try {
    console.log('🔧 Conectado a la base de datos\n');

    // Check if column exists
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'grasse_db'}'
      AND TABLE_NAME = 'categories'
      AND COLUMN_NAME = 'type_size_id'
    `);

    if (columns.length > 0) {
      console.log('📊 Columna type_size_id existe, eliminando...');

      // Drop foreign key if exists
      const [constraints] = await connection.query(`
        SELECT CONSTRAINT_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'grasse_db'}'
        AND TABLE_NAME = 'categories'
        AND COLUMN_NAME = 'type_size_id'
        AND REFERENCED_TABLE_NAME IS NOT NULL
      `);

      if (constraints.length > 0) {
        const constraintName = constraints[0].CONSTRAINT_NAME;
        console.log(`   🗑️  Eliminando foreign key: ${constraintName}`);
        await connection.query(`ALTER TABLE categories DROP FOREIGN KEY \`${constraintName}\``);
      }

      // Drop the column
      console.log('   🗑️  Eliminando columna type_size_id');
      await connection.query('ALTER TABLE categories DROP COLUMN type_size_id');

      console.log('\n✅ Columna type_size_id eliminada exitosamente');
    } else {
      console.log('✅ La columna type_size_id no existe (ya fue eliminada)');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

removeTypeSizeIdColumn()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
