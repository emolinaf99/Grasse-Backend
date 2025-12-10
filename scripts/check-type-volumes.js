import sequelize from '../config/database.js';
import TypeVolume from '../models/TypeVolume.js';

const checkTypeVolumes = async () => {
  try {
    console.log('🔍 Verificando tabla type_volumes...\n');

    // 1. Verificar estructura de la tabla
    const [structure] = await sequelize.query('DESCRIBE type_volumes');
    console.log('📋 Estructura de la tabla:');
    console.table(structure);

    // 2. Contar registros
    const count = await TypeVolume.count();
    console.log(`\n📊 Total de registros: ${count}`);

    // 3. Mostrar registros existentes
    if (count > 0) {
      const records = await TypeVolume.findAll({
        order: [['id', 'ASC']]
      });
      console.log('\n📝 Registros existentes:');
      console.table(records.map(r => ({
        ID: r.id,
        Descripción: r.description,
        Abreviatura: r.abbreviation || 'NULL',
        Creado: r.created_at || 'NULL'
      })));
    } else {
      console.log('\n⚠️  No hay registros en la tabla');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
};

checkTypeVolumes();
