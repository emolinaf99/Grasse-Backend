import sequelize from '../config/database.js';

/**
 * Script para eliminar la tabla fragrance_images (las fragancias no llevan fotos)
 */

const dropFragranceImagesTable = async () => {
  try {
    console.log('🗑️  Eliminando tabla fragrance_images...');
    await sequelize.query('DROP TABLE IF EXISTS fragrance_images');
    console.log('✅ Tabla fragrance_images eliminada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
};

dropFragranceImagesTable();
