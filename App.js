import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

// Importar middleware de seguridad
import { helmetConfig, generalRateLimit, apiRateLimit, sanitizeInput } from './middleware/security.js';

// Importar asociaciones de modelos (DEBE ser antes de las rutas)
import './models/associations.js';

// Importar rutas
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import categoryRoutes from './routes/categories.js';
import cartRoutes from './routes/cart.js';
import favoriteRoutes from './routes/favorites.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import passwordResetRoutes from './routes/passwordResetRoutes.js';
import adminRoutes from './routes/admin.js';
// Rutas adicionales para modelo de perfumes (casas y fragancias)
import houseRoutes from './routes/houseRoutes.js';
import fragranceRoutes from './routes/fragranceRoutes.js';
import newsletterRoutes from './routes/newsletter.js';
import mayoristasRoutes from './routes/mayoristas.js';

// Importar controlador de correos
import { enviarCorreoContacto } from './controllers/emailController.js';

// Importar funciones públicas
import { getBannerPublic, getAboutUsPublic } from './controllers/adminController.js';

// Importar inicialización de base de datos
import { initializeDatabase } from './database/init.js';

dotenv.config();

// Capturar crashes no manejados
process.on('uncaughtException', (error) => {
  console.error('💥 [CRASH] Uncaught Exception:', {
    message: error.message,
    stack: error.stack,
    name: error.name
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 [CRASH] Unhandled Rejection:', {
    reason,
    promise
  });
});

const app = express();
const port = process.env.PORT || 3000;

// Configuración de archivos estáticos y rutas
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configurar trust proxy para Nginx
// Esto permite que Express confíe en los headers X-Forwarded-* enviados por Nginx
app.set('trust proxy', 1);

// Configuración de seguridad
app.use(helmetConfig);

// Configurar orígenes permitidos para CORS
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'https://grassehouse.co',
  'https://www.grassehouse.co',
  'http://localhost:5173'
];

// Aplicar CORS globalmente a todas las rutas
app.use(cors({
  origin: function (origin, callback) {
    // Permitir peticiones sin origin (como Postman o mobile apps)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log('🚫 Origin bloqueado por CORS:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Rate limiting
app.use('/api/', apiRateLimit);
app.use(generalRateLimit);

// Fotos de los perfumes originales: cada subida tiene un nombre único y no cambia, así que el
// navegador puede guardarlas un mes (el catálogo muestra muchas y se vuelven a pedir en cada visita)
app.use('/uploads/fragrances', cors(), express.static(path.join(__dirname, 'public/uploads/fragrances'), {
  maxAge: '30d',
  immutable: true
}));

// Servir archivos estáticos con una configuración CORS más flexible
app.use('/uploads', cors(), express.static(path.join(__dirname, 'public/uploads')));

// // Servir archivos estáticos con CORS headers específicos
// app.use('/uploads', (req, res, next) => {
//   const allowedOrigins = [
//     process.env.FRONTEND_URL || 'http://localhost:5173', // Tu frontend
//     'http://localhost:3000' // Tu backend
//   ];
//   const origin = req.headers.origin; // Obtiene el origen de la solicitud entrante

//   // Verifica si el origen de la solicitud está en la lista de permitidos
//   if (allowedOrigins.includes(origin)) {
//     // Si lo está, establece la cabecera Access-Control-Allow-Origin con ese origen
//     res.header('Access-Control-Allow-Origin', origin);
//   }
//   // Si el origen no está en la lista, la cabecera no se establece,
//   // y el navegador aplicará la política de mismo origen por defecto.

//   res.header('Access-Control-Allow-Methods', 'GET');
//   res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
//   next();
// }, express.static(path.join(__dirname, 'public/uploads')));

// Middleware de parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(sanitizeInput);

// Rutas API
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);

app.use('/api/admin', adminRoutes);
app.use('/api/password-reset', passwordResetRoutes);

// Rutas adicionales para modelo de perfumes
app.use('/api/houses', houseRoutes);
app.use('/api/fragrances', fragranceRoutes);

// Rutas de newsletter
app.use('/api/newsletter', newsletterRoutes);

// Rutas de mayoristas
app.use('/api/mayoristas', mayoristasRoutes);

// Rutas públicas
app.get('/api/banner', getBannerPublic);
app.get('/api/about-us', getAboutUsPublic);

// Ruta para envío de correos de contacto
app.post('/api/enviarCorreo', enviarCorreoContacto);

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Servidor backend funcionando correctamente',
    timestamp: new Date().toISOString()
  });
});

// Middleware de manejo de errores
app.use((err, req, res, next) => {
  console.error('Error en el servidor:', err.stack);
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' 
      ? 'Error interno del servidor' 
      : err.message
  });
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint no encontrado'
  });
});

// Inicializar base de datos y servidor
const iniciarServidor = async () => {
  try {
    await initializeDatabase();
    
    app.listen(port, () => {
      console.log(`🚀 Servidor backend corriendo en http://localhost:${port}`);
      console.log(`📊 Modo: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔒 Seguridad: Helmet, CORS y Rate Limiting activados`);
      console.log(`💾 Base de datos: MySQL con Sequelize ORM`);
      console.log(`📁 Archivos estáticos: /uploads para imágenes de productos`);
    });
  } catch (error) {
    console.error('❌ Error iniciando el servidor:', error);
    process.exit(1);
  }
};

iniciarServidor();
