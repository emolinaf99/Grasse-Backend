import sequelize from '../config/database.js';
import { QueryTypes } from 'sequelize';

/**
 * Migración: Agregar campo fragrance_amount a la tabla order_items
 *
 * Este campo almacena la cantidad de fragancia (en gramos) necesaria
 * para elaborar cada producto en el momento de la venta.
 */

async function addFragranceAmountToOrderItems() {
  try {
    console.log('🔄 Iniciando migración: agregar fragrance_amount a order_items...');

    // Verificar si la columna ya existe
    const [columns] = await sequelize.query(
      `SHOW COLUMNS FROM order_items LIKE 'fragrance_amount'`,
      { type: QueryTypes.SELECT }
    );

    if (columns) {
      console.log('⚠️  La columna fragrance_amount ya existe en order_items');
      return;
    }

    // Agregar la columna fragrance_amount
    await sequelize.query(`
      ALTER TABLE order_items
      ADD COLUMN fragrance_amount DECIMAL(10, 2) DEFAULT NULL
      COMMENT 'Cantidad de fragancia (en gramos) necesaria para este producto'
    `);

    console.log('✅ Columna fragrance_amount agregada exitosamente a order_items');

  } catch (error) {
    console.error('❌ Error en migración add-fragrance-amount-to-order-items:', error);
    throw error;
  }
}

// Ejecutar migración si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  addFragranceAmountToOrderItems()
    .then(() => {
      console.log('✅ Migración completada exitosamente');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error ejecutando migración:', error);
      process.exit(1);
    });
}

export default addFragranceAmountToOrderItems;
