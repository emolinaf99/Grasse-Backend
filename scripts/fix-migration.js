import sequelize from '../config/database.js';

async function fixMigration() {
  try {
    console.log('🔧 Corrigiendo migración de base de datos...\n');

    // Step 1: Drop foreign key constraints from existing tables
    console.log('📝 Paso 1: Eliminando restricciones de claves foráneas...');

    try {
      await sequelize.query('ALTER TABLE product_variants DROP FOREIGN KEY IF EXISTS product_variants_ibfk_1');
      await sequelize.query('ALTER TABLE product_variants DROP FOREIGN KEY IF EXISTS product_variants_ibfk_2');
      await sequelize.query('ALTER TABLE product_variants DROP FOREIGN KEY IF EXISTS product_variants_ibfk_3');
      await sequelize.query('ALTER TABLE product_variants DROP FOREIGN KEY IF EXISTS product_variants_ibfk_4');
      console.log('✅ Restricciones eliminadas');
    } catch (error) {
      console.log('⚠️  Restricciones ya eliminadas o no existen');
    }

    // Step 2: Remove cart_items and order_items constraints first
    console.log('\n📝 Paso 2: Eliminando restricciones de cart_items y order_items...');
    try {
      await sequelize.query('ALTER TABLE cart_items DROP FOREIGN KEY cart_items_ibfk_2');
    } catch (e) { console.log('⚠️  cart_items_ibfk_2 no existe'); }
    try {
      await sequelize.query('ALTER TABLE cart_items DROP FOREIGN KEY cart_items_ibfk_3');
    } catch (e) { console.log('⚠️  cart_items_ibfk_3 no existe'); }
    try {
      await sequelize.query('ALTER TABLE cart_items DROP FOREIGN KEY cart_items_ibfk_4');
    } catch (e) { console.log('⚠️  cart_items_ibfk_4 no existe'); }
    try {
      await sequelize.query('ALTER TABLE order_items DROP FOREIGN KEY order_items_ibfk_2');
    } catch (e) { console.log('⚠️  order_items_ibfk_2 no existe'); }
    console.log('✅ Restricciones procesadas');

    // Step 3: Drop old tables (disable foreign key checks temporarily)
    console.log('\n📝 Paso 3: Eliminando tablas antiguas...');
    await sequelize.query('SET FOREIGN_KEY_CHECKS=0');
    await sequelize.query('DROP TABLE IF EXISTS product_variants');
    await sequelize.query('DROP TABLE IF EXISTS img_color_products');
    await sequelize.query('DROP TABLE IF EXISTS colors');
    await sequelize.query('DROP TABLE IF EXISTS products');
    await sequelize.query('SET FOREIGN_KEY_CHECKS=1');
    console.log('✅ Tablas antiguas eliminadas');

    // Step 4: Rename tables if they exist
    console.log('\n📝 Paso 4: Renombrando tablas...');
    try {
      // Check if type_sizes exists
      const [typeSizesCheck] = await sequelize.query("SHOW TABLES LIKE 'type_sizes'");
      if (typeSizesCheck.length > 0) {
        await sequelize.query('RENAME TABLE type_sizes TO type_volumes');
        console.log('✅ type_sizes → type_volumes');
      } else {
        console.log('⚠️  type_sizes no existe (ya renombrada o no existe)');
      }

      // Check if sizes exists
      const [sizesCheck] = await sequelize.query("SHOW TABLES LIKE 'sizes'");
      if (sizesCheck.length > 0) {
        await sequelize.query('RENAME TABLE sizes TO volumes');
        console.log('✅ sizes → volumes');
      } else {
        console.log('⚠️  sizes no existe (ya renombrada o no existe)');
      }

      // Update column name in volumes if needed
      try {
        await sequelize.query('ALTER TABLE volumes CHANGE COLUMN type_size_id type_volume_id INT NOT NULL');
        console.log('✅ Columna type_size_id renombrada');
      } catch (error) {
        console.log('⚠️  Columna ya renombrada o no existe');
      }
    } catch (error) {
      console.log('⚠️  Error renombrando tablas:', error.message);
    }

    // Step 5: Create new product_variants table
    console.log('\n📝 Paso 5: Creando nueva tabla product_variants...');
    await sequelize.query(`
      CREATE TABLE product_variants (
        id INT PRIMARY KEY AUTO_INCREMENT,
        fragrance_id INT NOT NULL,
        category_id INT NOT NULL,
        volume_id INT NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        discount_percentage DECIMAL(5, 2) DEFAULT 0,
        stock INT DEFAULT 0,
        sku VARCHAR(100) UNIQUE,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (fragrance_id) REFERENCES fragrances(id) ON DELETE CASCADE,
        FOREIGN KEY (category_id) REFERENCES categories(id),
        FOREIGN KEY (volume_id) REFERENCES volumes(id),
        UNIQUE KEY unique_variant (fragrance_id, category_id, volume_id),
        INDEX idx_fragrance_id (fragrance_id),
        INDEX idx_category_id (category_id),
        INDEX idx_volume_id (volume_id),
        INDEX idx_is_active (is_active),
        CHECK (price >= 0),
        CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
        CHECK (stock >= 0)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ Tabla product_variants creada');

    // Step 6: Update cart_items
    console.log('\n📝 Paso 6: Actualizando tabla cart_items...');
    await sequelize.query('TRUNCATE TABLE cart_items');

    // Drop old constraints and columns
    try {
      await sequelize.query('ALTER TABLE cart_items DROP FOREIGN KEY IF EXISTS cart_items_ibfk_2');
      await sequelize.query('ALTER TABLE cart_items DROP FOREIGN KEY IF EXISTS cart_items_ibfk_3');
      await sequelize.query('ALTER TABLE cart_items DROP FOREIGN KEY IF EXISTS cart_items_ibfk_4');
      await sequelize.query('ALTER TABLE cart_items DROP INDEX IF EXISTS user_id');
      await sequelize.query('ALTER TABLE cart_items DROP COLUMN IF EXISTS product_id');
      await sequelize.query('ALTER TABLE cart_items DROP COLUMN IF EXISTS size_id');
      await sequelize.query('ALTER TABLE cart_items DROP COLUMN IF EXISTS color_id');
    } catch (error) {
      console.log('⚠️  Algunas columnas/restricciones ya fueron eliminadas');
    }

    // Add new column if it doesn't exist
    try {
      const [columns] = await sequelize.query("SHOW COLUMNS FROM cart_items LIKE 'variant_id'");
      if (columns.length === 0) {
        await sequelize.query(`
          ALTER TABLE cart_items
            ADD COLUMN variant_id INT NOT NULL AFTER user_id,
            ADD FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE,
            ADD UNIQUE KEY unique_user_variant (user_id, variant_id),
            ADD INDEX idx_variant_id (variant_id)
        `);
        console.log('✅ Tabla cart_items actualizada');
      } else {
        console.log('✅ Tabla cart_items ya actualizada');
      }
    } catch (error) {
      console.log('⚠️  Error actualizando cart_items:', error.message);
    }

    // Step 7: Update order_items
    console.log('\n📝 Paso 7: Actualizando tabla order_items...');

    // Check if columns already exist
    const [variantIdCheck] = await sequelize.query("SHOW COLUMNS FROM order_items LIKE 'variant_id'");

    if (variantIdCheck.length === 0) {
      // Add new columns
      await sequelize.query(`
        ALTER TABLE order_items
          ADD COLUMN variant_id INT AFTER order_id,
          ADD COLUMN house_name VARCHAR(100) AFTER variant_id,
          ADD COLUMN fragrance_name VARCHAR(150) AFTER house_name,
          ADD COLUMN gender VARCHAR(20) AFTER fragrance_name,
          ADD COLUMN volume VARCHAR(50) AFTER gender,
          ADD COLUMN category VARCHAR(100) AFTER volume
      `);
      console.log('✅ Columnas nuevas agregadas a order_items');
    } else {
      console.log('✅ order_items ya tiene las columnas nuevas');
    }

    // Remove old columns if they exist
    try {
      await sequelize.query('ALTER TABLE order_items DROP FOREIGN KEY IF EXISTS order_items_ibfk_2');
      await sequelize.query('ALTER TABLE order_items DROP COLUMN IF EXISTS product_id');
      await sequelize.query('ALTER TABLE order_items DROP COLUMN IF EXISTS size');
      await sequelize.query('ALTER TABLE order_items DROP COLUMN IF EXISTS color');
    } catch (error) {
      console.log('⚠️  Columnas antiguas ya eliminadas');
    }

    // Add foreign key if needed
    try {
      await sequelize.query('ALTER TABLE order_items ADD FOREIGN KEY (variant_id) REFERENCES product_variants(id)');
      console.log('✅ Restricción de clave foránea agregada a order_items');
    } catch (error) {
      console.log('⚠️  Restricción de clave foránea ya existe');
    }

    console.log('\n✅ ¡Migración corregida exitosamente!');
    console.log('\n📋 Próximos pasos:');
    console.log('   1. Ejecutar: npm run dev (para verificar que el servidor inicia correctamente)');
    console.log('   2. Ejecutar: npm run seed-fragrances (opcional - para datos de ejemplo)\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error corrigiendo la migración:', error);
    process.exit(1);
  }
}

fixMigration();
