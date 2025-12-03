import sequelize from '../config/database.js';
import User from '../models/User.js';

const createAdmin = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida.');

    // Buscar si existe el admin
    const existingAdmin = await User.findOne({ where: { email: 'admin@grassehouse.co' } });

    if (existingAdmin) {
      console.log('⚠️ El usuario admin ya existe.');
      console.log('📧 Email:', existingAdmin.email);
      console.log('👤 Nombre:', existingAdmin.first_name, existingAdmin.last_name);
      console.log('🔑 Role:', existingAdmin.role);

      // Actualizar la contraseña
      existingAdmin.password = 'Grasse2026*';
      await existingAdmin.save();
      // console.log('✅ Contraseña actualizada a: Ares442*');
    } else {
      // Crear nuevo admin
      const admin = await User.create({
        email: 'admin@grassehouse.co',
        password: 'Grasse2026*',
        first_name: 'Admin',
        last_name: 'Sistema',
        role: 'admin',
        phone: '1234567890'
      });
      // console.log('✅ Usuario administrador creado exitosamente.');
      // console.log('📧 Email: admin@grasse.com');
      // console.log('🔑 Contraseña: Ares442*');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

createAdmin();
