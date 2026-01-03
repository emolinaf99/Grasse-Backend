import express from 'express';
import * as fragranceController from '../controllers/fragranceController.js';
import { authenticateToken, isAdmin } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';

const router = express.Router();

// Configurar multer para subir imágenes de fragancias
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads/fragrances/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'fragrance-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB por imagen
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, webp)'));
    }
  }
});

// ============================================================
// Rutas públicas
// ============================================================

// GET /api/fragrances - Obtener todas las fragancias
// Query params: house_id, gender, is_featured, search, limit, offset
router.get('/', fragranceController.getAllFragrances);

// GET /api/fragrances/featured - Obtener fragancias destacadas
router.get('/featured', fragranceController.getFeaturedFragrances);

// GET /api/fragrances/nuevo - Obtener fragancias nuevas
router.get('/nuevo', fragranceController.getNewFragrances);

// GET /api/fragrances/rebajas - Obtener fragancias con descuento
router.get('/rebajas', fragranceController.getDiscountedFragrances);

// GET /api/fragrances/mas-vendidas - Obtener fragancias más vendidas por género
router.get('/mas-vendidas', fragranceController.getMasVendidas);

// GET /api/fragrances/:id - Obtener detalle de fragancia
router.get('/:id', fragranceController.getFragranceById);

// ============================================================
// Rutas protegidas (Admin)
// ============================================================

// POST /api/fragrances - Crear nueva fragancia
// Acepta main_image (1 PNG para 360°) y gallery_images (hasta 4 normales)
router.post(
  '/',
  authenticateToken,
  isAdmin,
  upload.fields([
    { name: 'main_image', maxCount: 1 },      // Una sola imagen principal PNG para 360°
    { name: 'gallery_images', maxCount: 4 }   // Hasta 4 imágenes normales de galería
  ]),
  fragranceController.createFragrance
);

// PUT /api/fragrances/:id - Actualizar fragancia
router.put(
  '/:id',
  authenticateToken,
  isAdmin,
  upload.fields([
    { name: 'main_image', maxCount: 1 },      // Una sola imagen principal PNG para 360°
    { name: 'gallery_images', maxCount: 4 }   // Hasta 4 imágenes normales de galería
  ]),
  fragranceController.updateFragrance
);

// DELETE /api/fragrances/:id - Eliminar/desactivar fragancia
router.delete(
  '/:id',
  authenticateToken,
  isAdmin,
  fragranceController.deleteFragrance
);

export default router;
