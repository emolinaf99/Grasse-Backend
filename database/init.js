import sequelize from '../config/database.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import TypeVolume from '../models/TypeVolume.js';
import House from '../models/House.js';
import Fragrance from '../models/Fragrance.js';
import ProductImage from '../models/ProductImage.js';
import WholesaleRequest from '../models/WholesaleRequest.js';
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Obtener __dirname en ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Importar asociaciones DESPUÉS de los modelos
import '../models/associations.js';

// Función para crear carpetas de uploads necesarias
const createUploadDirectories = () => {
  const baseDir = path.join(__dirname, '..', 'public', 'uploads');

  const directories = [
    baseDir,
    path.join(baseDir, 'categories'),
    path.join(baseDir, 'products'),
    path.join(baseDir, 'houses'),
    path.join(baseDir, 'fragrances'),
    path.join(baseDir, 'banners'),
    path.join(baseDir, 'banner')
  ];

  directories.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`✅ Directorio creado: ${dir}`);
    }
  });

  console.log('✅ Directorios de uploads verificados/creados.');
};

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
    // Crear carpetas de uploads necesarias
    createUploadDirectories();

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
    // alter: true permite actualizar las columnas según los modelos
    await sequelize.sync({ alter: true });
    console.log('✅ Tablas sincronizadas correctamente (con alter: true).');

    // Crear datos iniciales en orden (algunas funciones dependen de otras)
    const initPromise = async () => {
      await createDefaultTypeVolumes();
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
      console.log('✅ Unidades de medida por defecto creadas.');
    }
  } catch (error) {
    console.error('❌ Error creando unidades de medida por defecto:', error);
  }
};

const createDefaultCategories = async () => {
  try {
    const categoriesCount = await Category.count();

    if (categoriesCount === 0) {
      // Obtener los IDs de las unidades de medida
      const mililitros = await TypeVolume.findOne({ where: { abbreviation: 'ml' } });
      const gramos = await TypeVolume.findOne({ where: { abbreviation: 'gr' } });

      if (!mililitros || !gramos) {
        console.error('❌ No se encontraron las unidades de medida requeridas');
        return;
      }

      const defaultCategories = [
        {
          name: 'Perfumes',
          description: 'Fragancias exclusivas para todas las ocasiones',
          type: 'normal',
          sort_order: 1,
          type_size_id: mililitros.id
        },
        {
          name: 'Cremas Corporales',
          description: 'Cremas corporales para el cuidado de la piel',
          type: 'normal',
          sort_order: 2,
          type_size_id: gramos.id
        }
      ];

      await Category.bulkCreate(defaultCategories);
      console.log('✅ Categorías por defecto creadas con unidades de medida:');
      console.log(`   - Perfumes: mililitros (ml)`);
      console.log(`   - Cremas Corporales: gramos (gr)`);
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