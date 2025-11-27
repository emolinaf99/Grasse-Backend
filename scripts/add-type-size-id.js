import sequelize from '../config/database.js';

async function addTypeSizeIdColumn() {
  try {
    console.log('🔧 Adding type_size_id column to categories table...');

    // Check if column exists
    const [columns] = await sequelize.query(`
      SELECT COLUMN_NAME
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'grasse_db'}'
      AND TABLE_NAME = 'categories'
      AND COLUMN_NAME = 'type_size_id'
    `);

    if (columns.length > 0) {
      console.log('✅ Column type_size_id already exists');
      process.exit(0);
    }

    // Add the column
    await sequelize.query(`
      ALTER TABLE categories
      ADD COLUMN type_size_id INT NULL,
      ADD FOREIGN KEY (type_size_id) REFERENCES type_volumes(id) ON DELETE SET NULL ON UPDATE CASCADE
    `);

    console.log('✅ Column type_size_id added successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

addTypeSizeIdColumn();
