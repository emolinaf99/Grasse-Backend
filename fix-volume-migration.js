import sequelize from './config/database.js';

/**
 * Migration script to remove old volume_id column from products table
 * This fixes the restart loop caused by Sequelize trying to sync old foreign key
 */

async function fixVolumeColumn() {
  try {
    console.log('🔧 Starting migration to remove volume_id column...');

    // Get table info to check if volume_id exists
    const [results] = await sequelize.query(`
      SELECT COLUMN_NAME
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'products'
      AND COLUMN_NAME = 'volume_id'
    `);

    if (results.length === 0) {
      console.log('✅ volume_id column does not exist. Nothing to do.');
      process.exit(0);
    }

    console.log('📋 Found volume_id column. Checking for foreign key constraints...');

    // Get foreign key constraint name
    const [constraints] = await sequelize.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
      AND TABLE_NAME = 'products'
      AND COLUMN_NAME = 'volume_id'
      AND REFERENCED_TABLE_NAME IS NOT NULL
    `);

    // Drop foreign key constraint if exists
    if (constraints.length > 0) {
      const constraintName = constraints[0].CONSTRAINT_NAME;
      console.log(`🗑️  Dropping foreign key constraint: ${constraintName}`);
      await sequelize.query(`ALTER TABLE products DROP FOREIGN KEY ${constraintName}`);
      console.log('✅ Foreign key constraint dropped successfully');
    }

    // Drop the volume_id column
    console.log('🗑️  Dropping volume_id column...');
    await sequelize.query(`ALTER TABLE products DROP COLUMN volume_id`);
    console.log('✅ volume_id column dropped successfully');

    console.log('🎉 Migration completed successfully!');
    console.log('👉 You can now restart the backend server');

    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

fixVolumeColumn();
