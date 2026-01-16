import express from 'express';
import multer from 'multer';
import path from 'path';
import {
  getAllProducts,
  getProductById,
  getNewProducts,
  getSaleProducts,
  getBestSellingProducts,
  createProduct,
  updateProduct,
  deactivateProduct,
  deleteProduct,
  getHouses,
  getFragrancesByHouse
} from '../controllers/productController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { body } from 'express-validator';

const router = express.Router();

/**
 * Rutas de Productos - Tienda de Perfumes
 *
 * Los productos son el envase/empaque base:
 * - Perfume 100ml Masculino
 * - Crema Hidratante 280gr Femenino
 * - Splash 200ml Unisex
 *
 * El precio es FIJO por producto (no depende de la referencia elegida)
 */

// Configuración de multer para subir imágenes de productos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads/products');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten imágenes JPEG, PNG o WebP'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// Middleware para manejar errores de multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'El archivo es demasiado grande. Máximo 5MB'
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Error al subir archivo: ' + err.message
    });
  }
  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next();
};

// Validaciones
const createProductValidation = [
  body('name').trim().notEmpty().withMessage('Nombre es requerido'),
  body('price').isFloat({ min: 0 }).withMessage('Precio debe ser mayor o igual a 0'),
  body('category_id').isInt({ min: 1 }).withMessage('Categoría es requerida'),
  body('discount_percentage').optional().isFloat({ min: 0, max: 100 }).withMessage('Descuento debe ser entre 0 y 100'),
  body('gender').optional().isIn(['masculino', 'femenino', 'unisex', 'todos']).withMessage('Género inválido')
];

const updateProductValidation = [
  body('name').optional().trim().notEmpty().withMessage('Nombre no puede estar vacío'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Precio debe ser mayor o igual a 0'),
  body('discount_percentage').optional().isFloat({ min: 0, max: 100 }).withMessage('Descuento debe ser entre 0 y 100'),
  body('gender').optional().isIn(['masculino', 'femenino', 'unisex', 'todos']).withMessage('Género inválido')
];

// ==========================================
// RUTAS PÚBLICAS
// ==========================================

// Obtener todos los productos (con filtros y paginación)
router.get('/', optionalAuth, getAllProducts);

// Obtener productos nuevos/destacados
router.get('/nuevo', getNewProducts);
router.get('/new', getNewProducts);

// Obtener productos en rebaja
router.get('/rebajas', getSaleProducts);
router.get('/sale', getSaleProducts);

// Obtener productos más vendidos
router.get('/mas-vendidos', getBestSellingProducts);
router.get('/best-sellers', getBestSellingProducts);

// Obtener todas las casas (para el select de Casa en detalle de producto)
router.get('/houses', getHouses);

// Obtener fragancias por casa (para el select de Referencia filtrado)
router.get('/houses/:house_id/fragrances', getFragrancesByHouse);

// Obtener un producto por ID (debe ir después de las rutas específicas)
router.get('/:id', optionalAuth, getProductById);

// ==========================================
// RUTAS ADMIN
// ==========================================

// Crear producto (admin)
// Acepta main_image (1 PNG para 360°) y gallery_images (hasta 4 normales)
router.post('/',
  authenticate,
  authorize('admin'),
  upload.fields([
    { name: 'main_image', maxCount: 1 },      // Una sola imagen principal PNG para 360°
    { name: 'gallery_images', maxCount: 4 }   // Hasta 4 imágenes normales de galería
  ]),
  handleMulterError,
  createProductValidation,
  createProduct
);

// Actualizar producto (admin)
router.put('/:id',
  authenticate,
  authorize('admin'),
  upload.fields([
    { name: 'main_image', maxCount: 1 },      // Una sola imagen principal PNG para 360°
    { name: 'gallery_images', maxCount: 4 }   // Hasta 4 imágenes normales de galería
  ]),
  handleMulterError,
  updateProductValidation,
  updateProduct
);

// Desactivar producto (admin)
router.patch('/:id/deactivate',
  authenticate,
  authorize('admin'),
  deactivateProduct
);

// Eliminar producto (admin)
router.delete('/:id',
  authenticate,
  authorize('admin'),
  deleteProduct
);

export default router;
