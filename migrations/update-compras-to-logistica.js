import sequelize from '../config/database.js';

/**
 * Migración: Actualizar usuarios con rol 'compras' a 'logistica'
 *
 * Este script actualiza:
 * 1. El rol de 'compras' a 'logistica'
 * 2. El email de compras@grassehouse.co a logistica@grassehouse.co
 * 3. El apellido de 'Compras' a 'Logística'
 */

async function migrateComprasToLogistica() {
  try {
    console.log('🔄 Iniciando migración: Compras → Logística...');

    // Primero, actualizar el ENUM en la tabla users para incluir 'logistica' y eliminar 'compras'
    console.log('📝 Actualizando ENUM de roles...');

    await sequelize.query(`
      ALTER TABLE users
      MODIFY COLUMN role
      ENUM('admin', 'cliente', 'mayorista', 'ventas', 'logistica', 'produccion', 'compras')
    `);

    console.log('✅ ENUM actualizado temporalmente (incluye ambos roles)');

    // Actualizar usuarios con rol 'compras' a 'logistica'
    const [updateResult] = await sequelize.query(`
      UPDATE users
      SET
        role = 'logistica',
        email = REPLACE(email, 'compras@grassehouse.co', 'logistica@grassehouse.co'),
        last_name = REPLACE(last_name, 'Compras', 'Logística')
      WHERE role = 'compras'
    `);

    console.log(`✅ ${updateResult.affectedRows} usuario(s) actualizado(s) de 'compras' a 'logistica'`);

    // Ahora eliminar 'compras' del ENUM
    console.log('📝 Eliminando rol "compras" del ENUM...');

    await sequelize.query(`
      ALTER TABLE users
      MODIFY COLUMN role
      ENUM('admin', 'cliente', 'mayorista', 'ventas', 'logistica', 'produccion')
    `);

    console.log('✅ ENUM finalizado (sin rol "compras")');
    console.log('✅ Migración completada exitosamente');

  } catch (error) {
    console.error('❌ Error en la migración:', error);
    throw error;
  }
}

// Ejecutar si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  migrateComprasToLogistica()
    .then(() => {
      console.log('✅ Proceso completado');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Proceso fallido:', error);
      process.exit(1);
    });
}

export default migrateComprasToLogistica;
