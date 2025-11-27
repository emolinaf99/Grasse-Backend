import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function fixTypeVolumesIndexes() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3308,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'grasse_db'
  });

  try {
    console.log('🔧 Conectado a la base de datos');

    // Obtener todos los índices de type_volumes
    const [indexes] = await connection.query(`
      SHOW INDEX FROM type_volumes
    `);

    console.log(`📊 Total de índices en type_volumes: ${indexes.length}`);

    // Agrupar por nombre de índice
    const indexMap = new Map();
    for (const index of indexes) {
      if (!indexMap.has(index.Key_name)) {
        indexMap.set(index.Key_name, []);
      }
      indexMap.get(index.Key_name).push(index);
    }

    console.log(`📊 Índices únicos: ${indexMap.size}`);

    // Buscar índices duplicados para 'description'
    const descriptionIndexes = Array.from(indexMap.keys()).filter(name =>
      name.toLowerCase().includes('description')
    );

    if (descriptionIndexes.length > 1) {
      console.log(`🗑️  Encontrados ${descriptionIndexes.length} índices relacionados con description`);

      // Mantener solo el primero (generalmente 'description')
      for (let i = 1; i < descriptionIndexes.length; i++) {
        try {
          console.log(`   Eliminando índice: ${descriptionIndexes[i]}`);
          await connection.query(`ALTER TABLE type_volumes DROP INDEX \`${descriptionIndexes[i]}\``);
          console.log(`   ✅ Eliminado`);
        } catch (err) {
          console.log(`   ⚠️  Error eliminando ${descriptionIndexes[i]}: ${err.message}`);
        }
      }
    } else {
      console.log('✅ No se encontraron índices duplicados para description');
    }

    // Verificar índices finales
    const [finalIndexes] = await connection.query(`SHOW INDEX FROM type_volumes`);
    console.log(`\n✅ Índices finales en type_volumes: ${finalIndexes.length}`);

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

fixTypeVolumesIndexes()
  .then(() => {
    console.log('\n✅ Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
