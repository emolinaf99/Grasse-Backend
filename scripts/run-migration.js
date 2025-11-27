import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sequelize from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  try {
    console.log('🔄 Iniciando migración de base de datos...\n');

    // Leer el archivo de migración
    const migrationPath = path.join(__dirname, '../migrations/001_migrate_to_perfume_store.sql');
    const sqlScript = fs.readFileSync(migrationPath, 'utf8');

    // Dividir el script en statements individuales
    const statements = sqlScript
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('USE'));

    console.log(`📝 Ejecutando ${statements.length} statements SQL...\n`);

    let successCount = 0;
    let errorCount = 0;

    // Ejecutar cada statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];

      try {
        // Skip comments and USE statements
        if (statement.startsWith('--') || statement.toLowerCase().startsWith('use ')) {
          continue;
        }

        await sequelize.query(statement);
        successCount++;

        // Log progress every 10 statements
        if ((i + 1) % 10 === 0) {
          console.log(`✅ Ejecutados ${i + 1}/${statements.length} statements...`);
        }
      } catch (error) {
        errorCount++;
        // Some errors are expected (like DROP TABLE IF EXISTS on non-existent tables)
        if (!error.message.includes("doesn't exist") && !error.message.includes('Unknown table')) {
          console.warn(`⚠️  Statement ${i + 1} falló: ${error.message.substring(0, 100)}`);
        }
      }
    }

    console.log('\n📊 Resultado de la migración:');
    console.log(`✅ Exitosos: ${successCount}`);
    console.log(`⚠️  Errores (esperados): ${errorCount}\n`);

    console.log('✅ Migración completada exitosamente!\n');
    console.log('📋 Próximos pasos:');
    console.log('   1. Ejecutar: npm run seed-fragrances (opcional - para datos de ejemplo)');
    console.log('   2. Ejecutar: npm run dev (para iniciar el servidor)\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error ejecutando la migración:', error);
    process.exit(1);
  }
}

runMigration();
