import sequelize from '../config/database.js';

/**
 * Migración: Crear tabla product_images
 *
 * Esta tabla almacena múltiples imágenes por producto:
 * - Imagen principal (PNG para 360°): is_main = true, sort_order = 0
 * - Imágenes de galería (normales): is_main = false, sort_order = 1-4
 */

async function createProductImagesTable() {
  const transaction = await sequelize.transaction();

  try {
    console.log('🔄 Iniciando migración de tabla product_images...');

    // Crear tabla product_images
    console.log('📝 Creando tabla product_images...');
    try {
      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS product_images (
          id INT AUTO_INCREMENT PRIMARY KEY,
          product_id INT NOT NULL,
          image_url VARCHAR(255) NOT NULL,
          is_main TINYINT(1) DEFAULT 0 COMMENT 'Indica si es la imagen principal del producto (PNG para 360°)',
          sort_order INT DEFAULT 0 COMMENT 'Orden de visualización: 0 = principal, 1-4 = galería',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

          -- Foreign key constraint
          CONSTRAINT fk_product_images_product
            FOREIGN KEY (product_id)
            REFERENCES products(id)
            ON DELETE CASCADE
            ON UPDATE CASCADE,

          -- Indexes for better performance
          INDEX idx_product_id (product_id),
          INDEX idx_product_id_sort_order (product_id, sort_order),
          INDEX idx_product_id_is_main (product_id, is_main)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `, { transaction });
      console.log('✅ Tabla product_images creada');
    } catch (err) {
      if (err.original?.errno === 1050) {
        console.log('⚠️  Tabla product_images ya existe');
      } else {
        throw err;
      }
    }

    await transaction.commit();

    // Verificar estructura
    console.log('\n📋 Estructura de la tabla product_images:');
    const [results] = await sequelize.query('DESCRIBE product_images');
    console.table(results);

    // Verificar que la foreign key existe
    console.log('\n🔗 Foreign Keys:');
    const [fks] = await sequelize.query(`
      SELECT
        CONSTRAINT_NAME,
        TABLE_NAME,
        COLUMN_NAME,
        REFERENCED_TABLE_NAME,
        REFERENCED_COLUMN_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = 'grasse_db'
        AND TABLE_NAME = 'product_images'
        AND REFERENCED_TABLE_NAME IS NOT NULL
    `);
    console.table(fks);

    console.log('\n✅ ¡Migración completada exitosamente!');
    console.log('🖼️  Ahora los productos pueden tener múltiples imágenes');
    console.log('   - Imagen principal (PNG para 360°)');
    console.log('   - Hasta 4 imágenes de galería');

  } catch (error) {
    await transaction.rollback();
    console.error('\n❌ Error durante la migración:', error);
    console.error('Error original:', error.original);
    throw error;
  }
}

// Ejecutar migración
createProductImagesTable()
  .then(() => {
    console.log('\n🎉 Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script falló:', error);
    process.exit(1);
  });
