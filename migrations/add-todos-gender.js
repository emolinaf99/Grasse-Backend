/**
 * Migración: Agregar valor 'todos' al ENUM de gender
 *
 * Este script agrega el valor 'todos' al campo gender de las tablas:
 * - products
 * - fragrances
 *
 * El valor 'todos' permite que un producto pueda usar cualquier fragancia
 * sin importar el género de la fragancia.
 *
 * Ejecutar con: node migrations/add-todos-gender.js
 */

import sequelize from '../config/database.js';

const runMigration = async () => {
  console.log('🚀 Iniciando migración: Agregar "todos" al ENUM de gender...\n');

  try {
    // Verificar conexión
    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida\n');

    // 1. Modificar ENUM en tabla products
    console.log('📦 Modificando tabla products...');
    try {
      await sequelize.query(`
        ALTER TABLE products
        MODIFY COLUMN gender ENUM('masculino', 'femenino', 'unisex', 'todos')
        NOT NULL DEFAULT 'unisex'
      `);
      console.log('   ✅ Tabla products actualizada\n');
    } catch (error) {
      if (error.message.includes('already exists') || error.original?.code === 'ER_DUP_ENTRY') {
        console.log('   ⚠️  El valor "todos" ya existe en products\n');
      } else {
        throw error;
      }
    }

    // 2. Modificar ENUM en tabla fragrances
    console.log('🌸 Modificando tabla fragrances...');
    try {
      await sequelize.query(`
        ALTER TABLE fragrances
        MODIFY COLUMN gender ENUM('masculino', 'femenino', 'unisex', 'todos')
        NOT NULL DEFAULT 'unisex'
      `);
      console.log('   ✅ Tabla fragrances actualizada\n');
    } catch (error) {
      if (error.message.includes('already exists') || error.original?.code === 'ER_DUP_ENTRY') {
        console.log('   ⚠️  El valor "todos" ya existe en fragrances\n');
      } else {
        throw error;
      }
    }

    // 3. Verificar cambios
    console.log('🔍 Verificando cambios...');

    const [productsColumns] = await sequelize.query(`
      SHOW COLUMNS FROM products WHERE Field = 'gender'
    `);
    console.log('   Products gender:', productsColumns[0]?.Type);

    const [fragrancesColumns] = await sequelize.query(`
      SHOW COLUMNS FROM fragrances WHERE Field = 'gender'
    `);
    console.log('   Fragrances gender:', fragrancesColumns[0]?.Type);

    console.log('\n✅ Migración completada exitosamente');
    console.log('\n📝 Ahora puedes usar "todos" como valor de género para:');
    console.log('   - Productos que pueden llevar cualquier fragancia');
    console.log('   - Fragancias que son para cualquier género de producto');

  } catch (error) {
    console.error('\n❌ Error durante la migración:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
};

runMigration();
