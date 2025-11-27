import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function fixCategoriesIndexes() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'grasse_db'
  });

  try {
    console.log('🔧 Conectado a la base de datos');

    // Obtener todos los índices de categories
    const [indexes] = await connection.query(`
      SHOW INDEX FROM categories
    `);

    console.log(`📊 Total de índices en categories: ${indexes.length}`);

    // Agrupar por nombre de índice
    const indexMap = new Map();
    for (const index of indexes) {
      if (!indexMap.has(index.Key_name)) {
        indexMap.set(index.Key_name, []);
      }
      indexMap.get(index.Key_name).push(index);
    }

    console.log(`📊 Índices únicos: ${indexMap.size}`);

    // Buscar índices duplicados para 'name'
    const nameIndexes = Array.from(indexMap.keys()).filter(name =>
      name.toLowerCase().includes('name') && name !== 'PRIMARY'
    );

    if (nameIndexes.length > 1) {
      console.log(`🗑️  Encontrados ${nameIndexes.length} índices relacionados con name`);

      // Mantener solo el primero (generalmente 'name')
      for (let i = 1; i < nameIndexes.length; i++) {
        try {
          console.log(`   Eliminando índice: ${nameIndexes[i]}`);
          await connection.query(`ALTER TABLE categories DROP INDEX \`${nameIndexes[i]}\``);
          console.log(`   ✅ Eliminado`);
        } catch (err) {
          console.log(`   ⚠️  Error eliminando ${nameIndexes[i]}: ${err.message}`);
        }
      }
    } else {
      console.log('✅ No se encontraron índices duplicados para name');
    }

    // Verificar índices finales
    const [finalIndexes] = await connection.query(`SHOW INDEX FROM categories`);
    console.log(`\n✅ Índices finales en categories: ${finalIndexes.length}`);

    const finalIndexMap = new Map();
    for (const index of finalIndexes) {
      if (!finalIndexMap.has(index.Key_name)) {
        finalIndexMap.set(index.Key_name, []);
      }
      finalIndexMap.get(index.Key_name).push(index);
    }

    console.log('📋 Índices actuales:');
    for (const [name, cols] of finalIndexMap.entries()) {
      console.log(`   - ${name} (${cols.map(c => c.Column_name).join(', ')})`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

fixCategoriesIndexes()
  .then(() => {
    console.log('\n✅ Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
