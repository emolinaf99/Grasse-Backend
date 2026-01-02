import sequelize from '../config/database.js';
import { QueryTypes } from 'sequelize';

/**
 * Migración: Agregar campo fragrance_amount a la tabla products
 *
 * Este campo almacena la cantidad de fragancia (en gramos) necesaria
 * para elaborar cada producto.
 */

async function addFragranceAmountColumn() {
  try {
    console.log('🔄 Iniciando migración: agregar fragrance_amount a products...');

    // Verificar si la columna ya existe
    const [columns] = await sequelize.query(
      `SHOW COLUMNS FROM products LIKE 'fragrance_amount'`,
      { type: QueryTypes.SELECT }
    );

    if (columns) {
      console.log('⚠️  La columna fragrance_amount ya existe en products');
      return;
    }

    // Agregar la columna fragrance_amount
    await sequelize.query(`
      ALTER TABLE products
      ADD COLUMN fragrance_amount DECIMAL(10, 2) DEFAULT NULL
      COMMENT 'Cantidad de fragancia (en gramos) necesaria para elaborar este producto'
    `);

    console.log('✅ Columna fragrance_amount agregada exitosamente a products');

  } catch (error) {
    console.error('❌ Error en migración add-fragrance-amount-to-products:', error);
    throw error;
  }
}

// Ejecutar migración si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  addFragranceAmountColumn()
    .then(() => {
      console.log('✅ Migración completada exitosamente');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error ejecutando migración:', error);
      process.exit(1);
    });
}

export default addFragranceAmountColumn;
