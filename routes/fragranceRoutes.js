import express from 'express';
import * as fragranceController from '../controllers/fragranceController.js';
import { authenticateToken, isAdmin } from '../middleware/auth.js';
import { uploadFragranceImage } from '../middleware/upload.js';

const router = express.Router();

// ============================================================
// Rutas públicas
// ============================================================

// GET /api/fragrances - Obtener todas las fragancias
// Query params: house_id, gender, is_featured, is_active, has_image, search, limit, offset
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
// Acepta JSON o multipart/form-data. En multipart, el campo "image" es la foto del perfume original
// (JPG, PNG o WebP, máx. 5MB).
router.post(
  '/',
  authenticateToken,
  isAdmin,
  uploadFragranceImage,
  fragranceController.createFragrance
);

// PUT /api/fragrances/:id - Actualizar fragancia
// Acepta JSON o multipart/form-data. En multipart, "image" reemplaza la foto actual;
// remove_image=true la quita sin reemplazarla.
router.put(
  '/:id',
  authenticateToken,
  isAdmin,
  uploadFragranceImage,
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
