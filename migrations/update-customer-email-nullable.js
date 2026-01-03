import sequelize from '../config/database.js';

/**
 * Migración: Cambiar customer_email a nullable en orders
 *
 * Ahora el teléfono es obligatorio y el email opcional en ventas manuales
 */
async function updateCustomerEmailNullable() {
  try {
    console.log('🔄 Actualizando columna customer_email en orders...\n');

    // Cambiar la columna customer_email para permitir NULL
    await sequelize.query(`
      ALTER TABLE orders
      MODIFY COLUMN customer_email VARCHAR(255) NULL;
    `);

    console.log('✅ Columna customer_email actualizada a nullable');

    await sequelize.close();
    console.log('\n✅ Migración completada exitosamente');
  } catch (error) {
    console.error('❌ Error en la migración:', error);
    process.exit(1);
  }
}

updateCustomerEmailNullable();
