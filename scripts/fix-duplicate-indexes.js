import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function fixDuplicateIndexes() {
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
    console.log('🔍 Buscando índices duplicados en tabla users...');

    // Get all indexes from users table
    const [indexes] = await connection.query(`
      SHOW INDEX FROM users
    `);

    console.log(`📊 Total de índices encontrados: ${indexes.length}`);

    // Group indexes by name
    const indexMap = new Map();
    for (const index of indexes) {
      if (index.Key_name === 'PRIMARY') continue; // Skip primary key

      if (!indexMap.has(index.Key_name)) {
        indexMap.set(index.Key_name, []);
      }
      indexMap.get(index.Key_name).push(index);
    }

    console.log(`📋 Índices únicos (sin PRIMARY): ${indexMap.size}`);

    // If there are many duplicate email indexes, drop them
    const emailIndexes = Array.from(indexMap.keys()).filter(name =>
      name.toLowerCase().includes('email')
    );

    if (emailIndexes.length > 1) {
      console.log(`🗑️  Encontrados ${emailIndexes.length} índices relacionados con email`);

      // Keep only the first one, drop the rest
      for (let i = 1; i < emailIndexes.length; i++) {
        try {
          console.log(`   Eliminando índice: ${emailIndexes[i]}`);
          await connection.query(`ALTER TABLE users DROP INDEX \`${emailIndexes[i]}\``);
          console.log(`   ✅ Eliminado`);
        } catch (err) {
          console.log(`   ⚠️  Error eliminando ${emailIndexes[i]}: ${err.message}`);
        }
      }
    }

    // List remaining indexes
    const [finalIndexes] = await connection.query(`SHOW INDEX FROM users`);
    console.log(`\n📊 Índices restantes: ${finalIndexes.length}`);

    // Show unique index names
    const uniqueNames = new Set(finalIndexes.map(idx => idx.Key_name));
    console.log(`📋 Nombres únicos: ${uniqueNames.size}`);
    console.log('   ', Array.from(uniqueNames).join(', '));

    console.log('\n🎉 Limpieza completada');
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

fixDuplicateIndexes();
