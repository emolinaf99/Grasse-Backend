import sequelize from '../config/database.js';

async function runMigration() {
  try {
    console.log('🔄 Iniciando migración para Mercado Pago...');

    // 1. Actualizar ENUM de payment_method
    console.log('📝 Actualizando ENUM de payment_method...');
    await sequelize.query(`
      ALTER TABLE orders
      MODIFY COLUMN payment_method ENUM('pse', 'mercadopago', 'wompi') NOT NULL
    `);
    console.log('✅ ENUM actualizado');

    // 2. Agregar payment_preference_id
    console.log('📝 Agregando columna payment_preference_id...');
    try {
      await sequelize.query(`
        ALTER TABLE orders
        ADD COLUMN payment_preference_id VARCHAR(100) NULL
        COMMENT 'ID de preferencia de Mercado Pago'
        AFTER payment_status
      `);
      console.log('✅ Columna payment_preference_id agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna payment_preference_id ya existe, saltando...');
      } else {
        throw err;
      }
    }

    // 3. Agregar payment_id
    console.log('📝 Agregando columna payment_id...');
    try {
      await sequelize.query(`
        ALTER TABLE orders
        ADD COLUMN payment_id VARCHAR(100) NULL
        COMMENT 'ID del pago en Mercado Pago'
        AFTER payment_preference_id
      `);
      console.log('✅ Columna payment_id agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna payment_id ya existe, saltando...');
      } else {
        throw err;
      }
    }

    // 4. Agregar payment_details
    console.log('📝 Agregando columna payment_details...');
    try {
      await sequelize.query(`
        ALTER TABLE orders
        ADD COLUMN payment_details JSON NULL
        COMMENT 'Detalles adicionales del pago'
        AFTER payment_id
      `);
      console.log('✅ Columna payment_details agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna payment_details ya existe, saltando...');
      } else {
        throw err;
      }
    }

    // Verificar estructura de la tabla
    console.log('\n📋 Estructura actualizada de la tabla orders:');
    const [results] = await sequelize.query('DESCRIBE orders');
    console.table(results.filter(col =>
      col.Field.includes('payment') || col.Field === 'order_number'
    ));

    console.log('\n✅ ¡Migración completada exitosamente!');
    console.log('🎉 La base de datos está lista para usar Mercado Pago');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error durante la migración:', error);
    console.error('Error original:', error.original);
    process.exit(1);
  }
}

// Ejecutar migración
runMigration();
