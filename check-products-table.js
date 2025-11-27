import sequelize from './config/database.js';

async function checkProductsTable() {
  try {
    console.log('🔍 Checking products table structure...');

    const [columns] = await sequelize.query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_KEY
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'products'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('\n📋 Current columns in products table:');
    console.table(columns);

    // Check for volume_id specifically
    const volumeIdColumn = columns.find(col => col.COLUMN_NAME === 'volume_id');
    if (volumeIdColumn) {
      console.log('\n⚠️  WARNING: volume_id column STILL EXISTS in database!');

      // Check constraints
      const [constraints] = await sequelize.query(`
        SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'products'
        AND COLUMN_NAME = 'volume_id'
      `);

      if (constraints.length > 0) {
        console.log('\n🔗 Foreign key constraints on volume_id:');
        console.table(constraints);
      }
    } else {
      console.log('\n✅ volume_id column does NOT exist (good!)');
    }

    // Check for volume_amount and volume_unit
    const volumeAmount = columns.find(col => col.COLUMN_NAME === 'volume_amount');
    const volumeUnit = columns.find(col => col.COLUMN_NAME === 'volume_unit');

    console.log('\n📊 New volume fields status:');
    console.log('  volume_amount:', volumeAmount ? '✅ EXISTS' : '❌ MISSING');
    console.log('  volume_unit:', volumeUnit ? '✅ EXISTS' : '❌ MISSING');

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkProductsTable();
