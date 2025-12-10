import sequelize from '../config/database.js';

/**
 * Script para eliminar la tabla volumes (ya no se usa)
 */

const dropVolumesTable = async () => {
  try {
    console.log('🔍 Verificando foreign keys en product_variants...');

    // 1. Buscar constraint de volume_id en product_variants
    const [constraints] = await sequelize.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'product_variants'
      AND COLUMN_NAME = 'volume_id'
      AND REFERENCED_TABLE_NAME = 'volumes'
    `);

    // 2. Eliminar constraints encontrados
    for (const constraint of constraints) {
      console.log(`🗑️  Eliminando constraint ${constraint.CONSTRAINT_NAME}...`);
      await sequelize.query(`ALTER TABLE product_variants DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}`);
      console.log(`✅ Constraint eliminado`);
    }

    // 3. Verificar si la columna volume_id existe y eliminarla
    console.log('🔍 Verificando si existe columna volume_id...');
    const [columnCheck] = await sequelize.query(`
      SELECT COLUMN_NAME
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'product_variants'
      AND COLUMN_NAME = 'volume_id'
    `);

    if (columnCheck.length > 0) {
      console.log('🗑️  Eliminando columna volume_id de product_variants...');
      await sequelize.query(`ALTER TABLE product_variants DROP COLUMN volume_id`);
      console.log('✅ Columna volume_id eliminada');
    } else {
      console.log('ℹ️  Columna volume_id no existe, continuando...');
    }

    // 4. Eliminar tabla volumes
    console.log('🗑️  Eliminando tabla volumes...');
    await sequelize.query('DROP TABLE IF EXISTS volumes');
    console.log('✅ Tabla volumes eliminada exitosamente');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
};

dropVolumesTable();
