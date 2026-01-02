import sequelize from '../config/database.js';

/**
 * Migración: Permitir variant_id NULL en order_items (para ventas manuales)
 */
async function up() {
  const queryInterface = sequelize.getQueryInterface();

  console.log('📦 [MIGRATION] Modificando columna variant_id en order_items...');

  // Modificar columna variant_id para permitir NULL
  await queryInterface.sequelize.query(`
    ALTER TABLE order_items
    MODIFY COLUMN variant_id INT(11) NULL
  `);

  console.log('✅ [MIGRATION] Columna variant_id ahora permite NULL');
}

async function down() {
  const queryInterface = sequelize.getQueryInterface();

  console.log('📦 [MIGRATION] Revirtiendo cambios...');

  // Revertir columna variant_id a NOT NULL
  await queryInterface.sequelize.query(`
    ALTER TABLE order_items
    MODIFY COLUMN variant_id INT(11) NOT NULL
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
