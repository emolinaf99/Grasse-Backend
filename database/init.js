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

// Importar datos de casas y fragancias
const importDataPath = path.join(__dirname, '..', 'scripts', 'import-data.json');
let IMPORT_DATA = null;

try {
  if (fs.existsSync(importDataPath)) {
    const fileContent = fs.readFileSync(importDataPath, 'utf8');
    IMPORT_DATA = JSON.parse(fileContent);
    console.log(`✅ Datos de importación cargados: ${IMPORT_DATA.houses.length} casas, ${IMPORT_DATA.fragrances.length} fragancias`);
  }
} catch (error) {
  console.log('⚠️  No se pudieron cargar los datos de importación:', error.message);
}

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
    path.join(baseDir, 'banner'),
    path.join(baseDir, 'payment_receipts')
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

    // Actualizar tabla orders con nuevos métodos de pago y responsable
    try {
      console.log('🔧 Actualizando esquema de orders (payment_method y payment_responsible)...');

      // Verificar si la tabla orders existe
      const [tables] = await sequelize.query(`
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'orders'
      `);

      if (tables.length > 0) {
        // Permitir user_id NULL para compras de invitados
        await sequelize.query(`
          ALTER TABLE orders
          MODIFY COLUMN user_id INT NULL
        `);
        console.log('✅ user_id en orders ahora permite NULL (compras de invitados)');

        // Actualizar ENUM de payment_method para incluir nuevos métodos
        await sequelize.query(`
          ALTER TABLE orders
          MODIFY COLUMN payment_method
          ENUM('pse', 'mercadopago', 'wompi', 'efectivo', 'transferencia', 'credito')
          NOT NULL
        `);
        console.log('✅ payment_method actualizado con nuevos métodos de pago');

        // Verificar si la columna payment_responsible existe
        const [columnCheck] = await sequelize.query(`
          SELECT COLUMN_NAME
          FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
          AND TABLE_NAME = 'orders'
          AND COLUMN_NAME = 'payment_responsible'
        `);

        // Agregar columna payment_responsible si no existe
        if (columnCheck.length === 0) {
          await sequelize.query(`
            ALTER TABLE orders
            ADD COLUMN payment_responsible ENUM('Esteban', 'Susana', 'Javier')
            AFTER payment_method
          `);
          console.log('✅ Columna payment_responsible agregada');
        } else {
          console.log('ℹ️  Columna payment_responsible ya existe');
        }
      } else {
        console.log('ℹ️  Tabla orders no existe aún, se creará con sync()');
      }
    } catch (err) {
      console.log('⚠️  Error actualizando orders:', err.message);
    }

    // Actualizar tabla order_items para permitir variant_id null (ventas manuales)
    try {
      console.log('🔧 Actualizando order_items (variant_id nullable)...');

      // Verificar si la tabla order_items existe
      const [tables] = await sequelize.query(`
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'order_items'
      `);

      if (tables.length > 0) {
        // Modificar columna variant_id para permitir NULL
        await sequelize.query(`
          ALTER TABLE order_items
          MODIFY COLUMN variant_id INT(11) NULL
        `);
        console.log('✅ variant_id en order_items ahora permite NULL (ventas manuales)');
      } else {
        console.log('ℹ️  Tabla order_items no existe aún, se creará con sync()');
      }
    } catch (err) {
      console.log('⚠️  Error actualizando order_items:', err.message);
    }

    // Agregar columna fragrance_purchased a order_items (tracking granular de compras)
    try {
      console.log('🔧 Actualizando order_items (agregando fragrance_purchased)...');

      // Verificar si la tabla order_items existe
      const [tables] = await sequelize.query(`
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'order_items'
      `);

      if (tables.length > 0) {
        // Verificar si la columna fragrance_purchased existe
        const [columnCheck] = await sequelize.query(`
          SELECT COLUMN_NAME
          FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
          AND TABLE_NAME = 'order_items'
          AND COLUMN_NAME = 'fragrance_purchased'
        `);

        // Agregar columna fragrance_purchased si no existe
        if (columnCheck.length === 0) {
          await sequelize.query(`
            ALTER TABLE order_items
            ADD COLUMN fragrance_purchased TINYINT(1) DEFAULT 0
            COMMENT 'Indica si la fragancia de este item ya fue pedida a proveedores'
          `);
          console.log('✅ Columna fragrance_purchased agregada a order_items');
        } else {
          console.log('ℹ️  Columna fragrance_purchased ya existe en order_items');
        }
      } else {
        console.log('ℹ️  Tabla order_items no existe aún, se creará con sync()');
      }
    } catch (err) {
      console.log('⚠️  Error actualizando order_items (fragrance_purchased):', err.message);
    }

    // Agregar columna fragrance_amount a la tabla products
    try {
      console.log('🔧 Actualizando products (agregando fragrance_amount)...');

      // Verificar si la tabla products existe
      const [tables] = await sequelize.query(`
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'products'
      `);

      if (tables.length > 0) {
        // Verificar si la columna fragrance_amount existe
        const [columnCheck] = await sequelize.query(`
          SELECT COLUMN_NAME
          FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
          AND TABLE_NAME = 'products'
          AND COLUMN_NAME = 'fragrance_amount'
        `);

        // Agregar columna fragrance_amount si no existe
        if (columnCheck.length === 0) {
          await sequelize.query(`
            ALTER TABLE products
            ADD COLUMN fragrance_amount DECIMAL(10, 2) DEFAULT NULL
            COMMENT 'Cantidad de fragancia (en gramos) necesaria para elaborar este producto'
          `);
          console.log('✅ Columna fragrance_amount agregada a products');
        } else {
          console.log('ℹ️  Columna fragrance_amount ya existe en products');
        }
      } else {
        console.log('ℹ️  Tabla products no existe aún, se creará con sync()');
      }
    } catch (err) {
      console.log('⚠️  Error actualizando products:', err.message);
    }

    // Agregar columna amount_paid a orders (sistema de cuentas por cobrar)
    try {
      console.log('🔧 Actualizando orders (agregando amount_paid para cuentas por cobrar)...');

      // Verificar si la tabla orders existe
      const [tables] = await sequelize.query(`
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'orders'
      `);

      if (tables.length > 0) {
        // Verificar si la columna amount_paid existe
        const [columnCheck] = await sequelize.query(`
          SELECT COLUMN_NAME
          FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
          AND TABLE_NAME = 'orders'
          AND COLUMN_NAME = 'amount_paid'
        `);

        // Agregar columna amount_paid si no existe
        if (columnCheck.length === 0) {
          await sequelize.query(`
            ALTER TABLE orders
            ADD COLUMN amount_paid DECIMAL(10, 2) DEFAULT 0
            COMMENT 'Total pagado (suma de abonos)'
          `);
          console.log('✅ Columna amount_paid agregada a orders');

          // Actualizar órdenes existentes que ya están pagadas
          await sequelize.query(`
            UPDATE orders
            SET amount_paid = total
            WHERE id > 0
            AND payment_status = 'paid'
            AND (amount_paid IS NULL OR amount_paid = 0)
          `);
          console.log('✅ Órdenes pagadas existentes actualizadas con amount_paid');
        } else {
          console.log('ℹ️  Columna amount_paid ya existe en orders');
        }
      } else {
        console.log('ℹ️  Tabla orders no existe aún, se creará con sync()');
      }
    } catch (err) {
      console.log('⚠️  Error actualizando orders (amount_paid):', err.message);
    }

    // Crear tabla payment_records (sistema de cuentas por cobrar)
    try {
      console.log('🔧 Verificando tabla payment_records...');

      // Verificar si la tabla payment_records existe
      const [tables] = await sequelize.query(`
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME}'
        AND TABLE_NAME = 'payment_records'
      `);

      if (tables.length === 0) {
        await sequelize.query(`
          CREATE TABLE payment_records (
            id INT PRIMARY KEY AUTO_INCREMENT,
            order_id INT NOT NULL,
            amount DECIMAL(10, 2) NOT NULL COMMENT 'Monto del abono',
            receipt_url VARCHAR(500) NOT NULL COMMENT 'URL del comprobante de pago',
            notes TEXT COMMENT 'Notas adicionales del pago',
            registered_by INT NOT NULL COMMENT 'Usuario que registró el pago',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_payment_records_order
              FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
            CONSTRAINT fk_payment_records_user
              FOREIGN KEY (registered_by) REFERENCES users(id),
            INDEX idx_payment_records_order_id (order_id),
            INDEX idx_payment_records_registered_by (registered_by)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
          COMMENT='Registro de abonos/pagos parciales para cuentas por cobrar'
        `);
        console.log('✅ Tabla payment_records creada exitosamente');
      } else {
        console.log('ℹ️  Tabla payment_records ya existe');
      }
    } catch (err) {
      console.log('⚠️  Error creando tabla payment_records:', err.message);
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
      await createDefaultFragrances();
      await createDefaultAdmin();
      await createDefaultERPUsers();
    };

    await Promise.race([
      initPromise(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout en inicialización')), 60000)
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

    if (housesCount === 0 && IMPORT_DATA && IMPORT_DATA.houses) {
      console.log(`📦 Creando ${IMPORT_DATA.houses.length} casas de perfumes...`);

      // Crear casas en lotes de 50 para evitar problemas de memoria
      const batchSize = 50;
      for (let i = 0; i < IMPORT_DATA.houses.length; i += batchSize) {
        const batch = IMPORT_DATA.houses.slice(i, i + batchSize);
        await House.bulkCreate(batch);
        console.log(`   ✅ Creadas ${Math.min(i + batchSize, IMPORT_DATA.houses.length)}/${IMPORT_DATA.houses.length} casas`);
      }

      console.log('✅ Todas las casas de perfumes creadas exitosamente.');
    } else if (housesCount === 0) {
      console.log('⚠️  No se encontraron datos de casas para importar.');
    }
  } catch (error) {
    console.error('❌ Error creando casas de perfumes:', error);
  }
};

const createDefaultFragrances = async () => {
  try {
    const fragrancesCount = await Fragrance.count();

    if (fragrancesCount === 0 && IMPORT_DATA && IMPORT_DATA.fragrances) {
      console.log(`📦 Creando ${IMPORT_DATA.fragrances.length} fragancias...`);

      // Primero obtener todas las casas para mapear nombres a IDs
      const houses = await House.findAll();
      const houseMap = {};
      houses.forEach(house => {
        houseMap[house.name] = house.id;
      });

      // Preparar fragancias con house_id correcto
      const fragrancesToCreate = [];
      for (const fragrance of IMPORT_DATA.fragrances) {
        const houseId = houseMap[fragrance.house_name];
        if (houseId) {
          fragrancesToCreate.push({
            house_id: houseId,
            name: fragrance.name,
            description: fragrance.description || 'Fragancia elegante y refinada',
            gender: fragrance.gender,
            is_active: true,
            is_featured: false
          });
        } else {
          console.log(`⚠️  Casa no encontrada para fragancia: ${fragrance.name} (Casa: ${fragrance.house_name})`);
        }
      }

      // Crear fragancias en lotes de 100 para evitar problemas de memoria
      const batchSize = 100;
      for (let i = 0; i < fragrancesToCreate.length; i += batchSize) {
        const batch = fragrancesToCreate.slice(i, i + batchSize);
        await Fragrance.bulkCreate(batch, {
          ignoreDuplicates: true // Ignorar duplicados por el índice único
        });
        console.log(`   ✅ Creadas ${Math.min(i + batchSize, fragrancesToCreate.length)}/${fragrancesToCreate.length} fragancias`);
      }

      console.log('✅ Todas las fragancias creadas exitosamente.');
    } else if (fragrancesCount === 0) {
      console.log('⚠️  No se encontraron datos de fragancias para importar.');
    }
  } catch (error) {
    console.error('❌ Error creando fragancias:', error);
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

const createDefaultERPUsers = async () => {
  try {
    const erpRoles = [
      {
        role: 'comercial',
        email: 'comercial@grassehouse.co',
        first_name: 'Comercial',
        last_name: 'Comercial'
      },
      {
        role: 'logistica',
        email: 'logistica@grassehouse.co',
        first_name: 'Logística',
        last_name: 'Logística'
      },
      {
        role: 'produccion',
        email: 'produccion@grassehouse.co',
        first_name: 'Producción',
        last_name: 'Producción'
      }
    ];

    for (const roleData of erpRoles) {
      const userCount = await User.count({ where: { role: roleData.role } });

      if (userCount === 0) {
        await User.create({
          email: roleData.email,
          password: 'Grasse2026*',
          first_name: roleData.first_name,
          last_name: roleData.last_name,
          role: roleData.role,
          phone: '1234567890'
        });
        console.log(`✅ Usuario ${roleData.role} por defecto creado.`);
      }
    }
  } catch (error) {
    console.error('❌ Error creando usuarios ERP:', error);
  }
};