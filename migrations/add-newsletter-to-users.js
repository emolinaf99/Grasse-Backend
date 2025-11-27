import sequelize from '../config/database.js';

/**
 * Migración: Agregar campo newsletter a la tabla users
 *
 * Este campo indica si el usuario acepta recibir correos de marketing,
 * ofertas y novedades (cumplimiento GDPR)
 */

async function addNewsletterToUsers() {
  const transaction = await sequelize.transaction();

  try {
    console.log('🔄 Iniciando migración de campo newsletter...');

    // Agregar campo newsletter
    console.log('📝 Agregando columna newsletter...');
    try {
      await sequelize.query(`
        ALTER TABLE users
        ADD COLUMN newsletter BOOLEAN
        DEFAULT FALSE
        COMMENT 'Usuario acepta recibir emails de marketing y ofertas'
        AFTER email
      `, { transaction });
      console.log('✅ Columna newsletter agregada');
    } catch (err) {
      if (err.original?.errno === 1060) {
        console.log('⚠️  Columna newsletter ya existe');
      } else {
        throw err;
      }
    }

    await transaction.commit();

    // Verificar estructura
    console.log('\n📋 Campo newsletter agregado:');
    const [results] = await sequelize.query('DESCRIBE users');
    const newsletterField = results.filter(col => col.Field === 'newsletter');
    console.table(newsletterField);

    console.log('\n✅ ¡Migración completada exitosamente!');
    console.log('📧 Ahora los usuarios pueden optar por recibir newsletters');

  } catch (error) {
    await transaction.rollback();
    console.error('\n❌ Error durante la migración:', error);
    console.error('Error original:', error.original);
    throw error;
  }
}

// Ejecutar migración
addNewsletterToUsers()
  .then(() => {
    console.log('\n🎉 Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script falló:', error);
    process.exit(1);
  });
