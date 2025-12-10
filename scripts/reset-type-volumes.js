import sequelize from '../config/database.js';
import TypeVolume from '../models/TypeVolume.js';

/**
 * Script para resetear la tabla type_volumes con las nuevas unidades
 */

const resetTypeVolumes = async () => {
  try {
    console.log('🔄 Iniciando reset de type_volumes...');

    // 1. Eliminar todos los registros existentes
    console.log('🗑️  Eliminando registros antiguos...');
    await TypeVolume.destroy({ where: {}, truncate: true });
    console.log('✅ Registros eliminados');

    // 2. Insertar las 14 unidades nuevas
    console.log('➕ Insertando nuevas unidades de medida...');
    const defaultTypeVolumes = [
      { description: 'Mililitros', abbreviation: 'ml' },
      { description: 'Gramos', abbreviation: 'gr' },
      { description: 'Unidad', abbreviation: 'ud' },
      { description: 'Kilogramos', abbreviation: 'kg' },
      { description: 'Litros', abbreviation: 'L' },
      { description: 'Onzas', abbreviation: 'oz' },
      { description: 'Centímetros', abbreviation: 'cm' },
      { description: 'Metros', abbreviation: 'm' },
      { description: 'Pulgadas', abbreviation: 'in' },
      { description: 'Libras', abbreviation: 'lb' },
      { description: 'Galones', abbreviation: 'gal' },
      { description: 'Piezas', abbreviation: 'pz' },
      { description: 'Cajas', abbreviation: 'caja' },
      { description: 'Paquetes', abbreviation: 'paq' }
    ];

    await TypeVolume.bulkCreate(defaultTypeVolumes);
    console.log('✅ Nuevas unidades insertadas');

    // 3. Mostrar resultado
    console.log('\n📊 Unidades de medida actuales:');
    const units = await TypeVolume.findAll({
      order: [['id', 'ASC']]
    });

    console.table(units.map(u => ({
      ID: u.id,
      Descripción: u.description,
      Abreviatura: u.abbreviation,
      Creado: u.created_at
    })));

    console.log('\n✅ Reset completado exitosamente!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error en el reset:', error);
    process.exit(1);
  }
};

// Ejecutar
resetTypeVolumes();
