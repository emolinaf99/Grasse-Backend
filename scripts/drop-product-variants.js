import sequelize from '../config/database.js';

/**
 * Script para eliminar la tabla product_variants (tiene estructura antigua con volume_id)
 */

const dropProductVariantsTable = async () => {
  try {
    // 1. Buscar constraint de product_variant_id en order_items
    console.log('🔍 Verificando foreign keys en order_items...');
    const [constraints] = await sequelize.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'order_items'
      AND REFERENCED_TABLE_NAME = 'product_variants'
    `);

    // 2. Eliminar constraints encontrados
    for (const constraint of constraints) {
      console.log(`🗑️  Eliminando constraint ${constraint.CONSTRAINT_NAME}...`);
      await sequelize.query(`ALTER TABLE order_items DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}`);
      console.log(`✅ Constraint eliminado`);
    }

    // 3. Verificar si existe columna product_variant_id y eliminarla
    console.log('🔍 Verificando si existe columna product_variant_id...');
    const [columnCheck] = await sequelize.query(`
      SELECT COLUMN_NAME
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'order_items'
      AND COLUMN_NAME = 'product_variant_id'
    `);

    if (columnCheck.length > 0) {
      console.log('🗑️  Eliminando columna product_variant_id de order_items...');
      await sequelize.query(`ALTER TABLE order_items DROP COLUMN product_variant_id`);
      console.log('✅ Columna product_variant_id eliminada');
    } else {
      console.log('ℹ️  Columna product_variant_id no existe, continuando...');
    }

    // 4. Eliminar tabla product_variants
    console.log('🗑️  Eliminando tabla product_variants...');
    await sequelize.query('DROP TABLE IF EXISTS product_variants');
    console.log('✅ Tabla product_variants eliminada exitosamente');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
};

dropProductVariantsTable();
