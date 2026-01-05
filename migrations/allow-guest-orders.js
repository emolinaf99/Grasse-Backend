/**
 * Migración: Permitir órdenes de usuarios invitados
 *
 * Modifica la tabla orders para permitir user_id NULL,
 * habilitando compras sin necesidad de crear una cuenta.
 */

import sequelize from '../config/database.js';

async function migrate() {
  const transaction = await sequelize.transaction();

  try {
    console.log('🔄 Iniciando migración: Permitir órdenes de invitados...');

    // Modificar columna user_id para permitir NULL
    await sequelize.query(`
      ALTER TABLE orders
      MODIFY COLUMN user_id INT NULL
    `, { transaction });

    console.log('✅ Columna user_id modificada: ahora permite NULL');

    await transaction.commit();
    console.log('✅ Migración completada exitosamente');
    process.exit(0);
  } catch (error) {
    await transaction.rollback();
    console.error('❌ Error en la migración:', error);
    process.exit(1);
  }
}

migrate();
