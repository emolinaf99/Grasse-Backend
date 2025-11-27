import sequelize from '../config/database.js';

/**
 * Migración: Agregar campos de reset de contraseña a la tabla users
 *
 * Campos agregados:
 * - reset_password_token: Token para resetear contraseña
 * - reset_password_expires: Fecha de expiración del token
 */

async function addPasswordResetFields() {
  const transaction = await sequelize.transaction();

  try {
    console.log('🔄 Iniciando migración de campos de reset de contraseña...');

    // 1. Agregar reset_password_token
    console.log('📝 Agregando columna reset_password_token...');
    try {
      await sequelize.query(`
        ALTER TABLE users
        ADD COLUMN reset_password_token VARCHAR(255) NULL
        COMMENT 'Token para resetear contraseña'
      `, { transaction });
      console.log('✅ Columna reset_password_token agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna reset_password_token ya existe');
      } else {
        throw err;
      }
    }

    // 2. Agregar reset_password_expires
    console.log('📝 Agregando columna reset_password_expires...');
    try {
      await sequelize.query(`
        ALTER TABLE users
        ADD COLUMN reset_password_expires DATETIME NULL
        COMMENT 'Fecha de expiración del token'
      `, { transaction });
      console.log('✅ Columna reset_password_expires agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna reset_password_expires ya existe');
      } else {
        throw err;
      }
    }

    await transaction.commit();

    // Verificar estructura
    console.log('\n📋 Campos de reset de contraseña:');
    const [results] = await sequelize.query('DESCRIBE users');
    const resetFields = results.filter(col =>
      ['reset_password_token', 'reset_password_expires'].includes(col.Field)
    );
    console.table(resetFields);

    console.log('\n✅ ¡Migración completada exitosamente!');

  } catch (error) {
    await transaction.rollback();
    console.error('\n❌ Error durante la migración:', error);
    console.error('Error original:', error.original);
    throw error;
  }
}

// Ejecutar migración
addPasswordResetFields()
  .then(() => {
    console.log('\n🎉 Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script falló:', error);
    process.exit(1);
  });
