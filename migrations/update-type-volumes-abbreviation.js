import sequelize from '../config/database.js';

/**
 * Script de migración para:
 * 1. Agregar columna 'abbreviation' a type_volumes
 * 2. Actualizar registros existentes con abreviaturas
 * 3. Agregar timestamps a type_volumes si no existen
 * 4. Insertar nuevas unidades de medida completas
 */

const migrate = async () => {
  try {
    console.log('🚀 Iniciando migración de unidades de medida...');

    // 1. Verificar si la columna abbreviation existe
    const [columns] = await sequelize.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'type_volumes'
      AND COLUMN_NAME = 'abbreviation'
    `);

    // 2. Agregar columna abbreviation si no existe
    if (columns.length === 0) {
      console.log('➕ Agregando columna abbreviation...');
      await sequelize.query(`
        ALTER TABLE type_volumes
        ADD COLUMN abbreviation VARCHAR(10) NULL
        COMMENT 'Abreviatura de la unidad (ml, gr, kg, etc.)'
      `);
      console.log('✅ Columna abbreviation agregada');
    } else {
      console.log('✓ Columna abbreviation ya existe');
    }

    // 3. Verificar y agregar timestamps si no existen
    const [createdAtCol] = await sequelize.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'type_volumes'
      AND COLUMN_NAME = 'created_at'
    `);

    if (createdAtCol.length === 0) {
      console.log('➕ Agregando timestamps...');
      await sequelize.query(`
        ALTER TABLE type_volumes
        ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      `);
      console.log('✅ Timestamps agregados');
    } else {
      console.log('✓ Timestamps ya existen');
    }

    // 4. Actualizar registros existentes con abreviaturas
    console.log('🔄 Actualizando registros existentes con abreviaturas...');

    const mappings = [
      { old: 'Mililitros (ml)', new: 'Mililitros', abbr: 'ml' },
      { old: 'Gramos (gr)', new: 'Gramos', abbr: 'gr' },
      { old: 'Volumen para perfumes (ml)', new: 'Mililitros', abbr: 'ml' },
      { old: 'Peso para cremas (gr)', new: 'Gramos', abbr: 'gr' }
    ];

    for (const mapping of mappings) {
      const [result] = await sequelize.query(`
        UPDATE type_volumes
        SET description = '${mapping.new}', abbreviation = '${mapping.abbr}'
        WHERE description = '${mapping.old}'
      `);
      if (result.affectedRows > 0) {
        console.log(`  ✓ Actualizado: "${mapping.old}" → "${mapping.new} (${mapping.abbr})"`);
      }
    }

    // 5. Insertar nuevas unidades de medida si no existen
    console.log('➕ Insertando nuevas unidades de medida...');

    const newUnits = [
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

    for (const unit of newUnits) {
      const [existing] = await sequelize.query(`
        SELECT id FROM type_volumes
        WHERE description = '${unit.description}' OR abbreviation = '${unit.abbreviation}'
      `);

      if (existing.length === 0) {
        await sequelize.query(`
          INSERT INTO type_volumes (description, abbreviation, created_at, updated_at)
          VALUES ('${unit.description}', '${unit.abbreviation}', NOW(), NOW())
        `);
        console.log(`  ✓ Insertado: ${unit.description} (${unit.abbreviation})`);
      } else {
        console.log(`  - Ya existe: ${unit.description} (${unit.abbreviation})`);
      }
    }

    // 6. Hacer NOT NULL la columna abbreviation después de llenar datos
    console.log('🔒 Haciendo columna abbreviation obligatoria...');
    await sequelize.query(`
      ALTER TABLE type_volumes
      MODIFY COLUMN abbreviation VARCHAR(10) NOT NULL
    `);
    console.log('✅ Columna abbreviation es ahora obligatoria');

    console.log('✅ Migración completada exitosamente!');
    console.log('\n📊 Resumen de unidades de medida:');

    const [units] = await sequelize.query(`
      SELECT id, description, abbreviation, created_at
      FROM type_volumes
      ORDER BY id
    `);

    console.table(units);

  } catch (error) {
    console.error('❌ Error en la migración:', error);
    throw error;
  }
};

// Ejecutar migración
migrate()
  .then(() => {
    console.log('🎉 Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Proceso fallido:', error);
    process.exit(1);
  });
