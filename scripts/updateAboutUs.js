import sequelize from '../config/database.js';

const updateAboutUs = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida.');

    // Actualizar el contenido de "About Us"
    const [results] = await sequelize.query(`
      UPDATE settings
      SET setting_value = '{"title":"GRASSE","content":"Descubre la elegancia en cada esencia. En Grasse, nos especializamos en fragancias de alta calidad inspiradas en las mejores casas de perfumería del mundo. Cada aroma cuenta una historia única, diseñada para acompañarte en cada momento especial.\\n\\nNuestra pasión es ofrecerte experiencias olfativas excepcionales que despiertan tus sentidos y realzan tu personalidad. Porque creemos que una fragancia no es solo un perfume, es una expresión de quién eres."}'
      WHERE setting_key = 'about_us'
    `);

    if (results.affectedRows > 0) {
      console.log('✅ Contenido "About Us" actualizado correctamente.');
    } else {
      console.log('⚠️ No se encontró la configuración "about_us", creándola...');

      await sequelize.query(`
        INSERT INTO settings (setting_key, setting_value, created_at, updated_at)
        VALUES (
          'about_us',
          '{"title":"GRASSE","content":"Descubre la elegancia en cada esencia. En Grasse, nos especializamos en fragancias de alta calidad inspiradas en las mejores casas de perfumería del mundo. Cada aroma cuenta una historia única, diseñada para acompañarte en cada momento especial.\\n\\nNuestra pasión es ofrecerte experiencias olfativas excepcionales que despiertan tus sentidos y realzan tu personalidad. Porque creemos que una fragancia no es solo un perfume, es una expresión de quién eres."}',
          NOW(),
          NOW()
        )
      `);

      console.log('✅ Configuración "about_us" creada correctamente.');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

updateAboutUs();
