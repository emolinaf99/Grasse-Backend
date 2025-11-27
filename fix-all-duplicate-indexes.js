import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function fixAllDuplicateIndexes() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'grasse_db'
  });

  try {
    console.log('🔧 Conectado a la base de datos\n');

    // Lista de tablas a verificar
    const tables = ['type_volumes', 'categories', 'houses'];

    for (const tableName of tables) {
      console.log(`\n${'='.repeat(80)}`);
      console.log(`📊 Procesando tabla: ${tableName}`);
      console.log('='.repeat(80));

      // Obtener todos los índices de la tabla
      const [indexes] = await connection.query(`SHOW INDEX FROM ${tableName}`);

      console.log(`   Total de índices: ${indexes.length}`);

      // Agrupar por nombre de índice
      const indexMap = new Map();
      for (const index of indexes) {
        if (!indexMap.has(index.Key_name)) {
          indexMap.set(index.Key_name, []);
        }
        indexMap.get(index.Key_name).push(index);
      }

      console.log(`   Índices únicos: ${indexMap.size}`);

      //  Encontrar y eliminar duplicados
      let totalRemoved = 0;
      for (const [indexName, columns] of indexMap.entries()) {
        if (indexName === 'PRIMARY') continue;

        // Buscar duplicados del mismo índice
        const duplicateIndexes = Array.from(indexMap.keys()).filter(name =>
          name !== 'PRIMARY' && name.startsWith(indexName + '_') ||
          (name !== indexName && name.replace(/_\d+$/, '') === indexName)
        );

        for (const dupIndex of duplicateIndexes) {
          try {
            console.log(`   🗑️  Eliminando índice duplicado: ${dupIndex}`);
            await connection.query(`ALTER TABLE ${tableName} DROP INDEX \`${dupIndex}\``);
            totalRemoved++;
          } catch (err) {
            console.log(`   ⚠️  Error eliminando ${dupIndex}: ${err.message}`);
          }
        }
      }

      // También eliminar índices numerados (name_2, name_3, etc.)
      const numberedIndexes = Array.from(indexMap.keys()).filter(name =>
        name !== 'PRIMARY' && /_\d+$/.test(name)
      );

      for (const numberedIndex of numberedIndexes) {
        try {
          console.log(`   🗑️  Eliminando índice numerado: ${numberedIndex}`);
          await connection.query(`ALTER TABLE ${tableName} DROP INDEX \`${numberedIndex}\``);
          totalRemoved++;
        } catch (err) {
          console.log(`   ⚠️  Error eliminando ${numberedIndex}: ${err.message}`);
        }
      }

      // Verificar índices finales
      const [finalIndexes] = await connection.query(`SHOW INDEX FROM ${tableName}`);
      const finalIndexMap = new Map();
      for (const index of finalIndexes) {
        if (!finalIndexMap.has(index.Key_name)) {
          finalIndexMap.set(index.Key_name, []);
        }
        finalIndexMap.get(index.Key_name).push(index);
      }

      console.log(`\n   ✅ Índices eliminados: ${totalRemoved}`);
      console.log(`   ✅ Índices finales en ${tableName}: ${finalIndexMap.size}`);
      console.log(`\n   📋 Índices actuales:`);
      for (const [name, cols] of finalIndexMap.entries()) {
        console.log(`      - ${name} (${cols.map(c => c.Column_name).join(', ')})`);
      }
    }

    console.log(`\n${'='.repeat(80)}`);
    console.log('✅ Proceso completado exitosamente');
    console.log('='.repeat(80));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

fixAllDuplicateIndexes()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
