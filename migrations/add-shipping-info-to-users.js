import sequelize from '../config/database.js';

/**
 * Migración: Agregar campos de información de envío a la tabla users
 *
 * Campos agregados:
 * - country: País
 * - document: Número de documento
 * - address_details: Detalles adicionales de dirección
 * - department: Departamento/Estado
 */

async function addShippingInfoToUsers() {
  const transaction = await sequelize.transaction();

  try {
    console.log('🔄 Iniciando migración de información de envío...');

    // 1. Agregar country
    console.log('📝 Agregando columna country...');
    try {
      await sequelize.query(`
        ALTER TABLE users
        ADD COLUMN country VARCHAR(100) NULL
        DEFAULT 'Colombia'
        AFTER postal_code
      `, { transaction });
      console.log('✅ Columna country agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna country ya existe');
      } else {
        throw err;
      }
    }

    // 2. Agregar document
    console.log('📝 Agregando columna document...');
    try {
      await sequelize.query(`
        ALTER TABLE users
        ADD COLUMN document VARCHAR(20) NULL
        COMMENT 'Número de documento de identidad'
        AFTER phone
      `, { transaction });
      console.log('✅ Columna document agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna document ya existe');
      } else {
        throw err;
      }
    }

    // 3. Agregar address_details
    console.log('📝 Agregando columna address_details...');
    try {
      await sequelize.query(`
        ALTER TABLE users
        ADD COLUMN address_details VARCHAR(200) NULL
        COMMENT 'Detalles adicionales de dirección (apartamento, local, etc.)'
        AFTER address
      `, { transaction });
      console.log('✅ Columna address_details agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna address_details ya existe');
      } else {
        throw err;
      }
    }

    // 4. Agregar department
    console.log('📝 Agregando columna department...');
    try {
      await sequelize.query(`
        ALTER TABLE users
        ADD COLUMN department VARCHAR(100) NULL
        COMMENT 'Departamento o estado'
        AFTER city
      `, { transaction });
      console.log('✅ Columna department agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna department ya existe');
      } else {
        throw err;
      }
    }

    await transaction.commit();

    // Verificar estructura
    console.log('\n📋 Estructura actualizada de la tabla users:');
    const [results] = await sequelize.query('DESCRIBE users');
    const shippingFields = results.filter(col =>
      ['country', 'document', 'address', 'address_details', 'city', 'department', 'postal_code', 'phone'].includes(col.Field)
    );
    console.table(shippingFields);

    console.log('\n✅ ¡Migración completada exitosamente!');
    console.log('🎉 Ahora los usuarios pueden guardar su información de envío');

  } catch (error) {
    await transaction.rollback();
    console.error('\n❌ Error durante la migración:', error);
    console.error('Error original:', error.original);
    throw error;
  }
}

// Ejecutar migración
addShippingInfoToUsers()
  .then(() => {
    console.log('\n🎉 Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script falló:', error);
    process.exit(1);
  });
