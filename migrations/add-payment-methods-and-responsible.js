import sequelize from '../config/database.js';

/**
 * Migración: Agregar métodos de pago adicionales y campo payment_responsible
 */
async function up() {
  const queryInterface = sequelize.getQueryInterface();

  console.log('📦 [MIGRATION] Modificando columna payment_method...');

  // Modificar ENUM de payment_method para incluir efectivo, transferencia, credito
  await queryInterface.sequelize.query(`
    ALTER TABLE orders
    MODIFY COLUMN payment_method
    ENUM('pse', 'mercadopago', 'wompi', 'efectivo', 'transferencia', 'credito')
    NOT NULL;
  `);

  console.log('✅ [MIGRATION] Columna payment_method modificada');

  console.log('📦 [MIGRATION] Agregando columna payment_responsible...');

  // Agregar columna payment_responsible
  await queryInterface.addColumn('orders', 'payment_responsible', {
    type: sequelize.Sequelize.ENUM('Esteban', 'Susana', 'Javier'),
    allowNull: true,
    after: 'payment_method'
  });

  console.log('✅ [MIGRATION] Columna payment_responsible agregada');
}

async function down() {
  const queryInterface = sequelize.getQueryInterface();

  console.log('📦 [MIGRATION] Revirtiendo cambios...');

  // Eliminar columna payment_responsible
  await queryInterface.removeColumn('orders', 'payment_responsible');

  // Revertir ENUM de payment_method
  await queryInterface.sequelize.query(`
    ALTER TABLE orders
    MODIFY COLUMN payment_method
    ENUM('pse', 'mercadopago', 'wompi')
    NOT NULL;
  `);

  console.log('✅ [MIGRATION] Cambios revertidos');
}

// Ejecutar migración si se ejecuta directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión a base de datos establecida');

    await up();

    console.log('✅ Migración completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en migración:', error);
    process.exit(1);
  }
}

export { up, down };
