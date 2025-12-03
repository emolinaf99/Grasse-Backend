import sequelize from '../config/database.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import TypeVolume from '../models/TypeVolume.js';
import Volume from '../models/Volume.js';
import House from '../models/House.js';
import Fragrance from '../models/Fragrance.js';
import ProductImage from '../models/ProductImage.js';
import mysql from 'mysql2/promise';

// Importar asociaciones DESPUÉS de los modelos
import '../models/associations.js';

// Función para crear la base de datos si no existe
const createDatabaseIfNotExists = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'grasse_db'}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`✅ Base de datos '${process.env.DB_NAME || 'grasse_db'}' verificada/creada.`);
  } finally {
    await connection.end();
  }
};

export const initializeDatabase = async () => {
  try {
    // Crear la base de datos si no existe
    await createDatabaseIfNotExists();

    // Probar la conexión
    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida correctamente.');

    // TEMPORAL: Limpiar constraint huérfano de volume_id antes del sync
    try {
      console.log('🔧 Verificando y limpiando constraints huérfanos...');

      // Buscar CUALQUIER constraint relacionado con volume_id en products
      const [constraints] = await sequelize.query(`
        SELECT CONSTRAINT_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'products'
        AND COLUMN_NAME = 'volume_id'
        AND REFERENCED_TABLE_NAME IS NOT NULL
      `);

      for (const constraint of constraints) {
        console.log(`🗑️  Eliminando constraint ${constraint.CONSTRAINT_NAME}...`);
        await sequelize.query(`ALTER TABLE products DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}`);
        console.log(`✅ Constraint ${constraint.CONSTRAINT_NAME} eliminado`);
      }

      // Verificar si la columna volume_id existe y eliminarla
      const [columnCheck] = await sequelize.query(`
        SELECT COLUMN_NAME
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'products'
        AND COLUMN_NAME = 'volume_id'
      `);

      if (columnCheck.length > 0) {
        console.log('🗑️  Eliminando columna volume_id...');
        await sequelize.query(`ALTER TABLE products DROP COLUMN volume_id`);
        console.log('✅ Columna volume_id eliminada');
      }
    } catch (err) {
      console.log('⚠️  Error en limpieza de constraints:', err.message);
    }

    // Sincronizar modelos con la base de datos (crear tablas si no existen)
    // NOTA: alter: false evita que se acumulen foreign keys duplicadas en cada reinicio
    await sequelize.sync({ alter: false });
    console.log('✅ Tablas sincronizadas correctamente.');

    // Crear datos iniciales en orden (algunas funciones dependen de otras)
    const initPromise = async () => {
      await createDefaultTypeVolumes();
      await createDefaultVolumes();
      await createDefaultCategories();
      await createDefaultHouses();
      await createDefaultAdmin();
    };

    await Promise.race([
      initPromise(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout en inicialización')), 15000)
      )
    ]);

    console.log('✅ Base de datos inicializada correctamente.');
  } catch (error) {
    console.error('❌ Error inicializando la base de datos:', error);
    // No relanzar el error para que el servidor pueda continuar
    console.log('⚠️ Continuando sin inicialización completa...');
  }
};

const createDefaultTypeVolumes = async () => {
  try {
    const typeVolumesCount = await TypeVolume.count();

    if (typeVolumesCount === 0) {
      const defaultTypeVolumes = [
        { description: 'Volumen para perfumes (ml)' },
        { description: 'Peso para cremas (gr)' }
      ];

      await TypeVolume.bulkCreate(defaultTypeVolumes);
      console.log('✅ Tipos de volumen por defecto creados.');
    }
  } catch (error) {
    console.error('❌ Error creando tipos de volumen por defecto:', error);
  }
};

const createDefaultVolumes = async () => {
  try {
    const volumesCount = await Volume.count();

    if (volumesCount === 0) {
      // Obtener los IDs de los tipos de volumen
      const volumePerfumes = await TypeVolume.findOne({ where: { description: 'Volumen para perfumes (ml)' } });
      const pesoCremas = await TypeVolume.findOne({ where: { description: 'Peso para cremas (gr)' } });

      const defaultVolumes = [];

      // Volúmenes para perfumes
      if (volumePerfumes) {
        defaultVolumes.push(
          { name: '30ml', type_volume_id: volumePerfumes.id },
          { name: '50ml', type_volume_id: volumePerfumes.id },
          { name: '100ml', type_volume_id: volumePerfumes.id }
        );
      }

      // Pesos para cremas
      if (pesoCremas) {
        defaultVolumes.push(
          { name: '85gr', type_volume_id: pesoCremas.id },
          { name: '280gr', type_volume_id: pesoCremas.id }
        );
      }

      if (defaultVolumes.length > 0) {
        await Volume.bulkCreate(defaultVolumes);
        console.log('✅ Volúmenes por defecto creados.');
      }
    }
  } catch (error) {
    console.error('❌ Error creando volúmenes por defecto:', error);
  }
};

const createDefaultCategories = async () => {
  try {
    const categoriesCount = await Category.count();

    if (categoriesCount === 0) {
      // Obtener los IDs de los tipos de volumen
      const volumePerfumes = await TypeVolume.findOne({ where: { description: 'Volumen para perfumes (ml)' } });
      const pesoCremas = await TypeVolume.findOne({ where: { description: 'Peso para cremas (gr)' } });

      const defaultCategories = [
        {
          name: 'Perfumes',
          description: 'Fragancias exclusivas para todas las ocasiones',
          type: 'normal',
          sort_order: 1,
          type_size_id: volumePerfumes?.id
        },
        {
          name: 'Cremas Corporales',
          description: 'Cremas corporales para el cuidado de la piel',
          type: 'normal',
          sort_order: 2,
          type_size_id: pesoCremas?.id
        }
      ];

      await Category.bulkCreate(defaultCategories);
      console.log('✅ Categorías por defecto creadas.');
    }
  } catch (error) {
    console.error('❌ Error creando categorías por defecto:', error);
  }
};

const createDefaultHouses = async () => {
  try {
    const housesCount = await House.count();

    if (housesCount === 0) {
      const defaultHouses = [
        {
          name: 'Dior',
          description: 'Casa de moda francesa fundada en 1946',
          country: 'Francia'
        },
        {
          name: 'Chanel',
          description: 'Icónica casa francesa de moda y fragancias',
          country: 'Francia'
        },
        {
          name: 'Carolina Herrera',
          description: 'Elegancia y sofisticación venezolana',
          country: 'Venezuela'
        },
        {
          name: 'Versace',
          description: 'Lujo y glamour italiano',
          country: 'Italia'
        },
        {
          name: 'Dolce & Gabbana',
          description: 'Pasión italiana por la moda y las fragancias',
          country: 'Italia'
        },
        {
          name: 'Paco Rabanne',
          description: 'Innovación y modernidad española',
          country: 'España'
        },
        {
          name: 'Yves Saint Laurent',
          description: 'Revolución y elegancia francesa',
          country: 'Francia'
        },
        {
          name: 'Giorgio Armani',
          description: 'Sofisticación y estilo italiano',
          country: 'Italia'
        }
      ];

      await House.bulkCreate(defaultHouses);
      console.log('✅ Casas de perfumes por defecto creadas.');
    }
  } catch (error) {
    console.error('❌ Error creando casas de perfumes por defecto:', error);
  }
};

const createDefaultAdmin = async () => {
  try {
    const adminCount = await User.count({ where: { role: 'admin' } });

    if (adminCount === 0) {
      await User.create({
        email: 'admin@grassehouse.co',
        password: 'Grasse2026*',
        first_name: 'Admin',
        last_name: 'Sistema',
        role: 'admin',
        phone: '1234567890'
      });
      // console.log('✅ Usuario administrador por defecto creado.');
      // console.log('📧 Email: admin@grasse.com');
      // console.log('🔑 Contraseña: Ares442*');
    }
  } catch (error) {
    console.error('❌ Error creando usuario administrador:', error);
  }
};